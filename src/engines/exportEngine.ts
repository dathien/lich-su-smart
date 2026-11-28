import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  PageOrientation,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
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

// ==================== WORD (.DOCX) BUILDERS ====================
async function buildExamDocxBlob(exam: ExamDocument, includeAnswers = false): Promise<Blob> {
  const mcq = exam.questions.filter((q) => q.type !== 'true_false_4' && q.type !== 'essay');
  const tf = exam.questions.filter((q) => q.type === 'true_false_4');
  const essay = exam.questions.filter((q) => q.type === 'essay');

  const children: Paragraph[] = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({ text: `${exam.departmentName.toUpperCase()}  |  ${exam.schoolName.toUpperCase()}`, bold: true, size: 22 }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 120, after: 80 },
      children: [new TextRun({ text: exam.title.toUpperCase(), bold: true, size: 28 })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 200 },
      children: [
        new TextRun({
          text: `Môn: Lịch sử lớp ${exam.grade}  •  Năm học: ${exam.schoolYear}  •  Thời gian: ${exam.durationMinutes} phút  •  Mã đề: ${exam.examCode}`,
          italics: true,
          size: 22,
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 200 },
      children: [
        new TextRun({ text: 'Họ và tên thí sinh: ....................................................  Số báo danh: ........................', size: 22 }),
      ],
    }),
  ];

  if (mcq.length > 0) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 160, after: 120 },
        children: [
          new TextRun({
            text: `PHẦN I. Câu trắc nghiệm nhiều phương án lựa chọn (${mcq.length} câu – thí sinh chọn một phương án đúng nhất).`,
            bold: true,
            size: 24,
          }),
        ],
      }),
    );

    mcq.forEach((q, idx) => {
      if (q.sourcePassage) {
        children.push(
          new Paragraph({
            spacing: { before: 80, after: 60 },
            children: [new TextRun({ text: `Tư liệu: ${q.sourcePassage}`, italics: true, size: 22 })],
          }),
        );
      }
      children.push(
        new Paragraph({
          spacing: { before: 100, after: 40 },
          children: [
            new TextRun({ text: `Câu ${idx + 1}. `, bold: true, size: 23 }),
            new TextRun({ text: q.content, size: 23 }),
          ],
        }),
      );
      q.options?.forEach((o) => {
        const isAns = includeAnswers && o.key === q.correctOption;
        children.push(
          new Paragraph({
            indent: { left: 360 },
            spacing: { after: 30 },
            children: [
              new TextRun({
                text: `${o.key}. ${o.text}${isAns ? '  [ĐÁP ÁN ĐÚNG]' : ''}`,
                bold: isAns,
                size: 22,
              }),
            ],
          }),
        );
      });
      if (includeAnswers && q.explanation) {
        children.push(
          new Paragraph({
            indent: { left: 360 },
            spacing: { after: 60 },
            children: [new TextRun({ text: `Giải thích: ${q.explanation}`, italics: true, size: 21 })],
          }),
        );
      }
    });
  }

  if (tf.length > 0) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 240, after: 120 },
        children: [
          new TextRun({
            text: `PHẦN II. Câu trắc nghiệm Đúng/Sai (${tf.length} câu – trong mỗi ý a, b, c, d thí sinh chọn Đúng hoặc Sai).`,
            bold: true,
            size: 24,
          }),
        ],
      }),
    );

    tf.forEach((q, idx) => {
      children.push(
        new Paragraph({
          spacing: { before: 120, after: 40 },
          children: [
            new TextRun({ text: `Câu ${idx + 1}. `, bold: true, size: 23 }),
            new TextRun({ text: q.content, size: 23 }),
          ],
        }),
      );
      if (q.sourcePassage) {
        children.push(
          new Paragraph({
            indent: { left: 240 },
            spacing: { after: 40 },
            children: [new TextRun({ text: q.sourcePassage, italics: true, size: 22 })],
          }),
        );
      }
      if (q.sourceCitation) {
        children.push(
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            spacing: { after: 60 },
            children: [new TextRun({ text: `(${q.sourceCitation})`, italics: true, size: 20 })],
          }),
        );
      }
      q.statements?.forEach((st) => {
        children.push(
          new Paragraph({
            indent: { left: 360 },
            spacing: { after: 30 },
            children: [
              new TextRun({
                text: `${st.key}) ${st.text}${includeAnswers ? `  [${st.isTrue ? 'ĐÚNG' : 'SAI'}]` : ''}`,
                bold: includeAnswers,
                size: 22,
              }),
            ],
          }),
        );
      });
    });
  }

  if (essay.length > 0) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 240, after: 120 },
        children: [
          new TextRun({
            text: `PHẦN III. Tự luận (${essay.length} câu).`,
            bold: true,
            size: 24,
          }),
        ],
      }),
    );

    essay.forEach((q, idx) => {
      children.push(
        new Paragraph({
          spacing: { before: 100, after: 60 },
          children: [
            new TextRun({ text: `Câu ${idx + 1} (${q.points} điểm). `, bold: true, size: 23 }),
            new TextRun({ text: q.content, size: 23 }),
          ],
        }),
      );
      if (includeAnswers && q.essayRubric) {
        children.push(
          new Paragraph({
            indent: { left: 360 },
            spacing: { after: 80 },
            children: [new TextRun({ text: `Hướng dẫn chấm: ${q.essayRubric}`, italics: true, size: 21 })],
          }),
        );
      }
    });
  }

  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 240 },
      children: [new TextRun({ text: '---------- HẾT ----------', bold: true, size: 22 })],
    }),
  );

  const doc = new Document({
    sections: [
      {
        properties: {},
        children,
      },
    ],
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
          children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: h, bold: true, size: 19 })] })],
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
              children: [new Paragraph({ children: [new TextRun({ text: val, size: 19 })] })],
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
          children: [new Paragraph({ children: [new TextRun({ text: val, bold: true, size: 19 })] })],
        }),
    ),
  });

  const doc = new Document({
    sections: [
      {
        properties: {
          page: { size: { orientation: PageOrientation.LANDSCAPE } },
        },
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 140 },
            children: [new TextRun({ text: matrix.title.toUpperCase(), bold: true, size: 26 })],
          }),
          new Paragraph({
            spacing: { after: 120 },
            children: [new TextRun({ text: `Quy ước chấm điểm: ${matrix.scoringConventionNote}`, italics: true, size: 20 })],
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

// ==================== VIETNAMESE-SAFE PDF RENDERER (CANVAS -> JSPDF A4) ====================
function renderVietnameseTextPdf(title: string, subtitle: string, lines: string[], fileName: string) {
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidthPx = 1240;
  const pageHeightPx = 1754;
  const marginX = 92;
  const marginY = 96;
  const maxWidth = pageWidthPx - marginX * 2;
  const lineHeight = 36;

  const wrapText = (ctx: CanvasRenderingContext2D, text: string): string[] => {
    const words = text.split(/\s+/);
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
    ctx.font = 'bold 34px "Be Vietnam Pro", Arial, sans-serif';
    ctx.fillText(title, marginX, y);
    y += 44;
    ctx.fillStyle = '#475569';
    ctx.font = '22px "Be Vietnam Pro", Arial, sans-serif';
    ctx.fillText(subtitle, marginX, y);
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
    ctx.font = '18px "Be Vietnam Pro", Arial, sans-serif';
    ctx.fillText(`HISTORY SMART 3D – Trang ${pageIndex + 1}`, marginX, pageHeightPx - 44);
    const imgData = canvas.toDataURL('image/jpeg', 0.92);
    if (pageIndex > 0) pdf.addPage();
    pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297);
    pageIndex++;
  };

  drawHeader();

  for (const rawLine of lines) {
    const isHeading = rawLine.startsWith('##');
    const clean = isHeading ? rawLine.replace(/^##\s*/, '') : rawLine;
    ctx.fillStyle = isHeading ? '#15294B' : '#1E293B';
    ctx.font = isHeading
      ? 'bold 25px "Be Vietnam Pro", Arial, sans-serif'
      : '22px "Be Vietnam Pro", Arial, sans-serif';

    const wrapped = wrapText(ctx, clean);
    for (const wLine of wrapped) {
      if (y > pageHeightPx - 110) {
        flushPage();
        ({ canvas, ctx } = createCanvas());
        y = marginY;
        ctx.fillStyle = isHeading ? '#15294B' : '#1E293B';
        ctx.font = isHeading
          ? 'bold 25px "Be Vietnam Pro", Arial, sans-serif'
          : '22px "Be Vietnam Pro", Arial, sans-serif';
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

  async exportMatrixWord(matrix: ExamMatrix) {
    const blob = await buildMatrixDocxBlob(matrix);
    triggerDownload(blob, `MaTran_LichSu${matrix.grade}.docx`);
  },

  exportExamPdf(exam: ExamDocument, includeAnswers = false) {
    const lines: string[] = [];
    const mcq = exam.questions.filter((q) => q.type !== 'true_false_4' && q.type !== 'essay');
    const tf = exam.questions.filter((q) => q.type === 'true_false_4');
    const essay = exam.questions.filter((q) => q.type === 'essay');

    if (mcq.length > 0) {
      lines.push(`## PHẦN I. Trắc nghiệm nhiều lựa chọn (${mcq.length} câu)`);
      mcq.forEach((q, i) => {
        lines.push(`Câu ${i + 1}. ${q.content}`);
        q.options?.forEach((o) => {
          const mark = includeAnswers && o.key === q.correctOption ? ' [ĐÚNG]' : '';
          lines.push(`   ${o.key}. ${o.text}${mark}`);
        });
      });
    }
    if (tf.length > 0) {
      lines.push(`## PHẦN II. Trắc nghiệm Đúng/Sai (${tf.length} câu)`);
      tf.forEach((q, i) => {
        lines.push(`Câu ${i + 1}. ${q.content}`);
        if (q.sourcePassage) lines.push(`   "${q.sourcePassage}"`);
        q.statements?.forEach((s) => {
          const mark = includeAnswers ? ` [${s.isTrue ? 'Đ' : 'S'}]` : '';
          lines.push(`   ${s.key}) ${s.text}${mark}`);
        });
      });
    }
    if (essay.length > 0) {
      lines.push(`## PHẦN III. Tự luận (${essay.length} câu)`);
      essay.forEach((q, i) => {
        lines.push(`Câu ${i + 1} (${q.points}đ). ${q.content}`);
        if (includeAnswers && q.essayRubric) lines.push(`   Hướng dẫn chấm: ${q.essayRubric}`);
      });
    }

    renderVietnameseTextPdf(
      exam.title,
      `${exam.schoolName} • Lớp ${exam.grade} • Thời gian: ${exam.durationMinutes} phút • Mã đề: ${exam.examCode}`,
      lines,
      `${includeAnswers ? 'DapAn' : 'DeThi'}_LichSu${exam.grade}_Ma${exam.examCode}.pdf`,
    );
  },

  async exportMatrixExcel(matrix: ExamMatrix, exam?: ExamDocument) {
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

    const buffer = await wb.xlsx.writeBuffer();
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
        q.options?.[0]?.text ?? '',
        q.options?.[1]?.text ?? '',
        q.options?.[2]?.text ?? '',
        q.options?.[3]?.text ?? '',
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

    // 2. Tạo bảng đáp án tổng hợp Excel
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Bang dap an tong hop');
    ws.addRow(['Câu / Mã đề', ...variants.map((v) => `Mã ${v.examCode}`)]);
    const maxQ = variants[0]?.answerKey.length ?? 0;
    for (let i = 0; i < maxQ; i++) {
      ws.addRow([`Câu ${i + 1}`, ...variants.map((v) => v.answerKey[i]?.correctAnswer ?? '')]);
    }
    const excelBuf = await wb.xlsx.writeBuffer();
    zip.file('Bang_Dap_An_Tong_Hop.xlsx', excelBuf);

    // 3. Nếu có ma trận, đính kèm ma trận Word
    if (matrix) {
      zip.file('Ma_Tran_De_Thi.docx', await buildMatrixDocxBlob(matrix));
    }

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
