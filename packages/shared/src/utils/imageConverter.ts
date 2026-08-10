/**
 * WEBP Image Conversion Utility
 * --------------------------------
 * Converts any uploaded image (JPEG, PNG, GIF, etc.) to WEBP format
 * using the HTML5 Canvas API. No dependencies required.
 *
 * Future backend note: Replace this with a server-side WEBP conversion
 * (e.g., using Sharp on Supabase Edge Functions) when integrating the backend.
 */

export type ConversionResult = {
  webpBlob: Blob;
  webpDataUrl: string;
  originalSize: number;
  convertedSize: number;
  filename: string;
};

/**
 * Converts a File object to WEBP format.
 * @param file - The image file to convert (any browser-supported format)
 * @param quality - WEBP quality 0-1, defaults to 0.85
 * @returns A Promise resolving to the converted WEBP blob and data URL
 */
export async function convertToWebp(
  file: File,
  quality: number = 0.85
): Promise<ConversionResult> {
  return new Promise((resolve, reject) => {
    // If already WEBP, return as-is
    if (file.type === 'image/webp') {
      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUrl = e.target?.result as string;
        resolve({
          webpBlob: file,
          webpDataUrl: dataUrl,
          originalSize: file.size,
          convertedSize: file.size,
          filename: file.name,
        });
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
      return;
    }

    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);

      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas 2D context not available'));
        return;
      }

      ctx.drawImage(img, 0, 0);

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error('Canvas toBlob returned null'));
            return;
          }

          const reader = new FileReader();
          reader.onload = (e) => {
            const dataUrl = e.target?.result as string;
            const baseName = file.name.replace(/\.[^/.]+$/, '');
            resolve({
              webpBlob: blob,
              webpDataUrl: dataUrl,
              originalSize: file.size,
              convertedSize: blob.size,
              filename: `${baseName}.webp`,
            });
          };
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        },
        'image/webp',
        quality
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`Failed to load image: ${file.name}`));
    };

    img.src = objectUrl;
  });
}

/**
 * Validates that a file is an accepted image type before conversion.
 */
export function isValidImageFile(file: File): boolean {
  const accepted = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp', 'image/bmp'];
  return accepted.includes(file.type);
}

/**
 * Formats file size into a human-readable string.
 */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
