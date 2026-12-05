interface AttachmentPreviewMetadata {
  fileName: string;
  fileType?: string | null;
  fileUrl: string;
}

const IMAGE_TYPES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);

export function getAttachmentLink(fileUrl: string): string | null {
  if (typeof fileUrl !== "string") return null;
  const value = fileUrl.trim();
  if (!/^https?:\/\//i.test(value) || /[\u0000-\u001f\u007f]/.test(value)) return null;
  try {
    const url = new URL(value);
    if (!url.hostname || url.username || url.password) return null;
    return value;
  } catch {
    return null;
  }
}

export function getAttachmentThumbnailUrl(attachment: AttachmentPreviewMetadata): string | null {
  const mime = (attachment.fileType ?? "").split(";")[0].trim().toLowerCase();
  const isImage = IMAGE_TYPES.has(mime) ||
    ((!mime || mime === "application/octet-stream") && /\.(jpe?g|png|webp)$/i.test(attachment.fileName.trim()));
  return isImage ? getAttachmentLink(attachment.fileUrl) : null;
}
