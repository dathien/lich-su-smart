import { useEffect, useMemo, useState } from 'react';
import { Check, Download, Layers, Network, Plus, RotateCw, X } from 'lucide-react';
import { ALL_LESSONS } from '../curriculum/CurriculumRegistry';
import { db, type FlashcardSRSRecord } from '../storage/db';
import type { GradeLevel, MindMapNode } from '../types/history';

function EditableBranch({
  node,
  depth = 0,
  onAddChild,
}: {
  node: MindMapNode;
  depth?: number;
  onAddChild: (parentId: string, label: string) => void;
}) {
  const [open, setOpen] = useState(true);
  const [adding, setAdding] = useState(false);
  const [text, setText] = useState('');

  return (
    <div className={depth > 0 ? 'ml-6 pl-4 border-l-2 border-stone-300 mt-3' : ''}>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className={`text-left px-4 py-2.5 rounded-xl border transition-colors ${
            depth === 0
              ? 'bg-[#15294B] text-white border-[#15294B] font-bold text-base'
              : depth === 1
                ? 'bg-[#FAF8F4] text-[#15294B] border-[#C49A4C] font-semibold text-[15px]'
                : 'bg-white text-slate-800 border-stone-200 text-sm'
          }`}
        >
          {node.label}
          {node.note && <span className="block text-xs opacity-80 mt-0.5">{node.note}</span>}
        </button>

        {depth < 2 && (
          <button
            type="button"
            onClick={() => setAdding((v) => !v)}
            className="p-1.5 rounded-lg border border-stone-200 bg-white text-slate-600 hover:text-[#15294B]"
            title="Thêm nhánh con"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {adding && (
        <div className="flex items-center gap-2 mt-2 ml-4">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Nhập ý nhánh mới..."
            className="px-3 py-1.5 rounded-lg border border-stone-300 text-sm bg-white"
          />
          <button
            type="button"
            onClick={() => {
              if (!text.trim()) return;
              onAddChild(node.id, text.trim());
              setText('');
              setAdding(false);
              setOpen(true);
            }}
            className="px-3 py-1.5 rounded-lg bg-[#15294B] text-white text-xs font-semibold"
          >
            Thêm
          </button>
        </div>
      )}

      {open && node.children && node.children.length > 0 && (
        <div>
          {node.children.map((c) => (
            <EditableBranch key={c.id} node={c} depth={depth + 1} onAddChild={onAddChild} />
          ))}
        </div>
      )}
    </div>
  );
}

export function MindMapFlashcardPage({ defaultTab = 'mindmap' }: { defaultTab?: 'mindmap' | 'flashcards' }) {
  const [tab, setTab] = useState<'mindmap' | 'flashcards'>(defaultTab);
  const [grade, setGrade] = useState<GradeLevel>(12);

  const gradeLessons = useMemo(() => ALL_LESSONS.filter((l) => l.grade === grade), [grade]);
  const [lessonId, setLessonId] = useState(gradeLessons[0]?.id ?? ALL_LESSONS[0].id);

  const activeLesson = gradeLessons.find((l) => l.id === lessonId) ?? gradeLessons[0];
  const [customMindMap, setCustomMindMap] = useState<MindMapNode>(activeLesson.mindMap);

  useEffect(() => {
    setCustomMindMap(activeLesson.mindMap);
  }, [activeLesson.id]);

  const addChildRecursive = (node: MindMapNode, parentId: string, label: string): MindMapNode => {
    if (node.id === parentId) {
      return {
        ...node,
        children: [...(node.children ?? []), { id: `custom-${Date.now()}`, label }],
      };
    }
    if (!node.children) return node;
    return {
      ...node,
      children: node.children.map((c) => addChildRecursive(c, parentId, label)),
    };
  };

  const handleExportMindMapJSON = () => {
    const blob = new Blob([JSON.stringify(customMindMap, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SoDoTuDuy_${activeLesson.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // ==================== FLASHCARDS WITH LEITNER SRS (DEXIE) ====================
  const allCards = useMemo(() => gradeLessons.flatMap((l) => l.flashcards), [gradeLessons]);
  const [srsMap, setSrsMap] = useState<Record<string, FlashcardSRSRecord>>({});
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    db.flashcardSRS
      .toArray()
      .then((list) => {
        const m: Record<string, FlashcardSRSRecord> = {};
        list.forEach((r) => (m[r.cardId] = r));
        setSrsMap(m);
      })
      .catch(() => {});
  }, []);

  const currentCard = allCards[cardIdx % Math.max(1, allCards.length)];
  const currentSrs = currentCard ? srsMap[currentCard.id] : undefined;

  const rateCard = async (known: boolean) => {
    if (!currentCard) return;
    const prev = srsMap[currentCard.id];
    const nextBox = known ? Math.min(5, (prev?.box ?? 1) + 1) : 1;
    const days = [0, 1, 3, 7, 14, 30][nextBox];
    const nextDate = new Date(Date.now() + days * 86400000).toISOString();
    const rec: FlashcardSRSRecord = {
      cardId: currentCard.id,
      box: nextBox,
      nextReviewAt: nextDate,
      lastReviewedAt: new Date().toISOString(),
      correctCount: (prev?.correctCount ?? 0) + (known ? 1 : 0),
      wrongCount: (prev?.wrongCount ?? 0) + (known ? 0 : 1),
    };
    await db.flashcardSRS.put(rec);
    setSrsMap((m) => ({ ...m, [currentCard.id]: rec }));
    setFlipped(false);
    setCardIdx((i) => (i + 1) % allCards.length);
  };

  const masteredCount = allCards.filter((c) => (srsMap[c.id]?.box ?? 0) >= 3).length;

  return (
    <div className="space-y-6">
      <div className="bg-white border border-stone-200 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#A67C37]">
            Hệ thống hóa kiến thức & Ghi nhớ lặp lại cách quãng (SRS)
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#15294B] mt-1">
            Sơ đồ tư duy & Flashcard Lịch sử
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab('mindmap')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold border flex items-center gap-1.5 ${
              tab === 'mindmap' ? 'bg-[#15294B] text-white border-[#15294B]' : 'bg-[#FAF8F4] text-[#15294B] border-stone-200'
            }`}
          >
            <Network className="w-4 h-4" />
            Sơ đồ tư duy
          </button>
          <button
            type="button"
            onClick={() => setTab('flashcards')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold border flex items-center gap-1.5 ${
              tab === 'flashcards' ? 'bg-[#15294B] text-white border-[#15294B]' : 'bg-[#FAF8F4] text-[#15294B] border-stone-200'
            }`}
          >
            <Layers className="w-4 h-4" />
            Flashcard SRS ({allCards.length} thẻ)
          </button>
        </div>
      </div>

      {/* Grade Picker */}
      <div className="flex flex-wrap items-center gap-2">
        {([10, 11, 12] as const).map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => {
              setGrade(g);
              setCardIdx(0);
              setFlipped(false);
            }}
            className={`px-4 py-2 rounded-xl text-sm font-semibold border ${
              grade === g ? 'bg-[#A67C37] text-white border-[#A67C37]' : 'bg-white text-slate-700 border-stone-200'
            }`}
          >
            Khối lớp {g}
          </button>
        ))}
      </div>

      {tab === 'mindmap' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <aside className="lg:col-span-4 bg-white border border-stone-200 rounded-2xl divide-y divide-stone-100 max-h-[600px] overflow-y-auto">
            {gradeLessons.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => setLessonId(l.id)}
                className={`w-full text-left p-4 transition-colors ${
                  l.id === activeLesson.id ? 'bg-[#15294B]/8 font-bold text-[#15294B]' : 'hover:bg-[#FAF8F4] text-slate-700'
                }`}
              >
                <p className="text-xs text-[#A67C37] font-semibold">
                  {l.isTopicSpecial ? `Chuyên đề ${l.lessonNumber}` : `Bài ${l.lessonNumber}`}
                </p>
                <p className="text-sm mt-0.5">{l.title}</p>
              </button>
            ))}
          </aside>

          <div className="lg:col-span-8 bg-white border border-stone-200 rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
              <div>
                <h2 className="text-lg font-bold text-[#15294B]">{activeLesson.title}</h2>
                <p className="text-xs text-slate-500">Nhấn vào từng nhánh để đóng/mở hoặc nhấn dấu + để thêm ý ghi nhớ riêng.</p>
              </div>
              <button
                type="button"
                onClick={handleExportMindMapJSON}
                className="px-3.5 py-2 rounded-xl border border-stone-200 bg-[#FAF8F4] text-sm font-semibold text-[#15294B] hover:border-[#A67C37] flex items-center gap-1.5"
              >
                <Download className="w-4 h-4" />
                Xuất sơ đồ (.json)
              </button>
            </div>
            <EditableBranch
              node={customMindMap}
              onAddChild={(parentId, label) =>
                setCustomMindMap((prev) => addChildRecursive(prev, parentId, label))
              }
            />
          </div>
        </div>
      ) : (
        <div className="max-w-2xl mx-auto space-y-5">
          <div className="bg-white border border-stone-200 rounded-2xl p-4 flex items-center justify-between text-sm">
            <span className="font-semibold text-[#15294B] tabular-nums">
              Thẻ {(cardIdx % Math.max(1, allCards.length)) + 1} / {allCards.length}
            </span>
            <span className="text-slate-600 tabular-nums">
              Đã thành thạo (Hộp 3–5): <strong>{masteredCount}</strong> thẻ · Hộp hiện tại:{' '}
              <strong className="text-[#A67C37]">Hộp {currentSrs?.box ?? 1}/5</strong>
            </span>
          </div>

          {currentCard && (
            <div
              onClick={() => setFlipped((f) => !f)}
              className={`cursor-pointer rounded-2xl border p-8 min-h-[260px] flex flex-col justify-between transition-all shadow-sm ${
                flipped
                  ? 'bg-[#15294B] text-white border-[#15294B]'
                  : 'bg-white text-[#15294B] border-stone-200 hover:border-[#A67C37]'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider opacity-75">
                <span>{flipped ? 'Mặt sau · Đáp án & Giải thích' : 'Mặt trước · Câu hỏi / Khái niệm'}</span>
                <span className="flex items-center gap-1">
                  <RotateCw className="w-3.5 h-3.5" /> Nhấn để lật
                </span>
              </div>
              <p className="font-serif text-xl sm:text-2xl font-bold leading-snug my-6">
                {flipped ? currentCard.back : currentCard.front}
              </p>
              <p className="text-xs opacity-75">Nguồn: {currentCard.sourceRef}</p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => rateCard(false)}
              className="py-3 px-4 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-900 font-semibold text-sm flex items-center justify-center gap-2"
            >
              <X className="w-4 h-4" />
              Chưa nhớ rõ (Về Hộp 1)
            </button>
            <button
              type="button"
              onClick={() => rateCard(true)}
              className="py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm flex items-center justify-center gap-2"
            >
              <Check className="w-4 h-4" />
              Đã nhớ vững (Lên Hộp tiếp)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
