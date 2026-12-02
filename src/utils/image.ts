import type { PreparedImage } from "../types/food";

const ALLOWED_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp"]);
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

const MAX_RAW_FILE_BYTES = 20 * 1024 * 1024; // 20 MB upload ceiling before resize
const TARGET_MAX_DIMENSION = 1600;
const RESIZE_THRESHOLD_BYTES = 2.5 * 1024 * 1024; // Resize if > 2.5 MB

function resolveAllowedMimeType(
  file: File | Blob,
): "image/jpeg" | "image/png" | "image/webp" | null {
  const rawType = file.type.trim().toLowerCase();
  if (ALLOWED_MIME_TYPES.has(rawType)) {
    return rawType === "image/jpg" ? "image/jpeg" : (rawType as "image/jpeg" | "image/png" | "image/webp");
  }

  if (file instanceof File && file.name) {
    const ext = file.name.split(".").pop()?.trim().toLowerCase() ?? "";
    if (ALLOWED_EXTENSIONS.has(ext)) {
      if (ext === "png") return "image/png";
      if (ext === "webp") return "image/webp";
      return "image/jpeg";
    }
  }

  return null;
}

function readBlobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Could not read image data."));
      }
    };
    reader.onerror = () => reject(new Error("Failed to read image file."));
    reader.readAsDataURL(blob);
  });
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(new Error("The selected file could not be decoded as an image."));
    img.src = src;
  });
}

function extractBase64Payload(dataUrl: string): string {
  const commaIdx = dataUrl.indexOf(",");
  if (commaIdx === -1) {
    return dataUrl;
  }
  return dataUrl.slice(commaIdx + 1);
}

export async function prepareImageForAnalysis(
  file: File | Blob,
  overrideName?: string,
): Promise<PreparedImage> {
  if (file.size === 0) {
    throw new Error("The selected image file is empty.");
  }
  if (file.size > MAX_RAW_FILE_BYTES) {
    throw new Error(
      "This photo is larger than 20 MB. Please pick a smaller image.",
    );
  }

  const detectedMime = resolveAllowedMimeType(file);
  if (!detectedMime) {
    throw new Error(
      "Unsupported file format. Please select a JPG, JPEG, PNG, or WEBP image.",
    );
  }

  const rawDataUrl = await readBlobAsDataUrl(file);
  const img = await loadImageElement(rawDataUrl);

  const needsResize =
    file.size > RESIZE_THRESHOLD_BYTES ||
    img.naturalWidth > TARGET_MAX_DIMENSION ||
    img.naturalHeight > TARGET_MAX_DIMENSION;

  const fileName =
    overrideName ??
    (file instanceof File && file.name ? file.name : "food-photo.jpg");

  if (!needsResize) {
    const base64 = extractBase64Payload(rawDataUrl);
    return {
      dataUrl: rawDataUrl,
      base64,
      mimeType: detectedMime,
      fileName,
      sizeBytes: file.size,
    };
  }

  const scale = Math.min(
    1,
    TARGET_MAX_DIMENSION / Math.max(img.naturalWidth, img.naturalHeight),
  );
  const targetWidth = Math.max(1, Math.round(img.naturalWidth * scale));
  const targetHeight = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Could not initialize image processor in this browser.");
  }
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  const outputMime: "image/jpeg" | "image/webp" | "image/png" =
    detectedMime === "image/png" ? "image/png" : "image/jpeg";
  const quality = outputMime === "image/png" ? undefined : 0.88;
  const compressedDataUrl = canvas.toDataURL(outputMime, quality);
  const base64 = extractBase64Payload(compressedDataUrl);

  return {
    dataUrl: compressedDataUrl,
    base64,
    mimeType: outputMime,
    fileName,
    sizeBytes: Math.round((base64.length * 3) / 4),
  };
}

export async function createHistoryImage(dataUrl: string): Promise<string> {
  try {
    const img = await loadImageElement(dataUrl);
    const maxDim = 900;
    const scale = Math.min(
      1,
      maxDim / Math.max(img.naturalWidth, img.naturalHeight),
    );
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return dataUrl;
    ctx.drawImage(img, 0, 0, width, height);
    return canvas.toDataURL("image/jpeg", 0.8);
  } catch {
    return dataUrl;
  }
}
