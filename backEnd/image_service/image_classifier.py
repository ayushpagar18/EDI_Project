import io
import json
import logging
import shutil
import tempfile
from contextlib import asynccontextmanager
from pathlib import Path
from zipfile import ZipFile

import numpy as np
import torch
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from PIL import Image, UnidentifiedImageError
from ultralytics import YOLO


logger = logging.getLogger(__name__)

PROJECT_ROOT = Path(__file__).resolve().parents[2]
MODELS_ROOT = PROJECT_ROOT / "Models"
WATERLOGGING_MODEL_PATH = (
    MODELS_ROOT
    / "waterlogging_model"
    / "waterlogging_model"
    / "waterlogging_model"
    / "resnet50_waterlogging"
    / "weights"
    / "model_scripted.pt"
)
WATERLOGGING_CONFIG_PATH = WATERLOGGING_MODEL_PATH.parents[1] / "config.json"
PIPE_LEAK_ARCHIVE_PATH = (
    MODELS_ROOT / "pipe_leak_model" / "Unconfirmed 58787.crdownload"
)
PIPE_LEAK_WEIGHT_ENTRY = "pipe_leak_model/yolov8n_seg/weights/best.pt"
SPILLED_WATER_MODEL_PATH = (
    MODELS_ROOT
    / "spilled_water_leakage_model"
    / "spilled_water_leakage_model"
    / "spilled_water_leakage_model"
    / "yolov8n_spilled_water"
    / "weights"
    / "best.pt"
)

CATEGORY_MODELS = {
    "PIPELINE_LEAK": "pipe_leak",
    "PIPE_LEAKAGE": "pipe_leak",
    "WATERLOGGING": "waterlogging",
    "SPILLED_WATER": "spilled_water",
}
MAX_IMAGE_BYTES = 10 * 1024 * 1024
IMAGE_SIZE = 224
IMAGE_MEAN = torch.tensor([0.485, 0.456, 0.406]).view(1, 3, 1, 1)
IMAGE_STD = torch.tensor([0.229, 0.224, 0.225]).view(1, 3, 1, 1)


def load_models(app: FastAPI) -> None:
    if not WATERLOGGING_MODEL_PATH.is_file():
        raise FileNotFoundError(f"Waterlogging weights not found: {WATERLOGGING_MODEL_PATH}")
    if not WATERLOGGING_CONFIG_PATH.is_file():
        raise FileNotFoundError(f"Waterlogging config not found: {WATERLOGGING_CONFIG_PATH}")
    if not PIPE_LEAK_ARCHIVE_PATH.is_file():
        raise FileNotFoundError(f"Pipe-leak model archive not found: {PIPE_LEAK_ARCHIVE_PATH}")
    if not SPILLED_WATER_MODEL_PATH.is_file():
        raise FileNotFoundError(f"Spilled-water weights not found: {SPILLED_WATER_MODEL_PATH}")

    with WATERLOGGING_CONFIG_PATH.open(encoding="utf-8") as config_file:
        waterlogging_config = json.load(config_file)
    if waterlogging_config.get("input_size") != [IMAGE_SIZE, IMAGE_SIZE]:
        raise ValueError("Unexpected waterlogging model input size in config.json")
    waterlogging_labels = waterlogging_config.get("classes")
    if waterlogging_labels != ["flooded", "non_flooded"]:
        raise ValueError("Unexpected waterlogging class labels in config.json")

    temporary_directory = tempfile.TemporaryDirectory(prefix="aquafix-image-models-")
    models_loaded = False
    try:
        pipe_leak_weights_path = Path(temporary_directory.name) / "pipe_leak_best.pt"
        with ZipFile(PIPE_LEAK_ARCHIVE_PATH) as archive:
            with archive.open(PIPE_LEAK_WEIGHT_ENTRY) as source:
                with pipe_leak_weights_path.open("wb") as destination:
                    shutil.copyfileobj(source, destination)

        app.state.model_temp_directory = temporary_directory
        app.state.waterlogging_labels = waterlogging_labels
        app.state.waterlogging = torch.jit.load(
            str(WATERLOGGING_MODEL_PATH), map_location="cpu"
        ).eval()
        app.state.pipe_leak = YOLO(str(pipe_leak_weights_path))
        app.state.spilled_water = YOLO(str(SPILLED_WATER_MODEL_PATH))
        models_loaded = True
    finally:
        if not models_loaded:
            temporary_directory.cleanup()


@asynccontextmanager
async def lifespan(app: FastAPI):
    load_models(app)
    yield
    temporary_directory = getattr(app.state, "model_temp_directory", None)
    if temporary_directory is not None:
        temporary_directory.cleanup()


app = FastAPI(
    title="AquaFix Image Category Verification",
    description="Verifies complaint images using the locally stored image models.",
    lifespan=lifespan,
)


def preprocess_waterlogging(image: Image.Image) -> torch.Tensor:
    resized = image.resize((IMAGE_SIZE, IMAGE_SIZE), Image.Resampling.BILINEAR)
    pixels = np.asarray(resized, dtype=np.float32) / 255.0
    tensor = torch.from_numpy(pixels).permute(2, 0, 1).unsqueeze(0)
    return (tensor - IMAGE_MEAN) / IMAGE_STD


def run_yolo(model: YOLO, image: Image.Image) -> tuple[bool, str, float]:
    results = model.predict(
        source=image,
        imgsz=640,
        conf=0.25,
        device="cpu",
        verbose=False,
    )
    if not results:
        raise RuntimeError("The image model returned no prediction result")

    boxes = results[0].boxes
    if boxes is None or len(boxes) == 0:
        return False, "No matching object detected", 0.0

    class_ids = boxes.cls.tolist()
    names = model.names
    labels = [str(names[int(class_id)]) for class_id in class_ids]
    confidence = float(boxes.conf.max().item())
    return True, ", ".join(sorted(set(labels))), confidence


@app.get("/health")
def health_check():
    if not hasattr(app.state, "waterlogging"):
        raise HTTPException(status_code=503, detail="Image models are not loaded")
    return {"status": "online", "categories": list(CATEGORY_MODELS)}


@app.post("/verify")
async def verify_image(
    category: str = Form(...),
    image: UploadFile = File(...),
):
    logger.info(
        "Python: Image verification request received filename=%s category=%s",
        image.filename,
        category,
    )
    normalized_category = category.strip().upper()
    if normalized_category not in CATEGORY_MODELS:
        raise HTTPException(
            status_code=400,
            detail="No image verifier is configured for the selected category",
        )

    contents = await image.read(MAX_IMAGE_BYTES + 1)
    if not contents:
        raise HTTPException(status_code=400, detail="An image file is required")
    if len(contents) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=413, detail="Image must be 10 MB or smaller")

    try:
        with Image.open(io.BytesIO(contents)) as source_image:
            if source_image.format not in {"JPEG", "PNG", "WEBP", "BMP"}:
                raise HTTPException(
                    status_code=400,
                    detail="Unsupported image format. Use JPEG, PNG, WEBP, or BMP.",
                )
            source_image.load()
            image_rgb = source_image.convert("RGB")
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError) as error:
        raise HTTPException(status_code=400, detail="The uploaded file is not a valid image") from error

    model_key = CATEGORY_MODELS[normalized_category]
    logger.info(
        "Python: Selected image model=%s for category=%s",
        model_key,
        normalized_category,
    )
    if model_key == "waterlogging":
        input_tensor = preprocess_waterlogging(image_rgb)
        with torch.inference_mode():
            logits = app.state.waterlogging(input_tensor)
            if isinstance(logits, (tuple, list)):
                logits = logits[0]
            if not isinstance(logits, torch.Tensor) or logits.shape != (1, 2):
                raise RuntimeError("Waterlogging model returned an unsupported prediction format")
            probabilities = torch.softmax(logits, dim=1)[0]
            predicted_index = int(torch.argmax(probabilities).item())
            predicted_label = app.state.waterlogging_labels[predicted_index]
            confidence = float(probabilities[predicted_index].item())
        matched = predicted_label == "flooded"
    elif model_key == "pipe_leak":
        matched, predicted_label, confidence = run_yolo(app.state.pipe_leak, image_rgb)
    else:
        matched, predicted_label, confidence = run_yolo(
            app.state.spilled_water, image_rgb
        )

    logger.info(
        "Python: Prediction complete model=%s category=%s label=%s matched=%s confidence=%.4f",
        model_key,
        normalized_category,
        predicted_label,
        matched,
        confidence,
    )

    return {
        "matched": matched,
        "category": normalized_category,
        "model": model_key,
        "predicted_label": predicted_label,
        "confidence": round(confidence, 4),
        "message": (
            "Image matches the selected category"
            if matched
            else f"Image did not match the selected category ({predicted_label})"
        ),
    }


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="127.0.0.1", port=8001)
