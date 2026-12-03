const IMAGE_UPLOAD_TYPES = ["image/jpeg", "image/png", "image/webp"];
const IMAGE_UPLOAD_MAX_BYTES = 5 * 1024 * 1024;

export type ImageFileError = "type" | "size";

export function validateImageFile(file: File): ImageFileError | null {
  if (!IMAGE_UPLOAD_TYPES.includes(file.type)) {
    return "type";
  }
  if (file.size > IMAGE_UPLOAD_MAX_BYTES) {
    return "size";
  }
  return null;
}
