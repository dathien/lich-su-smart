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

const PROTECTED_HISTORICAL_PHRASES: readonly string[] = [
  'Điện Biên Phủ',
  'Hồ Chí Minh',
  'Mường Thanh',
  'Đồi A1',
  'Đồi C1',
  'Đồi E1',
  'Him Lam',
  'Độc Lập',
  'Bản Kéo',
  'Hồng Cúm',
  'Liên hợp quốc',
  'Đông Nam Á',
  'Việt Nam',
  'Hoàng Sa',
  'Trường Sa',
  'Bạch Đằng',
  'Chi Lăng',
  'Xương Giang',
  'Ngọc Hồi',
  'Đống Đa',
  'Rạch Gầm',
  'Xoài Mút',
  'Thăng Long',
  'Đại Việt',
  'Văn Lang',
  'Âu Lạc',
  'Cổ Loa',
  'Đông Sơn',
  'Việt Minh',
  'Biển Đông',
  'Hội An',
  'Mỹ Sơn',
  'Lớp 10',
  'Lớp 11',
  'Lớp 12',
];

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const PROTECTED_PHRASE_REGEX = new RegExp(
  `(${PROTECTED_HISTORICAL_PHRASES.map(escapeRegex).join('|')})`,
  'g',
);

/**
 * Giữ nguyên cụm từ lịch sử ngắn, tên địa danh, mốc ngày và mã câu hỏi
 * (chỉ áp dụng chọn lọc lúc hiển thị, không làm biến đổi dữ liệu lưu trữ).
 */
export function protectHistoricalPhrases(text: string): string {
  const normalized = normalizeVietnameseText(text);
  if (!normalized) return '';
  return normalized
    .replace(PROTECTED_PHRASE_REGEX, (match) => match.replace(/ /g, '\u00A0'))
    .replace(/\b(\d{1,2}\/\d{1,2}\/\d{4})\b/g, (m) => m)
    .replace(/\b(\d+)\s+(điểm|câu|phút|giai đoạn|năm|thế kỷ|km|m)\b/gi, '$1\u00A0$2');
}

/**
 * Ngăn tình trạng rớt một từ ngắn đơn lẻ ở cuối tiêu đề tiếng Việt
 * (ví dụ: "... phía Đông", "... lịch sử", "... chiến thắng") bằng cách liên kết
 * hai từ cuối với khoảng trắng không ngắt dòng kết hợp CSS text-wrap: balance.
 */
export function preventVietnameseOrphan(text: string): string {
  const normalized = normalizeVietnameseText(text).trim().replace(/\s+/g, ' ');
  if (!normalized) return '';
  const words = normalized.split(' ');
  if (words.length < 4) return protectHistoricalPhrases(normalized);
  const lastWord = words[words.length - 1];
  const prevWord = words[words.length - 2];
  if (lastWord.length <= 7 && prevWord.length + lastWord.length <= 16) {
    words.splice(words.length - 2, 2, `${prevWord}\u00A0${lastWord}`);
    return protectHistoricalPhrases(words.join(' ')).replace(/(\S+) (\S+)$/, (m, a, b) =>
      b.length <= 7 && a.length + b.length <= 16 ? `${a}\u00A0${b}` : m,
    );
  }
  return protectHistoricalPhrases(normalized);
}

export interface SplitStageHeadingResult {
  cleanTitle: string;
  timeLabel: string;
  stageCounter: string;
  metaLine: string;
}

/**
 * Tách tiêu đề giai đoạn lịch sử thành các thành phần độc lập:
 * - Tên giai đoạn sạch, cân đối (không lặp mốc thời gian trong ngoặc đơn)
 * - Mốc thời gian riêng biệt
 * - Số thứ tự giai đoạn (ví dụ: Giai đoạn 2/3)
 * - Dòng phụ gộp chuẩn hóa (ví dụ: 30/03 – 26/04/1954 · Giai đoạn 2/3)
 * Không cắt bớt hay làm mất bất kỳ thông tin lịch sử nào.
 */
export function splitStageHeading(
  rawTitle: string,
  fallbackTimeLabel?: string,
  stageIndex?: number,
  totalStages?: number
): SplitStageHeadingResult {
  let workingTitle = normalizeVietnameseText(rawTitle).trim().replace(/\s+/g, ' ');
  let extractedTime = '';

  const parenTimeRegex = /\s*\(([^()]*\d[^()]*)\)/;
  const match = workingTitle.match(parenTimeRegex);
  if (match && match[1]) {
    extractedTime = match[1].trim();
    workingTitle = workingTitle
      .replace(parenTimeRegex, '')
      .replace(/\s*:\s*/g, ': ')
      .replace(/\s+([,.;:!?])/g, '$1')
      .replace(/\s+/g, ' ')
      .trim();
  }

  const normalizedFallback = fallbackTimeLabel
    ? normalizeVietnameseText(fallbackTimeLabel).trim()
    : '';

  const timeLabel =
    extractedTime && (!normalizedFallback || extractedTime.length >= normalizedFallback.length)
      ? extractedTime
      : normalizedFallback || extractedTime;

  const stageCounter =
    typeof stageIndex === 'number' && typeof totalStages === 'number' && totalStages > 0
      ? `Giai đoạn ${stageIndex + 1}/${totalStages}`
      : '';

  const metaParts: string[] = [];
  if (timeLabel) metaParts.push(timeLabel);
  if (stageCounter) metaParts.push(stageCounter);

  return {
    cleanTitle: preventVietnameseOrphan(workingTitle || rawTitle),
    timeLabel,
    stageCounter,
    metaLine: metaParts.join(' · '),
  };
}

