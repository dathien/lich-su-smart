export const APP_FONT_FAMILY = '"Be Vietnam Pro", Arial, sans-serif';

/**
 * Chuẩn hóa văn bản tiếng Việt về dạng Unicode NFC, loại bỏ ký tự vô hình
 * hoặc ký tự thay thế lỗi mã hóa phát sinh khi nhập từ Word, PDF, Excel.
 */
export function normalizeVietnameseText(text: string): string {
  if (!text) return '';
  return text
    .replace(/\u00A0/g, ' ')
    .replace(/[\u200B\u200C\u200D\uFEFF\u00AD\uFFFD]/g, '')
    .replace(/\s+([\u0300-\u036F])/g, '$1')
    .normalize('NFC');
}

/**
 * Tách chuỗi tiếng Việt theo từng cụm grapheme hoàn chỉnh bằng Intl.Segmenter
 * để không bao giờ tách rời dấu thanh khỏi chữ cái gốc.
 */
export function segmentVietnameseGraphemes(text: string): string[] {
  const normalized = normalizeVietnameseText(text);
  if (!normalized) return [];
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const segmenter = new Intl.Segmenter('vi', { granularity: 'grapheme' });
    return Array.from(segmenter.segment(normalized), (s) => s.segment);
  }
  return Array.from(normalized);
}

/**
 * Đợi bộ font Be Vietnam Pro cục bộ tải hoàn tất trước khi vẽ lên Canvas 2D / WebGL.
 */
export async function waitForAppFonts(): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  try {
    await Promise.all([
      document.fonts.load('400 16px "Be Vietnam Pro"'),
      document.fonts.load('600 16px "Be Vietnam Pro"'),
      document.fonts.load('700 16px "Be Vietnam Pro"'),
      document.fonts.ready,
    ]);
  } catch {
    // Fallback gracefully if FontFaceSet API rejects in restricted environments
  }
}
