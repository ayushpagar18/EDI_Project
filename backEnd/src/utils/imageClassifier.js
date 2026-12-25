import { readFile } from "node:fs/promises";
import { ApiError } from "./ApiError.js";

const IMAGE_CLASSIFIER_URL =
  process.env.IMAGE_CLASSIFIER_URL || "http://127.0.0.1:8001/verify";

const IMAGE_VERIFIABLE_CATEGORIES = new Set([
  "CONTAMINATED_WATER",
  "PIPE_LEAKAGE",
  "WATERLOGGING",
]);

export async function verifyComplaintImage(file, category) {
  if (!file?.path) {
    throw new ApiError(400, "An image is required for complaint verification");
  }

  if (file.size > 10 * 1024 * 1024) {
    throw new ApiError(413, "Image must be 10 MB or smaller");
  }

  const normalizedCategory = category?.trim().toUpperCase();
  if (!IMAGE_VERIFIABLE_CATEGORIES.has(normalizedCategory)) {
    throw new ApiError(
      400,
      `No image verification model is configured for BERT category "${normalizedCategory}"`
    );
  }

  const image = await readFile(file.path);
  const body = new FormData();
  body.append("category", normalizedCategory);
  body.append(
    "image",
    new Blob([image], { type: file.mimetype || "application/octet-stream" }),
    file.originalname || "complaint-image"
  );

  console.info("Express: Forwarding image to Python verification server", {
    filename: file.originalname,
    category: normalizedCategory,
    size: file.size,
    endpoint: IMAGE_CLASSIFIER_URL,
  });

  let response;
  try {
    response = await fetch(IMAGE_CLASSIFIER_URL, {
      method: "POST",
      body,
      signal: AbortSignal.timeout(60000),
    });
  } catch (error) {
    const message =
      error.name === "TimeoutError"
        ? "Image verification service timed out"
        : "Image verification service is unavailable";
    console.error("Express: Image verification request failed", {
      filename: file.originalname,
      category: normalizedCategory,
      error: error.message,
    });
    throw new ApiError(error.name === "TimeoutError" ? 504 : 503, message);
  }

  console.info("Express: Verification HTTP response received", {
    filename: file.originalname,
    category: normalizedCategory,
    status: response.status,
    ok: response.ok,
  });

  let result;
  try {
    result = await response.json();
  } catch {
    throw new ApiError(502, "Image verification service returned an invalid response");
  }

  if (!response.ok) {
    const detail =
      typeof result.detail === "string"
        ? result.detail
        : result.message || "Image verification failed";
    const statusCode =
      response.status === 400
        ? 400
        : response.status === 413
          ? 413
          : 502;
    throw new ApiError(statusCode, detail);
  }

  if (typeof result.matched !== "boolean") {
    throw new ApiError(502, "Image verification service returned an invalid result");
  }

  console.info("Express: Verification result received", {
    filename: file.originalname,
    category: normalizedCategory,
    matched: result.matched,
    predictedLabel: result.predicted_label,
    confidence: result.confidence,
  });

  return result;
}

export { IMAGE_VERIFIABLE_CATEGORIES };
