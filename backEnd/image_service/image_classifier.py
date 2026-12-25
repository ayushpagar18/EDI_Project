import io
import logging
from contextlib import asynccontextmanager
from pathlib import Path

import numpy as np
import torch
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from PIL import Image, UnidentifiedImageError
from torchvision.models import resnet50
from ultralytics import YOLO


logger = logging.getLogger(__name__)
PROJECT_ROOT = Path(__file__).resolve().parents[2]
MODELS_ROOT = PROJECT_ROOT / "Models"
PIPE_LEAK_MODEL_PATH = MODELS_ROOT / "pipe_leak_model" / "best.pt"
CONTAMINATED_WATER_MODEL_PATH = (
    MODELS_ROOT / "contamianted_water_model" / "yolo26n_best.pt"
)
WATERLOGGING_MODEL_PATH = MODELS_ROOT / "waterlogging_model" / "best_model.pth"
CATEGORY_MODELS = {
    "CONTAMINATED_WATER": "contaminated_water",
    "PIPE_LEAKAGE": "pipe_leak",
    "WATERLOGGING": "waterlogging",
}
MAX_IMAGE_BYTES = 10 * 1024 * 1024
IMAGE_SIZE = 224
IMAGE_MEAN = torch.tensor([0.485, 0.456, 0.406]).view(1, 3, 1, 1)
IMAGE_STD = torch.tensor([0.229, 0.224, 0.225]).view(1, 3, 1, 1)
WATERLOGGING_CLASSES = {"flooded": 0, "non_flooded": 1}
WATERLOGGING_CONFIDENCE_THRESHOLD = 0.8


def load_models(app: FastAPI) -> None:
    for model_path in (
        PIPE_LEAK_MODEL_PATH,
        CONTAMINATED_WATER_MODEL_PATH,
        WATERLOGGING_MODEL_PATH,
    ):
        if not model_path.is_file():
            raise FileNotFoundError(f"Image model weights not found: {model_path}")

    checkpoint = torch.load(
        WATERLOGGING_MODEL_PATH,
        map_location="cpu",
        weights_only=True,
    )
    if checkpoint.get("class_to_idx") != WATERLOGGING_CLASSES:
        raise ValueError("Unexpected class mapping in waterlogging checkpoint")

    waterlogging_model = resnet50(
        weights=None,
        num_classes=len(WATERLOGGING_CLASSES),
    )
    waterlogging_model.load_state_dict(checkpoint["model_state_dict"], strict=True)
    waterlogging_model.eval()

    app.state.models = {
        "pipe_leak": YOLO(str(PIPE_LEAK_MODEL_PATH)),
        "contaminated_water": YOLO(str(CONTAMINATED_WATER_MODEL_PATH)),
        "waterlogging": waterlogging_model,
    }
    app.state.waterlogging_labels = [
        label
        for label, _ in sorted(
            WATERLOGGING_CLASSES.items(), key=lambda item: item[1]
        )
    ]


@asynccontextmanager
async def lifespan(app: FastAPI):
    load_models(app)
    yield


app = FastAPI(
    title="AquaFix Image Category Verification",
    description="Verifies complaint images using the locally stored category models.",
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
        conf=0.8,
        device="cpu",
        verbose=False,
    )
    if not results:
        raise RuntimeError("The image model returned no prediction result")

    boxes = results[0].boxes
    if boxes is None or len(boxes) == 0:
        return False, "No matching object detected", 0.0

    class_ids = boxes.cls.tolist()
    labels = [str(model.names[int(class_id)]) for class_id in class_ids]
    confidence = float(boxes.conf.max().item())
    return True, ", ".join(sorted(set(labels))), confidence


@app.get("/health")
def health_check():
    if not hasattr(app.state, "models"):
        raise HTTPException(status_code=503, detail="Image models are not loaded")
    return {"status": "online", "categories": list(CATEGORY_MODELS)}


@app.post("/verify")
async def verify_image(
    category: str = Form(...),
    image: UploadFile = File(...),
):
    logger.info(
        "Image verification request received filename=%s category=%s",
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
    except (
        UnidentifiedImageError,
        OSError,
        Image.DecompressionBombError,
    ) as error:
        raise HTTPException(
            status_code=400,
            detail="The uploaded file is not a valid image",
        ) from error

    model_key = CATEGORY_MODELS[normalized_category]
    if model_key == "waterlogging":
        input_tensor = preprocess_waterlogging(image_rgb)
        with torch.inference_mode():
            logits = app.state.models[model_key](input_tensor)
            probabilities = torch.softmax(logits, dim=1)[0]
            predicted_index = int(torch.argmax(probabilities).item())
            predicted_label = app.state.waterlogging_labels[predicted_index]
            confidence = float(probabilities[predicted_index].item())
        matched = (
            predicted_label == "flooded"
            and confidence >= WATERLOGGING_CONFIDENCE_THRESHOLD
        )
    else:
        matched, predicted_label, confidence = run_yolo(
            app.state.models[model_key],
            image_rgb,
        )

    logger.info(
        "Image prediction complete model=%s category=%s label=%s matched=%s confidence=%.4f",
        model_key,
        normalized_category,
        predicted_label,
        matched,
        confidence,
    )
    if (
        model_key == "waterlogging"
        and predicted_label == "flooded"
        and not matched
    ):
        message = (
            f"Waterlogging confidence {confidence:.2f} is below the required "
            f"threshold {WATERLOGGING_CONFIDENCE_THRESHOLD:.2f}"
        )
    else:
        message = (
            "Image matches the selected category"
            if matched
            else f"Image did not match the selected category ({predicted_label})"
        )

    return {
        "matched": matched,
        "category": normalized_category,
        "model": model_key,
        "predicted_label": predicted_label,
        "confidence": round(confidence, 4),
        "message": message,
    }


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="127.0.0.1", port=8001)
