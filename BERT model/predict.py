import json
import logging
import sys
import tempfile
from contextlib import asynccontextmanager
from pathlib import Path, PurePosixPath, PureWindowsPath
from zipfile import ZipFile

import torch
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from transformers import BertForSequenceClassification, BertTokenizer


logger = logging.getLogger(__name__)
MODEL_ARCHIVE = Path(__file__).resolve().with_name(
    "model-20261127T100000Z-1-001.zip"
)
MODEL_DIRECTORY = Path("model/best_model")
CATEGORY_MAPPING = {
    "contaminated_water": "CONTAMINATED_WATER",
    "pipe_leakage": "PIPE_LEAKAGE",
    "waterlogging": "WATERLOGGING",
}
CATEGORY_NAMES = {
    "CONTAMINATED_WATER": "Contaminated Water",
    "PIPE_LEAKAGE": "Pipe Leakage",
    "WATERLOGGING": "Waterlogging",
}


class ComplaintPayload(BaseModel):
    text: str


def load_classifier():
    if not MODEL_ARCHIVE.is_file():
        raise FileNotFoundError(f"BERT model archive not found: {MODEL_ARCHIVE}")

    temporary_directory = tempfile.TemporaryDirectory(prefix="aquafix-bert-")
    try:
        with ZipFile(MODEL_ARCHIVE) as archive:
            model_prefix = MODEL_DIRECTORY.as_posix().rstrip("/") + "/"
            members = [
                member
                for member in archive.infolist()
                if member.filename.startswith(model_prefix)
            ]
            if not members:
                raise FileNotFoundError(
                    f"No model files found under {model_prefix} in {MODEL_ARCHIVE}"
                )
            for member in members:
                member_path = PurePosixPath(member.filename)
                windows_member_path = PureWindowsPath(member.filename)
                if (
                    member_path.is_absolute()
                    or windows_member_path.is_absolute()
                    or "\\" in member.filename
                    or ".." in member_path.parts
                    or ".." in windows_member_path.parts
                ):
                    raise ValueError("BERT model archive contains an unsafe path")
            archive.extractall(temporary_directory.name, members=members)

        model_path = Path(temporary_directory.name) / MODEL_DIRECTORY
        mapping_path = model_path / "label_mapping.json"
        with mapping_path.open(encoding="utf-8") as mapping_file:
            labels = {
                int(class_id): label
                for class_id, label in json.load(mapping_file).items()
            }

        tokenizer = BertTokenizer.from_pretrained(model_path)
        model = BertForSequenceClassification.from_pretrained(model_path)
        if model.config.num_labels != len(labels):
            logger.warning(
                "BERT checkpoint has %s output classes but its label map has %s entries; "
                "unmapped predictions will be rejected",
                model.config.num_labels,
                len(labels),
            )

        device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        model = model.to(device)
        model.eval()
        return temporary_directory, tokenizer, model, labels, device
    except Exception:
        temporary_directory.cleanup()
        raise


def predict_complaint(text, tokenizer, model, labels, device):
    if not text or not text.strip():
        raise ValueError("Text field cannot be empty")

    inputs = tokenizer(
        text,
        return_tensors="pt",
        truncation=True,
        padding=True,
        max_length=128,
    )
    inputs = {key: value.to(device) for key, value in inputs.items()}

    with torch.inference_mode():
        logits = model(**inputs).logits
        probabilities = torch.softmax(logits, dim=1)[0]
        predicted_class_id = int(torch.argmax(probabilities).item())

    predicted_label = labels.get(predicted_class_id)
    category = CATEGORY_MAPPING.get(predicted_label)
    confidence = float(probabilities[predicted_class_id].item())
    return {
        "complaint": text,
        "predicted_class_id": predicted_class_id,
        "predicted_label": predicted_label or f"unmapped_class_{predicted_class_id}",
        "category": category,
        "categoryName": CATEGORY_NAMES.get(category),
        "supported": category is not None,
        "confidence": round(confidence, 4),
        "confidence_percentage": round(confidence * 100, 2),
        "probabilities": {
            labels[class_id]: round(float(probability.item()), 4)
            for class_id, probability in enumerate(probabilities)
            if class_id in labels
        },
        "model_used": "BERT model/model-20261127T100000Z-1-001.zip",
    }


@asynccontextmanager
async def lifespan(app: FastAPI):
    temporary_directory, tokenizer, model, labels, device = load_classifier()
    app.state.model_temp_directory = temporary_directory
    app.state.tokenizer = tokenizer
    app.state.model = model
    app.state.labels = labels
    app.state.device = device
    yield
    temporary_directory.cleanup()


app = FastAPI(
    title="AquaFix Water Complaint Classifier",
    description="Classifies complaints using the locally packaged BERT model.",
    lifespan=lifespan,
)


@app.get("/health")
def health_check():
    if not hasattr(app.state, "model"):
        raise HTTPException(status_code=503, detail="BERT model is not loaded")
    return {
        "status": "online",
        "categories": list(CATEGORY_MAPPING.values()),
        "labels": app.state.labels,
        "device": str(app.state.device),
    }


@app.post("/predict")
def predict(payload: ComplaintPayload):
    if not payload.text.strip():
        raise HTTPException(status_code=400, detail="Text field cannot be empty")
    return predict_complaint(
        payload.text,
        app.state.tokenizer,
        app.state.model,
        app.state.labels,
        app.state.device,
    )


if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "--serve":
        import uvicorn

        uvicorn.run(app, host="127.0.0.1", port=8000)
    else:
        temporary_directory, tokenizer, model, labels, device = load_classifier()
        try:
            text = " ".join(sys.argv[1:]) or (
                "The municipal pipeline outside our building has developed a crack "
                "and is leaking water."
            )
            print(
                json.dumps(
                    predict_complaint(text, tokenizer, model, labels, device),
                    indent=2,
                )
            )
        finally:
            temporary_directory.cleanup()
