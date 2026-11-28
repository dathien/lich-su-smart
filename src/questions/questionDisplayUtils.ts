import type {
  CognitiveLevel,
  HistoryCompetency,
  QuestionOption,
  QuestionType,
} from '../types/history';
import { stripHtmlToPlainText } from './htmlSanitizer';

export const LEVEL_LABELS: Record<CognitiveLevel, string> = {
  nhan_biet: 'Nhận biết',
  thong_hieu: 'Thông hiểu',
  van_dung: 'Vận dụng',
};

export const TYPE_LABELS: Record<QuestionType, string> = {
  mcq: 'Trắc nghiệm 4 lựa chọn',
  true_false_4: 'Đúng – Sai',
  essay: 'Tự luận',
  source_analysis: 'Khai thác tư liệu',
  map_reading: 'Đọc lược đồ / bản đồ',
  data_analysis: 'Phân tích số liệu',
};

export const COMP_LABELS: Record<HistoryCompetency, string> = {
  tim_hieu_lich_su: 'Tìm hiểu lịch sử',
  nhan_thuc_tu_duy_lich_su: 'Nhận thức và tư duy lịch sử',
  van_dung_kien_thuc_ki_nang: 'Vận dụng kiến thức, kĩ năng',
};

/**
 * Adaptive MCQ option layout (§9):
 * - Short concise options (<= 52 chars, no images/tables/lists): 2 columns on desktop/tablet.
 * - Long options or options with tables/images/line breaks: 1 full-width column so text never clips or wraps unevenly.
 */
export function shouldUseSingleColumnOptions(options?: QuestionOption[]): boolean {
  if (!options || options.length === 0) return true;
  for (const opt of options) {
    const rawHtml = opt.html ?? '';
    if (/<(?:img|table|ul|ol|blockquote)/i.test(rawHtml)) return true;
    const plain = stripHtmlToPlainText(rawHtml || opt.text).trim();
    if (plain.length > 52 || plain.includes('\n')) return true;
  }
  return false;
}
