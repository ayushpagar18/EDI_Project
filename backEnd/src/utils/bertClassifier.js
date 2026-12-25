/**
 * AquaFix BERT Classification Connector
 * Connects to the BERT model API running at http://127.0.0.1:8000/predict
 * All predictions and confidence scores are derived strictly from the PyTorch forward-pass logits of the trained BERT model.
 */

const FASTAPI_MODEL_URL = "http://127.0.0.1:8000/predict";

export async function classifyWithBERT(text = "") {
  if (!text || !text.trim()) {
    throw new Error("Text field cannot be empty for BERT classification");
  }

  try {
    const response = await fetch(FASTAPI_MODEL_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
      signal: AbortSignal.timeout(5000)
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`BERT microservice returned status ${response.status}: ${errorText}`);
    }

    const data = await response.json();

    return {
      complaint: data.complaint,
      predicted_class_id: data.predicted_class_id,
      predicted_label: data.predicted_label,
      supported: data.supported,
      confidence: data.confidence,
      confidence_percentage: data.confidence_percentage,
      probabilities: data.probabilities,
      category: data.category,
      categoryName: data.categoryName,
      model_used: data.model_used || "my_ml_BERT_ForwardPass"
    };
  } catch (err) {
    console.error("Failed to reach the BERT model service on http://127.0.0.1:8000:", err.message);
    throw new Error(
      `BERT service unavailable: run "python \"BERT model/predict.py\" --serve" from the project root. Error: ${err.message}`
    );
  }
}
