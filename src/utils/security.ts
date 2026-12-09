/**
 * Validates that an image URL uses a safe local asset path, HTTPS URL,
 * or verified raster image data URI (blocking javascript:, svg+xml, etc.).
 */
export function isSafeImageUrl(url?: string): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/src/assets/images/') && !trimmed.includes('..')) {
    return /\.(jpg|jpeg|png|webp)$/i.test(trimmed);
  }
  if (/^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=\r\n]+$/i.test(trimmed)) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}
