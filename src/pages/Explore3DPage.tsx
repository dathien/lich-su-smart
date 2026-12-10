import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Box, CheckCircle2, ChevronDown, ChevronUp, ClipboardList } from 'lucide-react';
import { SCENES_3D } from '../data/scenes3DData';
import { History3DViewport } from '../components/three/History3DViewport';
import { buildCurriculumAuditReport } from '../engines/universalHistoryEngine';
import { useAppStore } from '../store/useAppStore';

interface Explore3DPageProps {
  defaultSandtable?: boolean;
}

const CATEGORIES = [
  { id: 'all', label: 'Tất cả mô hình' },
  { id: 'van_minh_viet_nam', label: 'Văn minh & Di sản Việt Nam' },
  { id: 'van_minh_the_gioi', label: 'Văn minh Thế giới' },
  { id: 'su_kien_sa_ban', label: 'Sa bàn chiến dịch lịch sử' },
  { id: 'cach_mang_cong_nghiep', label: 'Cách mạng công nghiệp' },
  { id: 'lich_su_hien_dai', label: 'Lịch sử Hiện đại & Hồ Chí Minh' },
] as const;

type AuditFilter = 'all' | '10' | '11' | '12' | 'special';

export function Explore3DPage({ defaultSandtable = false }: Explore3DPageProps) {
  const { activeSceneId, navigate } = useAppStore();
  const [category, setCategory] = useState<string>(defaultSandtable ? 'su_kien_sa_ban' : 'all');
  const [selectedId, setSelectedId] = useState<string>(
    defaultSandtable
      ? SCENES_3D.find((s) => s.category === 'su_kien_sa_ban')?.id ?? SCENES_3D[0].id
      : activeSceneId || SCENES_3D[0].id,
  );
  const [auditOpen, setAuditOpen] = useState(false);
  const [auditFilter, setAuditFilter] = useState<AuditFilter>('all');

  const auditReport = useMemo(() => buildCurriculumAuditReport(), []);

  const filteredAuditEntries = useMemo(() => {
    if (auditFilter === 'all') return auditReport.entries;
    if (auditFilter === 'special') return auditReport.entries.filter((e) => e.isTopicSpecial);
    const gradeNum = Number(auditFilter);
    return auditReport.entries.filter((e) => !e.isTopicSpecial && e.grade === gradeNum);
  }, [auditReport.entries, auditFilter]);

  useEffect(() => {
    if (defaultSandtable) {
      setCategory('su_kien_sa_ban');
      const firstSand = SCENES_3D.find((s) => s.category === 'su_kien_sa_ban');
      if (firstSand) setSelectedId(firstSand.id);
    } else if (activeSceneId) {
      setSelectedId(activeSceneId);
    }
  }, [defaultSandtable, activeSceneId]);

  const filtered = useMemo(() => {
    if (category === 'all') return SCENES_3D;
    return SCENES_3D.filter((s) => s.category === category);
  }, [category]);

  const activeScene = filtered.find((s) => s.id === selectedId) ?? filtered[0] ?? SCENES_3D[0];

  return (
    <div className="space-y-6">
      <div className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#A67C37]">
              {defaultSandtable
                ? 'Sa bàn địa lí lịch sử'
                : 'Phòng khám phá di sản, kiến trúc & hiện vật'}
            </p>
            <h1 className="font-serif text-[22px] sm:text-[26px] font-bold text-[#15294B] mt-1">
              {activeScene.title}
            </h1>
            <p className="text-[15px] text-slate-600 mt-1">
              {activeScene.subtitle} · {activeScene.objective}
            </p>
          </div>
          {activeScene.lessonIds[0] && (
            <button
              type="button"
              onClick={() => navigate('lesson', { lessonId: activeScene.lessonIds[0] })}
              className="min-h-[44px] px-4 py-2.5 rounded-xl border border-stone-300 bg-[#FAF8F4] hover:border-[#A67C37] text-[#15294B] text-[15px] font-semibold flex items-center gap-2 shrink-0 self-start lg:self-center whitespace-nowrap"
            >
              <BookOpen className="w-4 h-4 text-[#A67C37]" />
              Mở bài học SGK liên quan
            </button>
          )}
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap gap-2 pt-2 border-t border-stone-100">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-[15px] font-semibold transition-colors whitespace-nowrap ${
                category === c.id
                  ? 'bg-[#15294B] text-white'
                  : 'bg-[#FAF8F4] text-slate-700 hover:bg-stone-200/70'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main 3D Viewport */}
      <History3DViewport sceneConfig={activeScene} />

      {/* Scene Picker Grid */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-[#15294B] flex items-center gap-2">
          <Box className="w-5 h-5 text-[#A67C37]" />
          Danh sách mô hình trong chủ đề ({filtered.length})
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((scene) => (
            <button
              key={scene.id}
              type="button"
              onClick={() => setSelectedId(scene.id)}
              className={`text-left p-4 rounded-xl border transition-all ${
                scene.id === activeScene.id
                  ? 'bg-[#15294B] text-white border-[#15294B] shadow-md'
                  : 'bg-white text-slate-800 border-stone-200 hover:border-[#A67C37]'
              }`}
            >
              <p className={`text-xs font-semibold ${scene.id === activeScene.id ? 'text-[#E5C57B]' : 'text-[#A67C37]'}`}>
                Lớp {scene.grade} · {scene.hotspots.length} điểm tương tác · {scene.stages.length} giai đoạn
                {scene.layers?.length ? ` · ${scene.layers.length} lớp màu` : ''}
              </p>
              <h3 className="text-base font-bold mt-1">{scene.title}</h3>
              <p className={`text-xs mt-1 line-clamp-2 ${scene.id === activeScene.id ? 'text-slate-200' : 'text-slate-500'}`}>
                {scene.subtitle}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* Live Full-Curriculum Coverage Audit Panel */}
      <section className="bg-white border border-stone-200 rounded-2xl overflow-hidden">
        <button
          type="button"
          onClick={() => setAuditOpen((v) => !v)}
          className="w-full p-5 flex flex-wrap items-center justify-between gap-3 text-left hover:bg-[#FAF8F4] transition-colors"
        >
          <div className="flex items-center gap-3">
            <ClipboardList className="w-5 h-5 text-[#A67C37] shrink-0" />
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[#15294B]">
                Báo cáo kiểm kê & Độ phủ mô phỏng 2D/3D toàn chương trình THPT 10–11–12
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                {auditReport.totalLessons} bài học & chuyên đề ({auditReport.grade10CoreCount} bài Lớp 10, {auditReport.grade11CoreCount} bài Lớp 11, {auditReport.grade12CoreCount} bài Lớp 12, {auditReport.specialTopicsCount} chuyên đề) · {auditReport.totalUniqueScenes} không gian 2D/3D ({auditReport.totalSandtables} sa bàn) · {auditReport.totalStagesAcrossScenes} giai đoạn · {auditReport.totalHotspotsAcrossScenes} điểm tương tác · {auditReport.totalColorLayersAcrossScenes} lớp hướng tiến công
              </p>
            </div>
          </div>
          <span className="text-sm font-semibold text-[#15294B] flex items-center gap-1 shrink-0">
            {auditOpen ? 'Thu gọn bảng kiểm kê' : 'Xem chi tiết từng bài'}
            {auditOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </span>
        </button>

        {auditOpen && (
          <div className="p-5 pt-0 border-t border-stone-100 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pt-4">
              <div className="flex flex-wrap gap-1.5">
                {([
                  { id: 'all', label: `Tất cả (${auditReport.totalLessons})` },
                  { id: '10', label: `Lớp 10 (${auditReport.grade10CoreCount})` },
                  { id: '11', label: `Lớp 11 (${auditReport.grade11CoreCount})` },
                  { id: '12', label: `Lớp 12 (${auditReport.grade12CoreCount})` },
                  { id: 'special', label: `Chuyên đề (${auditReport.specialTopicsCount})` },
                ] as const).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setAuditFilter(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                      auditFilter === tab.id
                        ? 'bg-[#15294B] text-white border-[#15294B]'
                        : 'bg-[#FAF8F4] text-slate-700 border-stone-200 hover:border-[#A67C37]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <span className="text-xs text-slate-500">
                Đồng bộ 2D & 3D: {auditReport.lessonsWithSynced2DAnd3D}/{auditReport.totalLessons} bài
              </span>
            </div>

            <div className="overflow-x-auto rounded-xl border border-stone-200">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-[#FAF8F4] text-[#15294B] font-bold border-b border-stone-200">
                  <tr>
                    <th className="px-3 py-2.5">Khối</th>
                    <th className="px-3 py-2.5">Bài học / Chuyên đề</th>
                    <th className="px-3 py-2.5">Mô hình 2D/3D liên kết</th>
                    <th className="px-3 py-2.5 text-center">Giai đoạn</th>
                    <th className="px-3 py-2.5 text-center">Điểm / Lớp</th>
                    <th className="px-3 py-2.5 text-center">Câu hỏi</th>
                    <th className="px-3 py-2.5">Kiểm chứng</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {filteredAuditEntries.map((entry) => (
                    <tr
                      key={entry.lessonId}
                      onClick={() => navigate('lesson', { lessonId: entry.lessonId })}
                      className="hover:bg-[#FAF8F4] cursor-pointer transition-colors"
                    >
                      <td className="px-3 py-2.5 font-semibold text-[#A67C37] whitespace-nowrap">
                        {entry.isTopicSpecial ? `CĐ ${entry.grade}` : `Lớp ${entry.grade}`}
                      </td>
                      <td className="px-3 py-2.5 font-semibold text-[#15294B]">
                        {entry.title}
                        <span className="block text-[11px] font-normal text-slate-500">
                          {entry.themeTitle}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-slate-700">
                        <span className="font-medium">{entry.sceneTitle}</span>
                        <span className="block text-[11px] text-slate-500">{entry.simulationType}</span>
                      </td>
                      <td className="px-3 py-2.5 text-center tabular-nums font-semibold text-slate-700">
                        {entry.stageCount}
                      </td>
                      <td className="px-3 py-2.5 text-center tabular-nums text-slate-700">
                        {entry.hotspotCount} điểm{entry.layerCount > 0 ? ` / ${entry.layerCount} lớp` : ''}
                      </td>
                      <td className="px-3 py-2.5 text-center tabular-nums text-slate-700">
                        {entry.questionCount}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-medium text-xs">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          {entry.sourceVerification}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

