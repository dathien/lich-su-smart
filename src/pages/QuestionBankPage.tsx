import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Download, Plus, Search, Trash2, Upload } from 'lucide-react';
import { ExamGenerator, QuestionBankEngine } from '../engines/assessmentEngines';
import { ExportEngine } from '../engines/exportEngine';
import type { CognitiveLevel, GradeLevel, HistoryCompetency, QuestionItem, QuestionType } from '../types/history';

const LEVEL_LABELS: Record<CognitiveLevel, string> = {
  nhan_biet: 'Nhận biết',
  thong_hieu: 'Thông hiểu',
  van_dung: 'Vận dụng',
};

const TYPE_LABELS: Record<QuestionType, string> = {
  mcq: 'Trắc nghiệm 4 lựa chọn',
  true_false_4: 'Đúng/Sai 4 ý',
  essay: 'Tự luận',
  source_analysis: 'Phân tích tư liệu',
  map_reading: 'Khai thác bản đồ',
  data_analysis: 'Phân tích số liệu',
};

export function QuestionBankPage() {
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [gradeFilter, setGradeFilter] = useState<GradeLevel | 'all'>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [levelFilter, setLevelFilter] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [form, setForm] = useState({
    grade: 12 as GradeLevel,
    type: 'mcq' as QuestionType,
    level: 'nhan_biet' as CognitiveLevel,
    competency: 'tim_hieu_lich_su' as HistoryCompetency,
    themeTitle: 'Chủ đề 3: Cách mạng tháng Tám và Kháng chiến',
    content: '',
    optA: '',
    optB: '',
    optC: '',
    optD: '',
    correctOption: 'A' as 'A' | 'B' | 'C' | 'D',
    essayRubric: '',
    explanation: '',
  });

  const reload = async () => {
    const all = await QuestionBankEngine.getAllQuestions();
    setQuestions(all);
  };

  useEffect(() => {
    reload();
  }, []);

  const filtered = useMemo(() => {
    return questions.filter((q) => {
      if (gradeFilter !== 'all' && q.grade !== gradeFilter) return false;
      if (typeFilter !== 'all' && q.type !== typeFilter) return false;
      if (levelFilter !== 'all' && q.level !== levelFilter) return false;
      if (!query.trim()) return true;
      const s = query.toLowerCase();
      return (
        q.content.toLowerCase().includes(s) ||
        q.code.toLowerCase().includes(s) ||
        q.themeTitle.toLowerCase().includes(s)
      );
    });
  }, [questions, gradeFilter, typeFilter, levelFilter, query]);

  const duplicates = useMemo(() => QuestionBankEngine.findPossibleDuplicates(questions), [questions]);

  const handleSaveNew = async () => {
    if (!form.content.trim()) return;
    const item: QuestionItem = {
      id: `custom-q-${Date.now()}`,
      code: `GV${form.grade}-${form.level === 'nhan_biet' ? 'NB' : form.level === 'thong_hieu' ? 'TH' : 'VD'}-${String(questions.length + 1).padStart(3, '0')}`,
      grade: form.grade,
      themeTitle: form.themeTitle,
      lessonId: `ls${form.grade}-b1`,
      knowledgeUnit: 'Câu hỏi giáo viên biên soạn',
      learningOutcome: 'Theo yêu cầu cần đạt Chương trình GDPT 2018.',
      competency: form.competency,
      level: form.level,
      type: form.type,
      content: form.content.trim(),
      options:
        form.type === 'mcq'
          ? [
              { key: 'A', text: form.optA || 'Phương án A' },
              { key: 'B', text: form.optB || 'Phương án B' },
              { key: 'C', text: form.optC || 'Phương án C' },
              { key: 'D', text: form.optD || 'Phương án D' },
            ]
          : undefined,
      correctOption: form.type === 'mcq' ? form.correctOption : undefined,
      statements:
        form.type === 'true_false_4'
          ? [
              { key: 'a', text: form.optA || 'Nhận định a', isTrue: true, level: 'nhan_biet' },
              { key: 'b', text: form.optB || 'Nhận định b', isTrue: true, level: 'thong_hieu' },
              { key: 'c', text: form.optC || 'Nhận định c', isTrue: false, level: 'thong_hieu' },
              { key: 'd', text: form.optD || 'Nhận định d', isTrue: true, level: 'van_dung' },
            ]
          : undefined,
      essayRubric: form.type === 'essay' ? form.essayRubric : undefined,
      explanation: form.explanation.trim() || 'Câu hỏi biên soạn bởi giáo viên.',
      points: form.type === 'essay' ? 3.0 : form.type === 'true_false_4' ? 1.0 : 0.25,
      source: 'Giáo viên biên soạn',
      verificationStatus: 'verified',
    };
    await QuestionBankEngine.saveQuestion(item);
    await reload();
    setShowAdd(false);
    setStatusMsg(`Đã thêm câu hỏi ${item.code} vào Ngân hàng câu hỏi trên thiết bị.`);
  };

  const handleImportExcel = async (file: File) => {
    const res = await ExamGenerator.importFromExcel(file, gradeFilter === 'all' ? 12 : gradeFilter);
    for (const q of res.questions) {
      await QuestionBankEngine.saveQuestion(q);
    }
    await reload();
    setStatusMsg(
      res.questions.length > 0
        ? `Đã nhập ${res.questions.length} câu hỏi từ Excel (trạng thái chờ rà soát).`
        : res.warnings[0] ?? 'Không có câu hỏi nào được nhập.',
    );
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-stone-200 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#A67C37]">
            Kho học liệu khảo thí chuẩn GDPT 2018
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#15294B] mt-1">
            Ngân hàng câu hỏi Lịch sử THPT ({questions.length} câu)
          </h1>
          <p className="text-[15px] text-slate-600 mt-1">
            Quản lý câu hỏi theo lớp, chủ đề, 3 mức độ nhận thức, 3 năng lực lịch sử. Hỗ trợ nhập/xuất Excel (.xlsx) và phát hiện trùng lặp.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="px-4 py-2.5 rounded-xl bg-[#15294B] text-white text-sm font-semibold hover:bg-[#1f3b6b] flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Thêm câu hỏi
          </button>
          <label className="px-4 py-2.5 rounded-xl border border-stone-200 bg-[#FAF8F4] text-[#15294B] text-sm font-semibold hover:border-[#A67C37] flex items-center gap-1.5 cursor-pointer">
            <Upload className="w-4 h-4 text-[#A67C37]" />
            Nhập Excel (.xlsx)
            <input
              type="file"
              accept=".xlsx"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleImportExcel(f);
              }}
            />
          </label>
          <button
            type="button"
            onClick={() => ExportEngine.exportQuestionBankExcel(filtered)}
            className="px-4 py-2.5 rounded-xl border border-stone-200 bg-white text-[#15294B] text-sm font-semibold hover:bg-stone-50 flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            Xuất Excel
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm font-medium text-emerald-900">
          {statusMsg}
        </div>
      )}

      {duplicates.length > 0 && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          Phát hiện {duplicates.length} cặp câu hỏi có nội dung gần trùng lặp ({duplicates[0][0].code} & {duplicates[0][1].code}). Giáo viên nên rà soát trước khi sinh đề.
        </div>
      )}

      {/* Add Form */}
      {showAdd && (
        <div className="bg-white border border-[#C49A4C] rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-bold text-[#15294B]">Soạn câu hỏi mới vào Ngân hàng</h2>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <select
              value={form.grade}
              onChange={(e) => setForm({ ...form, grade: Number(e.target.value) as GradeLevel })}
              className="px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white"
            >
              <option value={10}>Lớp 10</option>
              <option value={11}>Lớp 11</option>
              <option value={12}>Lớp 12</option>
            </select>
            <select
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value as QuestionType })}
              className="px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white"
            >
              <option value="mcq">Trắc nghiệm 4 lựa chọn</option>
              <option value="true_false_4">Trắc nghiệm Đúng/Sai 4 ý</option>
              <option value="essay">Tự luận</option>
            </select>
            <select
              value={form.level}
              onChange={(e) => setForm({ ...form, level: e.target.value as CognitiveLevel })}
              className="px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white"
            >
              <option value="nhan_biet">Nhận biết</option>
              <option value="thong_hieu">Thông hiểu</option>
              <option value="van_dung">Vận dụng</option>
            </select>
            <input
              type="text"
              value={form.themeTitle}
              onChange={(e) => setForm({ ...form, themeTitle: e.target.value })}
              placeholder="Chủ đề..."
              className="px-3 py-2 rounded-lg border border-stone-300 text-sm"
            />
          </div>

          <textarea
            rows={3}
            value={form.content}
            onChange={(e) => setForm({ ...form, content: e.target.value })}
            placeholder="Nội dung câu hỏi hoặc câu dẫn tư liệu *"
            className="w-full p-3 rounded-lg border border-stone-300 text-sm"
          />

          {(form.type === 'mcq' || form.type === 'true_false_4') && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <input
                type="text"
                value={form.optA}
                onChange={(e) => setForm({ ...form, optA: e.target.value })}
                placeholder={form.type === 'mcq' ? 'Phương án A' : 'Ý a (mặc định Đúng)'}
                className="px-3 py-2 rounded-lg border border-stone-300 text-sm"
              />
              <input
                type="text"
                value={form.optB}
                onChange={(e) => setForm({ ...form, optB: e.target.value })}
                placeholder={form.type === 'mcq' ? 'Phương án B' : 'Ý b (mặc định Đúng)'}
                className="px-3 py-2 rounded-lg border border-stone-300 text-sm"
              />
              <input
                type="text"
                value={form.optC}
                onChange={(e) => setForm({ ...form, optC: e.target.value })}
                placeholder={form.type === 'mcq' ? 'Phương án C' : 'Ý c (mặc định Sai)'}
                className="px-3 py-2 rounded-lg border border-stone-300 text-sm"
              />
              <input
                type="text"
                value={form.optD}
                onChange={(e) => setForm({ ...form, optD: e.target.value })}
                placeholder={form.type === 'mcq' ? 'Phương án D' : 'Ý d (mặc định Đúng)'}
                className="px-3 py-2 rounded-lg border border-stone-300 text-sm"
              />
            </div>
          )}

          {form.type === 'mcq' && (
            <div className="flex items-center gap-3 text-sm">
              <span className="font-semibold text-[#15294B]">Đáp án đúng:</span>
              {(['A', 'B', 'C', 'D'] as const).map((k) => (
                <label key={k} className="flex items-center gap-1 cursor-pointer">
                  <input
                    type="radio"
                    name="correctOpt"
                    checked={form.correctOption === k}
                    onChange={() => setForm({ ...form, correctOption: k })}
                  />
                  {k}
                </label>
              ))}
            </div>
          )}

          {form.type === 'essay' && (
            <textarea
              rows={3}
              value={form.essayRubric}
              onChange={(e) => setForm({ ...form, essayRubric: e.target.value })}
              placeholder="Hướng dẫn chấm / Biểu điểm chi tiết (Rubric)..."
              className="w-full p-3 rounded-lg border border-stone-300 text-sm"
            />
          )}

          <input
            type="text"
            value={form.explanation}
            onChange={(e) => setForm({ ...form, explanation: e.target.value })}
            placeholder="Giải thích lịch sử (hiển thị khi học sinh xem đáp án)"
            className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm"
          />

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowAdd(false)} className="px-4 py-2 rounded-lg border border-stone-200 text-sm">
              Hủy
            </button>
            <button type="button" onClick={handleSaveNew} className="px-5 py-2 rounded-lg bg-[#15294B] text-white text-sm font-semibold">
              Lưu câu hỏi
            </button>
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-white border border-stone-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={String(gradeFilter)}
            onChange={(e) => setGradeFilter(e.target.value === 'all' ? 'all' : (Number(e.target.value) as GradeLevel))}
            className="px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white"
          >
            <option value="all">Tất cả khối lớp</option>
            <option value="10">Lớp 10</option>
            <option value="11">Lớp 11</option>
            <option value="12">Lớp 12</option>
          </select>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white"
          >
            <option value="all">Tất cả dạng câu</option>
            <option value="mcq">Trắc nghiệm 4 lựa chọn</option>
            <option value="true_false_4">Đúng/Sai 4 ý</option>
            <option value="essay">Tự luận</option>
          </select>
          <select
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white"
          >
            <option value="all">Tất cả mức độ</option>
            <option value="nhan_biet">Nhận biết</option>
            <option value="thong_hieu">Thông hiểu</option>
            <option value="van_dung">Vận dụng</option>
          </select>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm nội dung, mã câu..."
            className="pl-9 pr-3 py-2 rounded-lg border border-stone-300 text-sm bg-white w-64"
          />
        </div>
      </div>

      {/* Question List */}
      <div className="space-y-3">
        {filtered.map((q) => (
          <div key={q.id} className="bg-white border border-stone-200 rounded-2xl p-5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-500">
              <span>
                <strong className="text-[#15294B]">{q.code}</strong> · Lớp {q.grade} · {TYPE_LABELS[q.type]} ·{' '}
                <span className="text-[#A67C37]">{LEVEL_LABELS[q.level]}</span> · {q.points} điểm
              </span>
              {q.id.startsWith('custom-') || q.id.startsWith('xls-') || q.id.startsWith('imp-') ? (
                <button
                  type="button"
                  onClick={async () => {
                    await QuestionBankEngine.deleteCustomQuestion(q.id);
                    reload();
                  }}
                  className="text-rose-700 hover:underline flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Xóa
                </button>
              ) : (
                <span>Chuẩn SGK</span>
              )}
            </div>

            {q.sourcePassage && (
              <blockquote className="p-3 rounded-xl bg-[#FAF8F4] border border-stone-200 italic text-sm text-slate-700">
                {q.sourcePassage}
              </blockquote>
            )}

            <p className="text-[15px] font-bold text-[#15294B]">{q.content}</p>

            {q.options && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5 text-sm text-slate-700">
                {q.options.map((o) => (
                  <div
                    key={o.key}
                    className={`px-3 py-1.5 rounded-lg ${
                      o.key === q.correctOption ? 'bg-emerald-50 text-emerald-900 font-semibold' : 'bg-[#FAF8F4]'
                    }`}
                  >
                    <strong>{o.key}.</strong> {o.text}
                  </div>
                ))}
              </div>
            )}

            {q.statements && (
              <div className="space-y-1 text-sm text-slate-700">
                {q.statements.map((st) => (
                  <div key={st.key} className="px-3 py-1.5 rounded-lg bg-[#FAF8F4] flex items-center justify-between gap-2">
                    <span>
                      <strong>{st.key})</strong> {st.text}
                    </span>
                    <span className={`text-xs font-bold shrink-0 ${st.isTrue ? 'text-emerald-700' : 'text-rose-700'}`}>
                      {st.isTrue ? 'ĐÚNG' : 'SAI'}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {q.essayRubric && (
              <div className="p-3 rounded-lg bg-stone-50 border border-stone-200 text-sm text-slate-700 whitespace-pre-line">
                <strong>Hướng dẫn chấm:</strong> {q.essayRubric}
              </div>
            )}

            <p className="text-xs text-slate-500">
              {q.themeTitle} · Giải thích: {q.explanation}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
