export const ALLOWED_EXTENSIONS = ["pdf", "docx", "jpg", "jpeg", "png"] as const;
export const DEFAULT_MAX_MB = 10;

/** Client-side check before upload. The backend checks again (content, size, type). Returns an error message or null. */
export function validateFile(file: { name: string; size: number }, maxMb = DEFAULT_MAX_MB): string | null {
  const ext = file.name.includes(".") ? file.name.split(".").pop()!.toLowerCase() : "";
  if (!ALLOWED_EXTENSIONS.includes(ext as (typeof ALLOWED_EXTENSIONS)[number])) {
    return `"${file.name}" is not supported. Please upload a PDF, DOCX, JPG or PNG file.`;
  }
  if (file.size === 0) return "This file is empty.";
  if (file.size > maxMb * 1024 * 1024) return `This file is larger than ${maxMb} MB.`;
  return null;
}
