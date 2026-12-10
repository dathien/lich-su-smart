import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  ImageRun,
  Packer,
  PageOrientation,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  UnderlineType,
  WidthType,
} from 'docx';
import ExcelJS from 'exceljs';
import { jsPDF } from 'jspdf';
import JSZip from 'jszip';
import type {
  ClassroomRecord,
  ExamDocument,
  ExamMatrix,
  QuestionItem,
  ShuffledExamVariant,
  SubmissionRecord,
} from '../types/history';
import { MatrixEngine, SpecificationEngine } from './assessmentEngines';
import { sanitizeRichHtml, stripHtmlToPlainText } from '../questions/htmlSanitizer';
import { APP_FONT_FAMILY, normalizeVietnameseText, waitForAppFonts } from '../utils/vietnameseText';

const DEFAULT_FONT = 'Times New Roman';

function triggerDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ==================== HTML-TO-DOCX RICH CONVERTER ====================
interface RunFormat {
  bold?: boolean;
  italics?: boolean;
  underline?: boolean;
  strike?: boolean;
  superScript?: boolean;
  subScript?: boolean;
  color?: string;
  size?: number;
}

function parseHexColor(styleColor: string | null | undefined): string | undefined {
  if (!styleColor) return undefined;
  const trimmed = styleColor.trim();
  const hex = trimmed.match(/^#([0-9a-f]{6})$/i);
  if (hex) return hex[1].toUpperCase();
  const rgb = trimmed.match(/^rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/i);
  if (rgb) {
    return [rgb[1], rgb[2], rgb[3]]
      .map((n) => Math.max(0, Math.min(255, Number(n))).toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase();
  }
  return undefined;
}

function decodeBase64DataUrl(src: string): { data: Uint8Array; type: 'png' | 'jpg' | 'gif' | 'bmp' } | null {
  const m = src.match(/^data:image\/(png|jpeg|jpg|gif|bmp);base64,([A-Za-z0-9+/=]+)$/i);
  if (!m) return null;
  try {
    const rawType = m[1].toLowerCase();
    const type: 'png' | 'jpg' | 'gif' | 'bmp' = rawType === 'jpeg' ? 'jpg' : (rawType as 'png' | 'jpg' | 'gif' | 'bmp');
    const binary = atob(m[2]);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return { data: bytes, type };
  } catch {
    return null;
  }
}

function collectInlineRuns(node: Node, fmt: RunFormat, out: Array<TextRun | ImageRun>) {
  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.textContent ?? '';
    if (text) {
      out.push(
        new TextRun({
          text,
          font: DEFAULT_FONT,
          size: fmt.size ?? 24,
          bold: fmt.bold,
          italics: fmt.italics,
          underline: fmt.underline ? { type: UnderlineType.SINGLE } : undefined,
          strike: fmt.strike,
          superScript: fmt.superScript,
          subScript: fmt.subScript,
          color: fmt.color,
        }),
      );
    }
    return;
  }

  if (node.nodeType !== Node.ELEMENT_NODE) return;
  const el = node as HTMLElement;
  const tag = el.tagName.toLowerCase();

  if (tag === 'br') {
    out.push(new TextRun({ text: '', break: 1, font: DEFAULT_FONT }));
    return;
  }

  if (tag === 'img') {
    const src = el.getAttribute('src') ?? '';
    const decoded = decodeBase64DataUrl(src);
    if (decoded) {
      out.push(
        new ImageRun({
          data: decoded.data,
          type: decoded.type,
          transformation: { width: 420, height: 260 },
        }),
      );
    } else {
      const alt = el.getAttribute('alt') || 'Hình tư liệu lịch sử';
      out.push(new TextRun({ text: `[Hình: ${alt}]`, italics: true, font: DEFAULT_FONT, size: 22 }));
    }
    return;
  }

  const nextFmt: RunFormat = { ...fmt };
  if (tag === 'strong' || tag === 'b') nextFmt.bold = true;
  if (tag === 'em' || tag === 'i') nextFmt.italics = true;
  if (tag === 'u') nextFmt.underline = true;
  if (tag === 's' || tag === 'del') nextFmt.strike = true;
  if (tag === 'sup') nextFmt.superScript = true;
  if (tag === 'sub') nextFmt.subScript = true;
  if (el.style?.color) {
    const hex = parseHexColor(el.style.color);
    if (hex) nextFmt.color = hex;
  }

  for (const child of Array.from(el.childNodes)) {
    collectInlineRuns(child, nextFmt, out);
  }
}

function htmlToInlineRuns(html: string | undefined, fallbackText: string, baseFmt: RunFormat = {}): Array<TextRun | ImageRun> {
  const runs: Array<TextRun | ImageRun> = [];
  if (!html || !html.trim() || typeof DOMParser === 'undefined') {
    if (fallbackText) {
      runs.push(
        new TextRun({
          text: fallbackText,
          font: DEFAULT_FONT,
          size: baseFmt.size ?? 24,
          bold: baseFmt.bold,
          italics: baseFmt.italics,
        }),
      );
    }
    return runs;
  }
  const safe = sanitizeRichHtml(html);
  const doc = new DOMParser().parseFromString(safe, 'text/html');
  for (const child of Array.from(doc.body.childNodes)) {
    collectInlineRuns(child, baseFmt, runs);
  }
  if (runs.length === 0 && fallbackText) {
    runs.push(new TextRun({ text: fallbackText, font: DEFAULT_FONT, size: baseFmt.size ?? 24 }));
  }
  return runs;
}

function htmlToDocxBlocks(
  html: string | undefined,
  fallbackText: string,
  prefixRun?: TextRun,
  baseIndent = 0,
  baseFmt: RunFormat = {},
): Array<Paragraph | Table> {
  const blocks: Array<Paragraph | Table> = [];
  if (!html || !html.trim() || typeof DOMParser === 'undefined') {
    const lines = fallbackText.split(/\r?\n/).filter(Boolean);
    lines.forEach((line, i) => {
      const children: Array<TextRun | ImageRun> = [];
      if (i === 0 && prefixRun) children.push(prefixRun);
      children.push(
        new TextRun({
          text: line,
          font: DEFAULT_FONT,
          size: baseFmt.size ?? 24,
          bold: baseFmt.bold,
          italics: baseFmt.italics,
        }),
      );
      blocks.push(
        new Paragraph({
          indent: baseIndent ? { left: baseIndent } : undefined,
          spacing: { before: i === 0 ? 80 : 30, after: 40 },
          children,
        }),
      );
    });
    return blocks;
  }

  const safe = sanitizeRichHtml(html);
  const doc = new DOMParser().parseFromString(safe, 'text/html');
  const border = { style: BorderStyle.SINGLE, size: 1, color: '666666' };
  const borders = { top: border, bottom: border, left: border, right: border };
  let usedPrefix = false;

  const pushPara = (el: HTMLElement, extraIndent = 0, extraFmt: RunFormat = {}) => {
    const runs: Array<TextRun | ImageRun> = [];
    if (!usedPrefix && prefixRun) {
      runs.push(prefixRun);
      usedPrefix = true;
    }
    collectInlineRuns(el, { ...baseFmt, ...extraFmt }, runs);
    if (runs.length === 0) return;
    blocks.push(
      new Paragraph({
        indent: baseIndent + extraIndent > 0 ? { left: baseIndent + extraIndent } : undefined,
        spacing: { before: 40, after: 40 },
        children: runs,
      }),
    );
  };

  for (const child of Array.from(doc.body.children)) {
    const el = child as HTMLElement;
    const tag = el.tagName.toLowerCase();

    if (tag === 'table') {
      const trNodes = Array.from(el.querySelectorAll('tr'));
      if (trNodes.length > 0) {
        const rows = trNodes.map(
          (tr) =>
            new TableRow({
              children: Array.from(tr.children).map((cell) => {
                const isHeader = cell.tagName.toLowerCase() === 'th';
                const runs: Array<TextRun | ImageRun> = [];
                collectInlineRuns(cell, { ...baseFmt, bold: isHeader, size: 22 }, runs);
                return new TableCell({
                  borders,
                  children: [new Paragraph({ children: runs })],
                });
              }),
            }),
        );
        blocks.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows }));
      }
    } else if (tag === 'ul' || tag === 'ol') {
      const items = Array.from(el.querySelectorAll(':scope > li'));
      items.forEach((li, idx) => {
        const runs: Array<TextRun | ImageRun> = [
          new TextRun({
            text: tag === 'ol' ? `${idx + 1}. ` : '• ',
            font: DEFAULT_FONT,
            size: baseFmt.size ?? 24,
            bold: true,
          }),
        ];
        collectInlineRuns(li, baseFmt, runs);
        blocks.push(
          new Paragraph({
            indent: { left: baseIndent + 360 },
            spacing: { after: 30 },
            children: runs,
          }),
        );
      });
    } else if (tag === 'blockquote') {
      pushPara(el, 280, { italics: true });
    } else {
      pushPara(el, 0);
    }
  }

  if (blocks.length === 0) {
    return htmlToDocxBlocks(undefined, fallbackText, prefixRun, baseIndent, baseFmt);
  }
  return blocks;
}

// ==================== WORD (.DOCX) BUILDERS (TIMES NEW ROMAN CHUẨN) ====================
async function buildExamDocxBlob(exam: ExamDocument, includeAnswers = false): Promise<Blob> {
  const mcq = exam.questions.filter((q) => q.type !== 'true_false_4' && q.type !== 'essay');
  const tf = exam.questions.filter((q) => q.type === 'true_false_4');
  const essay = exam.questions.filter((q) => q.type === 'essay');

  const children: Array<Paragraph | Table> = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: `${exam.departmentName.toUpperCase()}  |  ${exam.schoolName.toUpperCase()}`,
          bold: true,
          font: DEFAULT_FONT,
          size: 24,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 120, after: 80 },
      children: [
        new TextRun({
          text: `${includeAnswers ? 'ĐÁP ÁN & HƯỚNG DẪN CHẤM – ' : ''}${exam.title.toUpperCase()}`,
          bold: true,
          font: DEFAULT_FONT,
          size: 28,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 160 },
      children: [
        new TextRun({
          text: `Môn: Lịch sử lớp ${exam.grade}  •  Năm học: ${exam.schoolYear}  •  Thời gian: ${exam.durationMinutes} phút  •  Mã đề: ${exam.examCode}`,
          italics: true,
          font: DEFAULT_FONT,
          size: 23,
        }),
      ],
    }),
  ];

  if (!includeAnswers) {
    children.push(
      new Paragraph({
        spacing: { after: 180 },
        children: [
          new TextRun({
            text: 'Họ và tên thí sinh: ....................................................  Số báo danh: ........................',
            font: DEFAULT_FONT,
            size: 24,
          }),
        ],
      }),
    );
  }

  if (mcq.length > 0) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 160, after: 100 },
        children: [
          new TextRun({
            text: `PHẦN I. Câu trắc nghiệm nhiều phương án lựa chọn (${mcq.length} câu – thí sinh chọn một phương án đúng nhất).`,
            bold: true,
            font: DEFAULT_FONT,
            size: 25,
          }),
        ],
      }),
    );

    mcq.forEach((q, idx) => {
      if (q.sourcePassage || q.sourcePassageHtml) {
        children.push(
          ...htmlToDocxBlocks(
            q.sourcePassageHtml,
            `Tư liệu: ${q.sourcePassage ?? ''}`,
            undefined,
            240,
            { italics: true, size: 23 },
          ),
        );
      }
      children.push(
        ...htmlToDocxBlocks(
          q.contentHtml,
          q.content,
          new TextRun({ text: `Câu ${idx + 1}. `, bold: true, font: DEFAULT_FONT, size: 24 }),
          0,
          { size: 24 },
        ),
      );
      q.options?.forEach((o) => {
        const isAns = includeAnswers && o.key === q.correctOption;
        const optRuns = htmlToInlineRuns(o.html, o.text, { bold: isAns, size: 24 });
        children.push(
          new Paragraph({
            indent: { left: 360 },
            spacing: { after: 30 },
            children: [
              new TextRun({ text: `${o.key}. `, bold: true, font: DEFAULT_FONT, size: 24 }),
              ...optRuns,
              ...(isAns
                ? [new TextRun({ text: '  [ĐÁP ÁN ĐÚNG]', bold: true, color: '15803D', font: DEFAULT_FONT, size: 22 })]
                : []),
            ],
          }),
        );
      });
      if (includeAnswers && (q.explanation || q.explanationHtml)) {
        children.push(
          ...htmlToDocxBlocks(
            q.explanationHtml,
            q.explanation,
            new TextRun({ text: 'Giải thích: ', bold: true, italics: true, font: DEFAULT_FONT, size: 22 }),
            360,
            { italics: true, size: 22 },
          ),
        );
      }
    });
  }

  if (tf.length > 0) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 220, after: 100 },
        children: [
          new TextRun({
            text: `PHẦN II. Câu trắc nghiệm Đúng/Sai (${tf.length} câu – trong mỗi ý a, b, c, d thí sinh chọn Đúng hoặc Sai).`,
            bold: true,
            font: DEFAULT_FONT,
            size: 25,
          }),
        ],
      }),
    );

    tf.forEach((q, idx) => {
      children.push(
        ...htmlToDocxBlocks(
          q.contentHtml,
          q.content,
          new TextRun({ text: `Câu ${idx + 1}. `, bold: true, font: DEFAULT_FONT, size: 24 }),
          0,
          { size: 24 },
        ),
      );
      if (q.sourcePassage || q.sourcePassageHtml) {
        children.push(
          ...htmlToDocxBlocks(q.sourcePassageHtml, q.sourcePassage ?? '', undefined, 240, { italics: true, size: 23 }),
        );
      }
      if (q.sourceCitation) {
        children.push(
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            spacing: { after: 60 },
            children: [new TextRun({ text: `(${q.sourceCitation})`, italics: true, font: DEFAULT_FONT, size: 21 })],
          }),
        );
      }
      q.statements?.forEach((st) => {
        const stRuns = htmlToInlineRuns(st.html, st.text, { size: 24 });
        children.push(
          new Paragraph({
            indent: { left: 360 },
            spacing: { after: 30 },
            children: [
              new TextRun({ text: `${st.key}) `, bold: true, font: DEFAULT_FONT, size: 24 }),
              ...stRuns,
              ...(includeAnswers
                ? [
                    new TextRun({
                      text: `  [${st.isTrue ? 'ĐÚNG' : 'SAI'}]`,
                      bold: true,
                      color: st.isTrue ? '15803D' : 'B91C1C',
                      font: DEFAULT_FONT,
                      size: 22,
                    }),
                  ]
                : []),
            ],
          }),
        );
        if (includeAnswers && st.explanation) {
          children.push(
            new Paragraph({
              indent: { left: 540 },
              spacing: { after: 20 },
              children: [new TextRun({ text: `→ ${st.explanation}`, italics: true, font: DEFAULT_FONT, size: 21 })],
            }),
          );
        }
      });
    });
  }

  if (essay.length > 0) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 220, after: 100 },
        children: [
          new TextRun({
            text: `PHẦN III. Tự luận (${essay.length} câu).`,
            bold: true,
            font: DEFAULT_FONT,
            size: 25,
          }),
        ],
      }),
    );

    essay.forEach((q, idx) => {
      children.push(
        ...htmlToDocxBlocks(
          q.contentHtml,
          q.content,
          new TextRun({ text: `Câu ${idx + 1} (${q.points} điểm). `, bold: true, font: DEFAULT_FONT, size: 24 }),
          0,
          { size: 24 },
        ),
      );
      if (q.essayItems && q.essayItems.length > 0) {
        q.essayItems.forEach((sub) => {
          children.push(
            new Paragraph({
              indent: { left: 360 },
              spacing: { after: 30 },
              children: [
                new TextRun({ text: `${sub.label} (${sub.points}đ) `, bold: true, font: DEFAULT_FONT, size: 23 }),
                new TextRun({ text: sub.prompt, font: DEFAULT_FONT, size: 23 }),
              ],
            }),
          );
          if (includeAnswers && sub.rubric) {
            children.push(
              new Paragraph({
                indent: { left: 540 },
                spacing: { after: 40 },
                children: [new TextRun({ text: `Biểu điểm: ${sub.rubric}`, italics: true, font: DEFAULT_FONT, size: 21 })],
              }),
            );
          }
        });
      } else if (includeAnswers && (q.essayRubric || q.essayRubricHtml)) {
        children.push(
          ...htmlToDocxBlocks(
            q.essayRubricHtml,
            q.essayRubric ?? '',
            new TextRun({ text: 'Hướng dẫn chấm: ', bold: true, italics: true, font: DEFAULT_FONT, size: 22 }),
            360,
            { italics: true, size: 22 },
          ),
        );
      }
    });
  }

  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 240 },
      children: [new TextRun({ text: '---------- HẾT ----------', bold: true, font: DEFAULT_FONT, size: 24 })],
    }),
  );

  const doc = new Document({
    styles: {
      default: {
        document: {
          run: { font: DEFAULT_FONT, size: 24 },
        },
      },
    },
    sections: [{ properties: {}, children }],
  });

  return Packer.toBlob(doc);
}

async function buildMatrixDocxBlob(matrix: ExamMatrix): Promise<Blob> {
  const summary = MatrixEngine.summarizeMatrix(matrix);
  const border = { style: BorderStyle.SINGLE, size: 1, color: '666666' };
  const borders = { top: border, bottom: border, left: border, right: border };

  const headerRow = new TableRow({
    children: [
      'TT',
      'Chủ đề / Chương',
      'Nội dung / Đơn vị kiến thức',
      'MCQ NB',
      'MCQ TH',
      'MCQ VD',
      'Số câu Đ/S',
      'Ý Đ/S (NB-TH-VD)',
      'Tự luận',
      'Điểm TL',
    ].map(
      (h) =>
        new TableCell({
          borders,
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [new TextRun({ text: h, bold: true, font: DEFAULT_FONT, size: 20 })],
            }),
          ],
        }),
    ),
  });

  const dataRows = matrix.rows.map(
    (r, idx) =>
      new TableRow({
        children: [
          String(idx + 1),
          r.themeTitle,
          r.knowledgeUnit,
          String(r.mcqNB),
          String(r.mcqTH),
          String(r.mcqVD),
          String(r.tfQuestionCount),
          `${r.tfStmtNB}-${r.tfStmtTH}-${r.tfStmtVD}`,
          String(r.essayNB + r.essayTH + r.essayVD),
          String(r.essayPoints),
        ].map(
          (val) =>
            new TableCell({
              borders,
              children: [new Paragraph({ children: [new TextRun({ text: val, font: DEFAULT_FONT, size: 20 })] })],
            }),
        ),
      }),
  );

  const totalRow = new TableRow({
    children: [
      '',
      'TỔNG CỘNG',
      `Tổng điểm: ${summary.totalPoints}đ | Tỉ lệ: ${summary.nbPercent}% NB – ${summary.thPercent}% TH – ${summary.vdPercent}% VD`,
      String(summary.mcqNB),
      String(summary.mcqTH),
      String(summary.mcqVD),
      String(summary.tfQuestions),
      `${summary.tfStmtNB}-${summary.tfStmtTH}-${summary.tfStmtVD}`,
      String(summary.essayCount),
      String(summary.essayPoints),
    ].map(
      (val) =>
        new TableCell({
          borders,
          children: [new Paragraph({ children: [new TextRun({ text: val, bold: true, font: DEFAULT_FONT, size: 20 })] })],
        }),
    ),
  });

  const doc = new Document({
    styles: { default: { document: { run: { font: DEFAULT_FONT, size: 22 } } } },
    sections: [
      {
        properties: { page: { size: { orientation: PageOrientation.LANDSCAPE } } },
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 140 },
            children: [new TextRun({ text: matrix.title.toUpperCase(), bold: true, font: DEFAULT_FONT, size: 26 })],
          }),
          new Paragraph({
            spacing: { after: 120 },
            children: [new TextRun({ text: `Quy ước chấm điểm: ${matrix.scoringConventionNote}`, italics: true, font: DEFAULT_FONT, size: 21 })],
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [headerRow, ...dataRows, totalRow],
          }),
        ],
      },
    ],
  });

  return Packer.toBlob(doc);
}

async function buildSpecificationDocxBlob(matrix: ExamMatrix, exam?: ExamDocument): Promise<Blob> {
  const specs = SpecificationEngine.buildFromMatrix(matrix, exam);
  const border = { style: BorderStyle.SINGLE, size: 1, color: '666666' };
  const borders = { top: border, bottom: border, left: border, right: border };

  const headerRow = new TableRow({
    children: [
      'TT',
      'Chủ đề',
      'Đơn vị kiến thức',
      'Yêu cầu cần đạt (GDPT 2018)',
      'Năng lực lịch sử',
      'MCQ (NB/TH/VD)',
      'Đúng/Sai',
      'Tự luận',
      'Mã câu liên kết',
    ].map(
      (h) =>
        new TableCell({
          borders,
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [new TextRun({ text: h, bold: true, font: DEFAULT_FONT, size: 20 })],
            }),
          ],
        }),
    ),
  });

  const rows = specs.map(
    (s, idx) =>
      new TableRow({
        children: [
          String(idx + 1),
          s.themeTitle,
          s.knowledgeUnit,
          s.learningOutcome,
          s.competencyLabel,
          `${s.mcqNB}/${s.mcqTH}/${s.mcqVD}`,
          `${s.tfQuestionCount} câu (${s.tfStmtBreakdown})`,
          s.essayCount > 0 ? `${s.essayCount} câu (${s.essayPoints}đ)` : '0',
          s.mappedQuestionCodes.join(', ') || '—',
        ].map(
          (val) =>
            new TableCell({
              borders,
              children: [new Paragraph({ children: [new TextRun({ text: val, font: DEFAULT_FONT, size: 19 })] })],
            }),
        ),
      }),
  );

  const doc = new Document({
    styles: { default: { document: { run: { font: DEFAULT_FONT, size: 22 } } } },
    sections: [
      {
        properties: { page: { size: { orientation: PageOrientation.LANDSCAPE } } },
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 140 },
            children: [
              new TextRun({
                text: `BẢN ĐẶC TẢ ĐỀ KIỂM TRA – ${exam ? exam.title.toUpperCase() : matrix.title.toUpperCase()}`,
                bold: true,
                font: DEFAULT_FONT,
                size: 26,
              }),
            ],
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [headerRow, ...rows],
          }),
        ],
      },
    ],
  });

  return Packer.toBlob(doc);
}

async function buildMatrixExcelBuffer(matrix: ExamMatrix, exam?: ExamDocument) {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Ma tran de');
  ws.addRow([matrix.title]);
  ws.addRow([`Thời gian: ${matrix.durationMinutes} phút`, `Tổng điểm: ${matrix.totalPoints}`]);
  ws.addRow([
    'TT',
    'Chủ đề',
    'Đơn vị kiến thức',
    'MCQ NB',
    'MCQ TH',
    'MCQ VD',
    'Số câu Đ/S',
    'Ý Đ/S NB',
    'Ý Đ/S TH',
    'Ý Đ/S VD',
    'Tự luận',
    'Điểm TL',
  ]);
  matrix.rows.forEach((r, idx) => {
    ws.addRow([
      idx + 1,
      r.themeTitle,
      r.knowledgeUnit,
      r.mcqNB,
      r.mcqTH,
      r.mcqVD,
      r.tfQuestionCount,
      r.tfStmtNB,
      r.tfStmtTH,
      r.tfStmtVD,
      r.essayNB + r.essayTH + r.essayVD,
      r.essayPoints,
    ]);
  });

  const specWs = wb.addWorksheet('Ban dac ta');
  specWs.addRow(['TT', 'Chủ đề', 'Đơn vị kiến thức', 'Yêu cầu cần đạt', 'Năng lực', 'MCQ (NB/TH/VD)', 'Câu Đ/S', 'Phân bổ ý Đ/S', 'Mã câu liên kết']);
  const specs = SpecificationEngine.buildFromMatrix(matrix, exam);
  specs.forEach((s, idx) => {
    specWs.addRow([
      idx + 1,
      s.themeTitle,
      s.knowledgeUnit,
      s.learningOutcome,
      s.competencyLabel,
      `${s.mcqNB}/${s.mcqTH}/${s.mcqVD}`,
      s.tfQuestionCount,
      s.tfStmtBreakdown,
      s.mappedQuestionCodes.join(', '),
    ]);
  });

  return wb.xlsx.writeBuffer();
}

// ==================== VIETNAMESE-SAFE PDF RENDERER (CANVAS -> JSPDF A4) ====================
async function renderVietnameseTextPdf(title: string, subtitle: string, lines: string[], fileName: string) {
  await waitForAppFonts();
  const safeTitle = normalizeVietnameseText(title);
  const safeSubtitle = normalizeVietnameseText(subtitle);
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidthPx = 1240;
  const pageHeightPx = 1754;
  const marginX = 92;
  const marginY = 96;
  const maxWidth = pageWidthPx - marginX * 2;
  const lineHeight = 36;

  const wrapText = (ctx: CanvasRenderingContext2D, text: string): string[] => {
    const words = normalizeVietnameseText(text).split(/\s+/);
    const out: string[] = [];
    let current = '';
    for (const w of words) {
      const test = current ? `${current} ${w}` : w;
      if (ctx.measureText(test).width > maxWidth && current) {
        out.push(current);
        current = w;
      } else {
        current = test;
      }
    }
    if (current) out.push(current);
    return out.length > 0 ? out : [''];
  };

  let pageIndex = 0;
  const createCanvas = () => {
    const canvas = document.createElement('canvas');
    canvas.width = pageWidthPx;
    canvas.height = pageHeightPx;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, pageWidthPx, pageHeightPx);
    return { canvas, ctx };
  };

  let { canvas, ctx } = createCanvas();
  let y = marginY;

  const drawHeader = () => {
    ctx.fillStyle = '#15294B';
    ctx.font = `700 34px ${APP_FONT_FAMILY}`;
    ctx.fillText(safeTitle, marginX, y);
    y += 44;
    ctx.fillStyle = '#475569';
    ctx.font = `400 22px ${APP_FONT_FAMILY}`;
    ctx.fillText(safeSubtitle, marginX, y);
    y += 26;
    ctx.strokeStyle = '#C49A4C';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(marginX, y);
    ctx.lineTo(pageWidthPx - marginX, y);
    ctx.stroke();
    y += 46;
  };

  const flushPage = () => {
    ctx.fillStyle = '#64748B';
    ctx.font = `400 18px ${APP_FONT_FAMILY}`;
    ctx.fillText(`HISTORY SMART 3D – Trang ${pageIndex + 1}`, marginX, pageHeightPx - 44);
    const imgData = canvas.toDataURL('image/jpeg', 0.92);
    if (pageIndex > 0) pdf.addPage();
    pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297);
    pageIndex++;
  };

  drawHeader();

  for (const rawLine of lines) {
    const isHeading = rawLine.startsWith('##');
    const clean = normalizeVietnameseText(isHeading ? rawLine.replace(/^##\s*/, '') : rawLine);
    ctx.fillStyle = isHeading ? '#15294B' : '#1E293B';
    ctx.font = isHeading
      ? `700 25px ${APP_FONT_FAMILY}`
      : `400 22px ${APP_FONT_FAMILY}`;

    const wrapped = wrapText(ctx, clean);
    for (const wLine of wrapped) {
      if (y > pageHeightPx - 110) {
        flushPage();
        ({ canvas, ctx } = createCanvas());
        y = marginY;
        ctx.fillStyle = isHeading ? '#15294B' : '#1E293B';
        ctx.font = isHeading
          ? `700 25px ${APP_FONT_FAMILY}`
          : `400 22px ${APP_FONT_FAMILY}`;
      }
      ctx.fillText(wLine, marginX, y);
      y += lineHeight;
    }
    if (isHeading) y += 8;
  }

  flushPage();
  pdf.save(fileName);
}

// ==================== PUBLIC EXPORT ENGINE ====================
export const ExportEngine = {
  async exportExamWord(exam: ExamDocument, includeAnswers = false) {
    const blob = await buildExamDocxBlob(exam, includeAnswers);
    const suffix = includeAnswers ? 'DapAn' : 'DeThi';
    triggerDownload(blob, `${suffix}_LichSu${exam.grade}_Ma${exam.examCode}.docx`);
  },

  async exportAnswerKeyWord(exam: ExamDocument) {
    return this.exportExamWord(exam, true);
  },

  async exportMatrixWord(matrix: ExamMatrix) {
    const blob = await buildMatrixDocxBlob(matrix);
    triggerDownload(blob, `MaTran_LichSu${matrix.grade}.docx`);
  },

  async exportSpecificationWord(matrix: ExamMatrix, exam?: ExamDocument) {
    const blob = await buildSpecificationDocxBlob(matrix, exam);
    triggerDownload(blob, `BanDacTa_LichSu${matrix.grade}.docx`);
  },

  /** Trọn bộ hồ sơ đề (.zip): Đề thi Word + Đáp án Word + Ma trận Word + Bản đặc tả Word + Excel */
  async exportExamDossierZip(exam: ExamDocument, matrix?: ExamMatrix) {
    const syncedMatrix = matrix ?? MatrixEngine.syncMatrixFromExam(exam);
    const zip = new JSZip();
    const [examBlob, ansBlob, matrixDocx, specDocx, excelBuf] = await Promise.all([
      buildExamDocxBlob(exam, false),
      buildExamDocxBlob(exam, true),
      buildMatrixDocxBlob(syncedMatrix),
      buildSpecificationDocxBlob(syncedMatrix, exam),
      buildMatrixExcelBuffer(syncedMatrix, exam),
    ]);

    zip.file(`01_DeThi_LichSu${exam.grade}_Ma${exam.examCode}.docx`, examBlob);
    zip.file(`02_DapAn_HuongDanCham_Ma${exam.examCode}.docx`, ansBlob);
    zip.file(`03_MaTran_LichSu${exam.grade}.docx`, matrixDocx);
    zip.file(`04_BanDacTa_LichSu${exam.grade}.docx`, specDocx);
    zip.file(`05_MaTran_BanDacTa_LichSu${exam.grade}.xlsx`, excelBuf);

    const zipBlob = await zip.generateAsync({ type: 'blob' });
    triggerDownload(zipBlob, `HoSoDeThi_LichSu${exam.grade}_Ma${exam.examCode}.zip`);
  },

  exportExamPdf(exam: ExamDocument, includeAnswers = false) {
    const lines: string[] = [];
    const mcq = exam.questions.filter((q) => q.type !== 'true_false_4' && q.type !== 'essay');
    const tf = exam.questions.filter((q) => q.type === 'true_false_4');
    const essay = exam.questions.filter((q) => q.type === 'essay');

    if (mcq.length > 0) {
      lines.push(`## PHẦN I. Trắc nghiệm nhiều lựa chọn (${mcq.length} câu)`);
      mcq.forEach((q, i) => {
        lines.push(`Câu ${i + 1}. ${stripHtmlToPlainText(q.contentHtml || q.content)}`);
        q.options?.forEach((o) => {
          const mark = includeAnswers && o.key === q.correctOption ? ' [ĐÚNG]' : '';
          lines.push(`   ${o.key}. ${stripHtmlToPlainText(o.html || o.text)}${mark}`);
        });
      });
    }
    if (tf.length > 0) {
      lines.push(`## PHẦN II. Trắc nghiệm Đúng/Sai (${tf.length} câu)`);
      tf.forEach((q, i) => {
        lines.push(`Câu ${i + 1}. ${stripHtmlToPlainText(q.contentHtml || q.content)}`);
        if (q.sourcePassage) lines.push(`   "${stripHtmlToPlainText(q.sourcePassageHtml || q.sourcePassage)}"`);
        q.statements?.forEach((s) => {
          const mark = includeAnswers ? ` [${s.isTrue ? 'Đ' : 'S'}]` : '';
          lines.push(`   ${s.key}) ${stripHtmlToPlainText(s.html || s.text)}${mark}`);
        });
      });
    }
    if (essay.length > 0) {
      lines.push(`## PHẦN III. Tự luận (${essay.length} câu)`);
      essay.forEach((q, i) => {
        lines.push(`Câu ${i + 1} (${q.points}đ). ${stripHtmlToPlainText(q.contentHtml || q.content)}`);
        if (includeAnswers && q.essayRubric) lines.push(`   Hướng dẫn chấm: ${q.essayRubric}`);
      });
    }

    void renderVietnameseTextPdf(
      exam.title,
      `${exam.schoolName} • Lớp ${exam.grade} • Thời gian: ${exam.durationMinutes} phút • Mã đề: ${exam.examCode}`,
      lines,
      `${includeAnswers ? 'DapAn' : 'DeThi'}_LichSu${exam.grade}_Ma${exam.examCode}.pdf`,
    );
  },

  async exportMatrixExcel(matrix: ExamMatrix, exam?: ExamDocument) {
    const buffer = await buildMatrixExcelBuffer(matrix, exam);
    triggerDownload(
      new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
      `MaTran_BanDacTa_LichSu${matrix.grade}.xlsx`,
    );
  },

  async exportQuestionBankExcel(questions: QuestionItem[]) {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Ngan hang cau hoi');
    ws.addRow(['Nội dung câu hỏi', 'A', 'B', 'C', 'D', 'Đáp án đúng', 'Mức độ', 'Chủ đề', 'Giải thích', 'Mã câu', 'Lớp', 'Loại']);
    for (const q of questions) {
      ws.addRow([
        q.content,
        q.options?.[0]?.text ?? q.statements?.[0]?.text ?? '',
        q.options?.[1]?.text ?? q.statements?.[1]?.text ?? '',
        q.options?.[2]?.text ?? q.statements?.[2]?.text ?? '',
        q.options?.[3]?.text ?? q.statements?.[3]?.text ?? '',
        q.type === 'true_false_4'
          ? q.statements?.map((s) => `${s.key}:${s.isTrue ? 'Đ' : 'S'}`).join(' ') ?? ''
          : q.correctOption ?? 'Tự luận',
        q.level,
        q.themeTitle,
        q.explanation,
        q.code,
        q.grade,
        q.type,
      ]);
    }
    const buffer = await wb.xlsx.writeBuffer();
    triggerDownload(
      new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
      'NganHangCauHoi_HistorySmart3D.xlsx',
    );
  },

  async exportShuffledBundleZip(exam: ExamDocument, variants: ShuffledExamVariant[], matrix?: ExamMatrix) {
    const zip = new JSZip();

    // 1. Tạo các tệp đề Word cho từng mã đề
    for (const v of variants) {
      const variantDoc: ExamDocument = { ...exam, examCode: v.examCode, questions: v.questions };
      const examBlob = await buildExamDocxBlob(variantDoc, false);
      zip.file(`De_Ma_${v.examCode}.docx`, examBlob);
    }

    // 2. Tạo bảng đáp án tổng hợp + bảng kiểm chứng đối chiếu Excel
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Bang dap an tong hop');
    ws.addRow(['Câu / Mã đề', ...variants.map((v) => `Mã ${v.examCode}`)]);
    const maxQ = variants[0]?.answerKey.length ?? 0;
    for (let i = 0; i < maxQ; i++) {
      ws.addRow([`Câu ${i + 1}`, ...variants.map((v) => v.answerKey[i]?.correctAnswer ?? '')]);
    }

    const vWs = wb.addWorksheet('Doi chieu kiem chung');
    vWs.addRow(['Mã đề', 'Câu mới', 'Câu gốc', 'Mã câu hỏi', 'Đáp án gốc', 'Đáp án sau trộn', 'Ngữ liệu nguyên vẹn', 'Khớp đáp án']);
    for (const v of variants) {
      for (const row of v.verificationRows ?? []) {
        vWs.addRow([
          v.examCode,
          row.questionNumber,
          row.originalQuestionNumber,
          row.originalCode,
          row.originalAnswer,
          row.shuffledAnswer,
          row.stimulusIntact ? 'Đạt' : 'Cần kiểm tra',
          row.answerIntegrityOk ? 'Đạt' : 'LỖI',
        ]);
      }
    }

    const excelBuf = await wb.xlsx.writeBuffer();
    zip.file('Bang_Dap_An_Va_Kiem_Chung.xlsx', excelBuf);

    // 3. Nếu có ma trận, đính kèm ma trận & bản đặc tả Word
    const syncedMatrix = matrix ?? MatrixEngine.syncMatrixFromExam(exam);
    zip.file('Ma_Tran_De_Thi.docx', await buildMatrixDocxBlob(syncedMatrix));
    zip.file('Ban_Dac_Ta_De_Thi.docx', await buildSpecificationDocxBlob(syncedMatrix, exam));

    const zipBlob = await zip.generateAsync({ type: 'blob' });
    triggerDownload(zipBlob, `BoDeTron_LichSu${exam.grade}_${variants.length}MaDe.zip`);
  },

  async exportClassroomReportExcel(classroom: ClassroomRecord, submissions: SubmissionRecord[]) {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Bang diem lop');
    ws.addRow([`BÁO CÁO KẾT QUẢ KIỂM TRA – LỚP ${classroom.name} (${classroom.schoolYear})`]);
    ws.addRow(['Giáo viên phụ trách:', classroom.teacherName]);
    ws.addRow(['TT', 'Họ và tên học sinh', 'Điểm TN tự động', 'Tổng điểm', 'Trạng thái chấm', 'Nhận xét của GV', 'Thời gian nộp']);
    submissions.forEach((s, idx) => {
      ws.addRow([
        idx + 1,
        s.studentName,
        s.autoScore,
        s.totalScore,
        s.graded ? 'Đã hoàn tất' : 'Chờ chấm tự luận',
        s.teacherComment || '',
        new Date(s.submittedAt).toLocaleString('vi-VN'),
      ]);
    });
    const buf = await wb.xlsx.writeBuffer();
    triggerDownload(
      new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
      `BangDiem_Lop_${classroom.name.replace(/\s+/g, '_')}.xlsx`,
    );
  },
};
