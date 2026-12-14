import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { feature } from 'topojson-client';
import { geoMercator, geoNaturalEarth1, geoPath } from 'd3-geo';
import worldAtlas from 'world-atlas/countries-110m.json';
import {
  BookOpen,
  Box,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Compass,
  Download,
  Edit3,
  Eye,
  EyeOff,
  FileArchive,
  Layers,
  Maximize2,
  Minimize2,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Play,
  PlusCircle,
  RotateCcw,
  Search,
  Sparkles,
  Subtitles,
  Trash2,
  Trophy,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { TIMELINE_EVENTS } from '../data/timelineData';
import {
  DEFAULT_ACTIVE_LAYERS,
  HISTORICAL_MAP_STORIES,
  MAP_CATEGORY_OPTIONS,
  MAP_LAYER_META,
} from '../data/historicalMapsData';
import { getMapStoryMedia } from '../data/historicalMapMediaMap';
import { Globe3DCanvas } from '../components/atlas/Globe3DCanvas';
import { HistoricalMap2DCanvas } from '../components/atlas/HistoricalMap2DCanvas';
import { HistoricalMap3DCanvas } from '../components/atlas/HistoricalMap3DCanvas';
import { MapChallengeRunner } from '../components/atlas/MapChallengeRunner';
import { TeacherMapCreatorModal } from '../components/atlas/TeacherMapCreatorModal';
import { SimulationModeSwitcher } from '../components/common/SimulationModeSwitcher';
import { PageHeaderSection, StageTitleBlock } from '../components/common/AppLayoutPrimitives';
import { AudioManager } from '../services/audioManager';
import {
  exportInteractiveHtmlFile,
  exportInteractiveHtmlZipBundle,
  exportScormZipPackage,
} from '../engines/scormAndHtmlExportEngine';
import { db, StorageManager } from '../storage/db';
import { useAppStore } from '../store/useAppStore';
import type {
  HistoricalMapLandmark,
  HistoricalMapStory,
  MapLayerKey,
  MapLearningProgressRecord,
  TimelineEvent,
} from '../types/history';
import {
  normalizeVietnameseText,
  preventVietnameseOrphan,
  splitStageHeading,
} from '../utils/vietnameseText';

type RegionKey = 'vietnam' | 'sea' | 'asia' | 'europe' | 'world';

const REGIONS: Record<
  RegionKey,
  { label: string; center: [number, number]; scale: number; scaleKm: string }
> = {
  vietnam: { label: 'Việt Nam & Biển Đông', center: [108.5, 16.2], scale: 1650, scaleKm: '200 km' },
  sea: { label: 'Đông Nam Á', center: [112, 8.5], scale: 680, scaleKm: '500 km' },
  asia: { label: 'Châu Á', center: [95, 28], scale: 340, scaleKm: '1.000 km' },
  europe: { label: 'Châu Âu', center: [14, 49], scale: 560, scaleKm: '500 km' },
  world: { label: 'Toàn thế giới', center: [15, 18], scale: 165, scaleKm: '2.500 km' },
};

const REGION_BOUNDS: Record<RegionKey, { minLng: number; maxLng: number; minLat: number; maxLat: number }> = {
  vietnam: { minLng: 100.5, maxLng: 117.5, minLat: 7.5, maxLat: 24.5 },
  sea: { minLng: 92, maxLng: 136, minLat: -11, maxLat: 26 },
  asia: { minLng: 42, maxLng: 150, minLat: -10, maxLat: 56 },
  europe: { minLng: -12, maxLng: 42, minLat: 34, maxLat: 66 },
  world: { minLng: -180, maxLng: 180, minLat: -85, maxLat: 85 },
};

function isPointInRegion(coords: [number, number], region: RegionKey): boolean {
  const b = REGION_BOUNDS[region];
  return coords[0] >= b.minLng && coords[0] <= b.maxLng && coords[1] >= b.minLat && coords[1] <= b.maxLat;
}

function pickBestRegionForCoordinates(coords: [number, number]): RegionKey {
  if (isPointInRegion(coords, 'vietnam')) return 'vietnam';
  if (isPointInRegion(coords, 'sea')) return 'sea';
  if (isPointInRegion(coords, 'europe')) return 'europe';
  if (isPointInRegion(coords, 'asia')) return 'asia';
  return 'world';
}

const PERIOD_STOPS = [
  { id: 'all', label: 'Tất cả thời kì', min: -4000, max: 2026 },
  { id: 'ancient', label: 'Cổ đại (Trước CN – TK V)', min: -4000, max: 500 },
  { id: 'medieval', label: 'Trung đại (TK VI – TK XV)', min: 501, max: 1500 },
  { id: 'early_modern', label: 'Cận đại (1501 – 1917)', min: 1501, max: 1917 },
  { id: 'modern_1', label: 'Hiện đại 1918 – 1975', min: 1918, max: 1975 },
  { id: 'modern_2', label: 'Đổi mới & Hội nhập (1976 – nay)', min: 1976, max: 2026 },
];

const PLAYBACK_SPEEDS = [0.5, 1, 1.5, 2] as const;

function ClassicAtlasMap2D({
  region,
  events,
  selectedId,
  onSelect,
  showIslands,
  compact = false,
}: {
  region: RegionKey;
  events: TimelineEvent[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  showIslands: boolean;
  compact?: boolean;
}) {
  const width = 800;
  const height = compact ? 380 : 500;

  const countries = useMemo(() => {
    const topo = worldAtlas as unknown as {
      type: 'Topology';
      objects: { countries: { type: 'GeometryCollection'; geometries: unknown[] } };
    };
    const fc = feature(topo as never, topo.objects.countries as never) as unknown as {
      features: Array<{ id?: string | number; properties?: { name?: string }; geometry: unknown }>;
    };
    return fc.features;
  }, []);

  const cfg = REGIONS[region];
  const projection = useMemo(() => {
    if (region === 'world') {
      return geoNaturalEarth1().scale(cfg.scale).translate([width / 2, height / 2 + 12]);
    }
    return geoMercator().center(cfg.center).scale(cfg.scale).translate([width / 2, height / 2]);
  }, [region, cfg.center, cfg.scale, width, height]);

  const pathGen = useMemo(() => geoPath(projection), [projection]);
  const hoangSaPt = projection([112.0, 16.5]);
  const truongSaPt = projection([114.2, 9.8]);

  return (
    <div className="relative bg-[#dcebf5] border border-stone-200 rounded-xl overflow-hidden">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto block select-none">
        <rect width={width} height={height} fill="#d7e7f2" />
        <g>
          {countries.map((feat, idx) => {
            const isVietnam = String(feat.id) === '704';
            const d = pathGen(feat as never) ?? '';
            return (
              <path
                key={String(feat.id ?? idx)}
                d={d}
                fill={isVietnam ? '#e9d39f' : '#efeae0'}
                stroke={isVietnam ? '#8c5a18' : '#a9a091'}
                strokeWidth={isVietnam ? 1.4 : 0.75}
              />
            );
          })}
        </g>
        {showIslands && (region === 'vietnam' || region === 'sea') && hoangSaPt && (
          <g transform={`translate(${hoangSaPt[0]}, ${hoangSaPt[1]})`}>
            <circle r={5} fill="#c0392b" stroke="#ffffff" strokeWidth={1.8} />
            <text x={12} y={5} fontSize={14} fontWeight="bold" fill="#8e2318">
              Quần đảo Hoàng Sa (VN)
            </text>
          </g>
        )}
        {showIslands && (region === 'vietnam' || region === 'sea') && truongSaPt && (
          <g transform={`translate(${truongSaPt[0]}, ${truongSaPt[1]})`}>
            <circle r={5} fill="#c0392b" stroke="#ffffff" strokeWidth={1.8} />
            <text x={12} y={5} fontSize={14} fontWeight="bold" fill="#8e2318">
              Quần đảo Trường Sa (VN)
            </text>
          </g>
        )}
        {events.map((ev) => {
          if (!ev.coordinates) return null;
          const pt = projection(ev.coordinates);
          if (!pt || pt[0] < 8 || pt[0] > width - 8 || pt[1] < 8 || pt[1] > height - 8) return null;
          const isSel = ev.id === selectedId;
          const badgeText = normalizeVietnameseText(ev.locationName || ev.title.slice(0, 26));
          const badgeW = Math.max(168, Math.min(270, badgeText.length * 8.4 + 26));
          return (
            <g
              key={ev.id}
              transform={`translate(${pt[0]}, ${pt[1]})`}
              onClick={() => onSelect(ev.id)}
              className="cursor-pointer"
            >
              <circle
                r={isSel ? 9 : 6}
                fill={isSel ? '#15294B' : ev.scope === 'vietnam' ? '#b83227' : '#A67C37'}
                stroke="#ffffff"
                strokeWidth={2.2}
              />
              {isSel && (
                <g transform="translate(0, -16)">
                  <rect x={-badgeW / 2} y={-26} width={badgeW} height={28} rx={7} fill="#15294B" stroke="#ffffff" strokeWidth={1.4} />
                  <text textAnchor="middle" y={-7} fontSize={14} fontWeight="bold" fill="#ffffff">
                    {badgeText}
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function AtlasPage() {
  const { navigate } = useAppStore();

  // Primary Hub Mode: Interactive Event Progression Map vs Classic Atlas / Compare 2 Periods
  const [atlasHubTab, setAtlasHubTab] = useState<'interactive' | 'classic' | 'compare'>('interactive');
  const [gradeFilter, setGradeFilter] = useState<'all' | 10 | 11 | 12>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | HistoricalMapStory['mapCategory']>('all');
  const [customMaps, setCustomMaps] = useState<HistoricalMapStory[]>([]);
  const [mapProgressMap, setMapProgressMap] = useState<Record<string, MapLearningProgressRecord>>({});

  // Interactive Event Map State
  const allStories = useMemo(() => [...customMaps, ...HISTORICAL_MAP_STORIES], [customMaps]);
  const filteredStories = useMemo(
    () =>
      allStories.filter((s) => {
        if (gradeFilter !== 'all' && s.grade !== gradeFilter) return false;
        if (categoryFilter !== 'all' && s.mapCategory !== categoryFilter) return false;
        return true;
      }),
    [allStories, gradeFilter, categoryFilter],
  );

  const [selectedStoryId, setSelectedStoryId] = useState<string>(HISTORICAL_MAP_STORIES[0].id);
  const activeStory = useMemo(
    () => allStories.find((s) => s.id === selectedStoryId) ?? filteredStories[0] ?? HISTORICAL_MAP_STORIES[0],
    [allStories, filteredStories, selectedStoryId],
  );

  const [renderMode, setRenderMode] = useState<'2d' | '3d'>('2d');
  const [stageIndex, setStageIndex] = useState(0);
  const [selectedLandmarkId, setSelectedLandmarkId] = useState<string | null>(
    activeStory.landmarks[0]?.id ?? null,
  );
  const [activeLayers, setActiveLayers] = useState<Record<MapLayerKey, boolean>>(DEFAULT_ACTIVE_LAYERS);
  const [showLayerMenu, setShowLayerMenu] = useState(false);
  const [showLabels, setShowLabels] = useState(true);
  const [showCaptions, setShowCaptions] = useState(true);
  const [showRightPanel, setShowRightPanel] = useState(true);
  const [panelWidth, setPanelWidth] = useState(390);
  const [isDesktopViewport, setIsDesktopViewport] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
  );
  const [rightPanelTab, setRightPanelTab] = useState<'info' | 'tasks' | 'challenge'>('info');
  const [zoomLevel, setZoomLevel] = useState(1);
  const [showIslands, setShowIslands] = useState(true);

  // Playback & Narration State
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<(typeof PLAYBACK_SPEEDS)[number]>(1);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const workspaceRef = useRef<HTMLDivElement | null>(null);

  // Challenge & Teacher Creator State
  const [challengePinpointMode, setChallengePinpointMode] = useState(false);
  const [clickedLandmarkForChallenge, setClickedLandmarkForChallenge] =
    useState<HistoricalMapLandmark | null>(null);
  const [creatorOpen, setCreatorOpen] = useState(false);
  const [editingCustomStory, setEditingCustomStory] = useState<HistoricalMapStory | null>(null);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  // Classic Atlas State (preserved 100%)
  const [classicView3D, setClassicView3D] = useState(false);
  const [region, setRegion] = useState<RegionKey>('vietnam');
  const [periodIdx, setPeriodIdx] = useState(0);
  const [comparePeriodB, setComparePeriodB] = useState(4);
  const [query, setQuery] = useState('');

  // Load custom teacher maps & learning progress from IndexedDB
  const reloadFromDb = useCallback(async () => {
    const [savedMaps, progressRows] = await Promise.all([
      StorageManager.getAllCustomMaps(),
      db.mapProgress.toArray(),
    ]);
    setCustomMaps(savedMaps);
    const mapRec: Record<string, MapLearningProgressRecord> = {};
    for (const row of progressRows) mapRec[row.mapId] = row;
    setMapProgressMap(mapRec);
  }, []);

  useEffect(() => {
    reloadFromDb();
  }, [reloadFromDb]);

  useEffect(() => {
    return AudioManager.subscribe(() => {
      setIsSpeaking(AudioManager.getState().isSpeaking);
    });
  }, []);

  // Reset stage/selection when switching story
  useEffect(() => {
    setStageIndex(0);
    setIsPlaying(false);
    setZoomLevel(1);
    setSelectedLandmarkId(activeStory.stages[0]?.highlightLandmarkId ?? activeStory.landmarks[0]?.id ?? null);
    setShowIslands(activeStory.showVietnamIslands);
    AudioManager.stop();
    setIsSpeaking(false);
  }, [activeStory.id]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const sync = () => setIsDesktopViewport(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const handlePanelResizeStart = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!isDesktopViewport) return;
      e.preventDefault();
      const startX = e.clientX;
      const startWidth = panelWidth;
      const onMove = (ev: PointerEvent) => {
        const delta = startX - ev.clientX;
        const nextWidth = Math.max(330, Math.min(480, startWidth + delta));
        setPanelWidth(nextWidth);
      };
      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    },
    [isDesktopViewport, panelWidth],
  );

  const currentStage = activeStory.stages[stageIndex] ?? activeStory.stages[0];
  const atlasStageHeading = splitStageHeading(
    currentStage.title,
    currentStage.yearLabel,
    stageIndex,
    activeStory.stages.length,
  );
  const selectedLandmark =
    activeStory.landmarks.find((l) => l.id === selectedLandmarkId) ?? activeStory.landmarks[0];
  const currentProgress = mapProgressMap[activeStory.id];
  const activeMedia = useMemo(
    () => getMapStoryMedia(activeStory.id, selectedLandmark?.id, selectedLandmark?.imageUrl),
    [activeStory.id, selectedLandmark?.id, selectedLandmark?.imageUrl],
  );

  // Record genuine study time every 15s while exploring interactive map (does NOT auto-complete)
  useEffect(() => {
    if (atlasHubTab !== 'interactive') return;
    const id = window.setInterval(() => {
      StorageManager.saveMapProgress(
        {
          id: activeStory.id,
          title: activeStory.title,
          grade: activeStory.grade,
          totalLandmarks: activeStory.landmarks.length,
          totalStages: activeStory.stages.length,
          totalTasks: activeStory.tasks.length,
        },
        { studySeconds: 15 },
      ).then((rec) => {
        setMapProgressMap((prev) => ({ ...prev, [rec.mapId]: rec }));
      });
    }, 15000);
    return () => window.clearInterval(id);
  }, [atlasHubTab, activeStory]);

  // Persist stage exploration when learner changes stage
  const recordStageVisit = useCallback(
    (stageId: string) => {
      const completedTasksFromStage = activeStory.tasks
        .filter((t) => t.targetStageId === stageId && !t.targetLandmarkId)
        .map((t) => t.id);
      StorageManager.saveMapProgress(
        {
          id: activeStory.id,
          title: activeStory.title,
          grade: activeStory.grade,
          totalLandmarks: activeStory.landmarks.length,
          totalStages: activeStory.stages.length,
          totalTasks: activeStory.tasks.length,
        },
        {
          completedStageIds: [stageId],
          completedTaskIds: completedTasksFromStage,
        },
      ).then((rec) => {
        setMapProgressMap((prev) => ({ ...prev, [rec.mapId]: rec }));
      });
    },
    [activeStory],
  );

  // Sync highlighted landmark when stage changes
  const goToStage = useCallback(
    (nextIndex: number) => {
      const clamped = Math.max(0, Math.min(activeStory.stages.length - 1, nextIndex));
      setStageIndex(clamped);
      const st = activeStory.stages[clamped];
      if (st) {
        if (st.highlightLandmarkId) {
          setSelectedLandmarkId(st.highlightLandmarkId);
        }
        recordStageVisit(st.id);
      }
    },
    [activeStory.stages, recordStageVisit],
  );

  // Auto-playback timer synchronized with speed (0.5x, 1x, 1.5x, 2x)
  useEffect(() => {
    if (!isPlaying) return;
    const intervalMs = Math.round(4800 / speed);
    const id = window.setInterval(() => {
      setStageIndex((prev) => {
        if (prev < activeStory.stages.length - 1) {
          const next = prev + 1;
          const st = activeStory.stages[next];
          if (st?.highlightLandmarkId) setSelectedLandmarkId(st.highlightLandmarkId);
          if (st) recordStageVisit(st.id);
          return next;
        }
        setIsPlaying(false);
        return prev;
      });
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [isPlaying, speed, activeStory.stages, recordStageVisit]);

  // Fullscreen state listener + Presentation keyboard shortcuts (ArrowLeft/ArrowRight/Space/Esc)
  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    if (atlasHubTab !== 'interactive' || creatorOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        goToStage(stageIndex + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goToStage(stageIndex - 1);
      } else if (e.code === 'Space' && isFullscreen) {
        e.preventDefault();
        setIsPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [atlasHubTab, creatorOpen, stageIndex, goToStage, isFullscreen]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      workspaceRef.current?.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const handleSelectLandmark = useCallback(
    (lm: HistoricalMapLandmark) => {
      if (challengePinpointMode && rightPanelTab === 'challenge') {
        setClickedLandmarkForChallenge(lm);
        return;
      }
      setSelectedLandmarkId(lm.id);
      const matchedTaskIds = activeStory.tasks
        .filter(
          (t) =>
            t.targetLandmarkId === lm.id &&
            (!t.targetStageId || t.targetStageId === currentStage.id),
        )
        .map((t) => t.id);

      StorageManager.saveMapProgress(
        {
          id: activeStory.id,
          title: activeStory.title,
          grade: activeStory.grade,
          totalLandmarks: activeStory.landmarks.length,
          totalStages: activeStory.stages.length,
          totalTasks: activeStory.tasks.length,
        },
        {
          exploredLandmarkIds: [lm.id],
          completedStageIds: [currentStage.id],
          completedTaskIds: matchedTaskIds,
        },
      ).then((rec) => {
        setMapProgressMap((prev) => ({ ...prev, [rec.mapId]: rec }));
      });
    },
    [challengePinpointMode, rightPanelTab, activeStory, currentStage.id],
  );

  const handleToggleNarration = () => {
    if (isSpeaking) {
      AudioManager.stop();
      setIsSpeaking(false);
      return;
    }
    const textToSpeak = `${currentStage.title}. ${currentStage.narrationText}`;
    AudioManager.updateSettings({ rate: speed });
    AudioManager.speak(textToSpeak);
  };

  const handleExportNotice = (msg: string) => {
    setExportNotice(msg);
    window.setTimeout(() => setExportNotice(null), 3600);
  };

  const handleSaveTeacherMap = async (story: HistoricalMapStory) => {
    await StorageManager.saveCustomMap(story);
    await reloadFromDb();
    setSelectedStoryId(story.id);
    setAtlasHubTab('interactive');
    handleExportNotice(`Đã lưu bản đồ "${story.title}".`);
  };

  const handleDeleteTeacherMap = async (mapId: string) => {
    await StorageManager.deleteCustomMap(mapId);
    await reloadFromDb();
    if (selectedStoryId === mapId) {
      setSelectedStoryId(HISTORICAL_MAP_STORIES[0].id);
    }
  };

  // Classic Atlas helpers (preserved)
  const mappableEvents = useMemo(() => TIMELINE_EVENTS.filter((e) => Boolean(e.coordinates)), []);
  const filterByPeriod = (pIdx: number) => {
    const p = PERIOD_STOPS[pIdx] ?? PERIOD_STOPS[0];
    return mappableEvents.filter((e) => {
      if (e.year < p.min || e.year > p.max) return false;
      if (gradeFilter !== 'all' && e.grade !== gradeFilter) return false;
      if (!query.trim()) return true;
      const q = query.toLowerCase();
      return (
        e.title.toLowerCase().includes(q) ||
        (e.locationName ?? '').toLowerCase().includes(q) ||
        e.summary.toLowerCase().includes(q)
      );
    });
  };
  const visibleClassicEvents = useMemo(
    () => filterByPeriod(periodIdx),
    [periodIdx, gradeFilter, query, mappableEvents],
  );
  const visibleClassicEventsB = useMemo(
    () => filterByPeriod(comparePeriodB),
    [comparePeriodB, gradeFilter, query, mappableEvents],
  );
  const [selectedClassicId, setSelectedClassicId] = useState<string | null>(mappableEvents[0]?.id ?? null);
  const selectedClassicEvent =
    mappableEvents.find((e) => e.id === selectedClassicId) ?? visibleClassicEvents[0];

  const handleSelectClassicEvent = (id: string) => {
    setSelectedClassicId(id);
    const target = mappableEvents.find((e) => e.id === id);
    if (target?.coordinates && !classicView3D && !isPointInRegion(target.coordinates, region)) {
      setRegion(pickBestRegionForCoordinates(target.coordinates));
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Page Header */}
      <PageHeaderSection
        eyebrow="Bản đồ diễn biến sự kiện lịch sử tương tác 2D/3D · GDPT 2018"
        title="Atlas Lịch sử & Bản đồ Diễn biến Sự kiện THPT 10–11–12"
        description="Khám phá diễn biến lịch sử theo từng giai đoạn trên bản đồ 2D, sa bàn địa hình 3D và địa cầu tương tác; hỗ trợ trình chiếu, tạo bản đồ giáo viên và xuất HTML/SCORM."
        actions={
          <>
            <button
              type="button"
              onClick={() => setAtlasHubTab('interactive')}
              className={`app-button px-4 py-2 rounded-xl text-[15px] font-semibold border flex items-center gap-2 transition-colors ${
                atlasHubTab === 'interactive'
                  ? 'bg-[#15294B] text-white border-[#15294B]'
                  : 'bg-[#FAF8F4] text-[#15294B] border-stone-300 hover:border-[#A67C37]'
              }`}
            >
              <Sparkles className="w-4 h-4 text-[#E6C57B] shrink-0" />
              Bản đồ diễn biến sự kiện
            </button>
            <button
              type="button"
              onClick={() => setAtlasHubTab('classic')}
              className={`app-button px-4 py-2 rounded-xl text-[15px] font-semibold border flex items-center gap-2 transition-colors ${
                atlasHubTab === 'classic'
                  ? 'bg-[#15294B] text-white border-[#15294B]'
                  : 'bg-[#FAF8F4] text-[#15294B] border-stone-300 hover:border-[#A67C37]'
              }`}
            >
              <Compass className="w-4 h-4 shrink-0" />
              Atlas tổng hợp
            </button>
            <button
              type="button"
              onClick={() => setAtlasHubTab('compare')}
              className={`app-button px-4 py-2 rounded-xl text-[15px] font-semibold border flex items-center gap-2 transition-colors ${
                atlasHubTab === 'compare'
                  ? 'bg-[#15294B] text-white border-[#15294B]'
                  : 'bg-[#FAF8F4] text-[#15294B] border-stone-300 hover:border-[#A67C37]'
              }`}
            >
              <Columns2 className="w-4 h-4 shrink-0" />
              So sánh 2 thời kì
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingCustomStory(null);
                setCreatorOpen(true);
              }}
              className="app-button px-4 py-2 rounded-xl bg-[#A67C37] hover:bg-[#8f692b] text-white text-[15px] font-semibold flex items-center gap-2"
            >
              <PlusCircle className="w-4 h-4 shrink-0" />
              Tạo bản đồ lịch sử
            </button>
          </>
        }
      />

      {exportNotice && (
        <div className="bg-emerald-50 border border-emerald-300 text-emerald-950 rounded-xl px-4 py-3 text-[15px] font-medium flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{exportNotice}</span>
        </div>
      )}

      {/* ============================================================
          MODE 1: INTERACTIVE HISTORICAL EVENT PROGRESSION MAP (2D/3D)
         ============================================================ */}
      {atlasHubTab === 'interactive' && (
        <div className="space-y-4">
          {/* Grade Filter + Story Selector Strip */}
          <div className="bg-white border border-stone-200 rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {(['all', 10, 11, 12] as const).map((g) => (
                  <button
                    key={String(g)}
                    type="button"
                    onClick={() => setGradeFilter(g)}
                    className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-[14.5px] font-semibold border transition-colors ${
                      gradeFilter === g
                        ? 'bg-[#15294B] text-white border-[#15294B]'
                        : 'bg-[#FAF8F4] text-slate-700 border-stone-200 hover:border-[#A67C37]'
                    }`}
                  >
                    {g === 'all' ? `Tất cả (${allStories.length})` : `Lớp ${g}`}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={categoryFilter}
                  onChange={(e) =>
                    setCategoryFilter(e.target.value as 'all' | HistoricalMapStory['mapCategory'])
                  }
                  aria-label="Lọc theo phân loại bản đồ"
                  className="min-h-[40px] px-3 py-1.5 rounded-xl border border-stone-300 bg-[#FAF8F4] text-[14px] font-semibold text-[#15294B]"
                >
                  <option value="all">Tất cả loại bản đồ ({allStories.length})</option>
                  {MAP_CATEGORY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <div className="flex flex-wrap items-center gap-1.5 text-[13.5px]">
                  <button
                    type="button"
                    onClick={() => navigate('timeline')}
                    className="min-h-[38px] px-3 py-1 rounded-xl border border-stone-200 bg-white text-[#15294B] font-semibold hover:border-[#A67C37]"
                  >
                    Dòng thời gian
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('museum')}
                    className="min-h-[38px] px-3 py-1 rounded-xl border border-stone-200 bg-white text-[#15294B] font-semibold hover:border-[#A67C37]"
                  >
                    Bảo tàng ảo
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('sandtable')}
                    className="min-h-[38px] px-3 py-1 rounded-xl border border-stone-200 bg-white text-[#15294B] font-semibold hover:border-[#A67C37]"
                  >
                    Sa bàn 3D
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {filteredStories.map((st) => {
                const isActive = st.id === activeStory.id;
                const prog = mapProgressMap[st.id];
                return (
                  <div
                    key={st.id}
                    className={`rounded-xl border p-3 transition-all flex flex-col justify-between gap-2 ${
                      isActive
                        ? 'bg-[#15294B] text-white border-[#15294B] shadow-sm'
                        : 'bg-[#FAF8F4] text-[#15294B] border-stone-200 hover:border-[#A67C37]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedStoryId(st.id)}
                      className="text-left space-y-1 w-full"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-[12px] font-bold uppercase ${
                            isActive ? 'text-[#E6C57B]' : 'text-[#A67C37]'
                          }`}
                        >
                          Lớp {st.grade} · {st.isCustomTeacherMap ? 'GV biên soạn' : st.timeRange}
                        </span>
                        {prog && prog.progressPercent > 0 && (
                          <span
                            className={`text-[12px] font-bold px-2 py-0.5 rounded-full ${
                              prog.completed
                                ? 'bg-emerald-600 text-white'
                                : isActive
                                  ? 'bg-white/15 text-white'
                                  : 'bg-white text-[#15294B] border border-stone-200'
                            }`}
                          >
                            {prog.progressPercent}%
                          </span>
                        )}
                      </div>
                      <p className="app-heading text-[15px] font-bold">
                        {preventVietnameseOrphan(st.title)}
                      </p>
                    </button>
                    {st.isCustomTeacherMap && (
                      <div className="flex items-center gap-2 pt-1 border-t border-white/15">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCustomStory(st);
                            setCreatorOpen(true);
                          }}
                          className={`text-[13px] font-semibold inline-flex items-center gap-1 ${
                            isActive ? 'text-[#E6C57B]' : 'text-[#15294B]'
                          }`}
                        >
                          <Edit3 className="w-3.5 h-3.5" /> Chỉnh sửa
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteTeacherMap(st.id)}
                          className={`text-[13px] font-semibold inline-flex items-center gap-1 ${
                            isActive ? 'text-rose-200' : 'text-rose-700'
                          }`}
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Xóa
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* 16:9 Presentation-Ready Interactive Workspace */}
          <div
            ref={workspaceRef}
            className={`bg-white border border-stone-200 rounded-2xl overflow-hidden shadow-sm flex flex-col ${
              isFullscreen ? 'p-4 bg-[#FAF8F4] h-screen overflow-y-auto' : ''
            }`}
          >
            {/* Workspace Two-Zone Top Bar (Vùng tiêu đề độc lập + Vùng công cụ riêng biệt) */}
            <div className="bg-white border-b border-stone-200 px-4 py-3.5 flex flex-col 2xl:flex-row 2xl:items-start 2xl:justify-between gap-3">
              <StageTitleBlock
                lessonTitle={`${activeStory.eventCode ? `${activeStory.eventCode} · ` : ''}Lớp ${activeStory.grade} · ${activeStory.title}`}
                stageTitle={currentStage.title}
                timeLabel={currentStage.yearLabel}
                stageIndex={stageIndex}
                totalStages={activeStory.stages.length}
              />

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <SimulationModeSwitcher
                  mode={renderMode}
                  onChange={setRenderMode}
                  ariaLabel="Chuyển đổi bản đồ 2D và sa bàn địa hình 3D"
                />
                <button
                  type="button"
                  onClick={() => {
                    exportInteractiveHtmlFile(activeStory);
                    handleExportNotice('Đã tải xuống tệp HTML tương tác chạy ngoại tuyến.');
                  }}
                  className="app-btn min-h-[44px] px-3 py-2 rounded-xl border border-stone-300 bg-[#FAF8F4] hover:border-[#A67C37] text-[#15294B] text-[15px] font-semibold flex items-center gap-1.5"
                >
                  <Download className="w-4 h-4 text-[#A67C37] shrink-0" />
                  <span>HTML đơn</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await exportInteractiveHtmlZipBundle(activeStory);
                    handleExportNotice(
                      'Đã xuất gói thư mục HTML ngoại tuyến (.zip gồm index.html, styles.css, app.js, data.json).',
                    );
                  }}
                  className="app-btn min-h-[44px] px-3 py-2 rounded-xl border border-stone-300 bg-[#FAF8F4] hover:border-[#A67C37] text-[#15294B] text-[15px] font-semibold flex items-center gap-1.5"
                >
                  <FileArchive className="w-4 h-4 text-[#0D9488] shrink-0" />
                  <span>Gói HTML ZIP</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await exportScormZipPackage(activeStory, '1.2');
                    handleExportNotice('Đã xuất gói học liệu chuẩn SCORM 1.2 (.zip).');
                  }}
                  className="app-btn min-h-[44px] px-3 py-2 rounded-xl border border-stone-300 bg-[#FAF8F4] hover:border-[#A67C37] text-[#15294B] text-[15px] font-semibold flex items-center gap-1.5"
                >
                  <FileArchive className="w-4 h-4 text-[#15294B] shrink-0" />
                  <span>SCORM 1.2</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await exportScormZipPackage(activeStory, '2004');
                    handleExportNotice('Đã xuất gói học liệu chuẩn SCORM 2004 (.zip).');
                  }}
                  className="app-btn min-h-[44px] px-3 py-2 rounded-xl border border-stone-300 bg-[#FAF8F4] hover:border-[#A67C37] text-[#15294B] text-[15px] font-semibold flex items-center gap-1.5"
                >
                  <FileArchive className="w-4 h-4 text-[#A67C37] shrink-0" />
                  <span>SCORM 2004</span>
                </button>
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  title="Chế độ trình chiếu toàn màn hình (phím mũi tên trái/phải chuyển giai đoạn)"
                  className="app-btn min-h-[44px] px-3.5 py-2 rounded-xl bg-[#15294B] hover:bg-[#1f3b6b] text-white text-[15px] font-semibold flex items-center gap-1.5"
                >
                  {isFullscreen ? (
                    <Minimize2 className="w-4 h-4 shrink-0" />
                  ) : (
                    <Maximize2 className="w-4 h-4 shrink-0" />
                  )}
                  <span>{isFullscreen ? 'Thoát trình chiếu' : 'Trình chiếu'}</span>
                </button>
              </div>
            </div>

            {/* Dynamic Layers + Zoom Toolbar */}
            <div className="bg-[#FAF8F4] border-b border-stone-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowLayerMenu((v) => !v)}
                  className={`app-btn min-h-[42px] px-3 py-1.5 rounded-xl border text-[15px] font-semibold flex items-center gap-1.5 ${
                    showLayerMenu
                      ? 'bg-[#15294B] text-white border-[#15294B]'
                      : 'bg-white text-[#15294B] border-stone-300 hover:border-[#A67C37]'
                  }`}
                >
                  <Layers className="w-4 h-4 shrink-0" />
                  Lớp dữ liệu bản đồ
                </button>

                {(activeStory.scope === 'vietnam' || activeStory.scope === 'sea' || activeStory.scope === 'asia') && (
                  <label className="app-btn min-h-[42px] px-3 py-1.5 rounded-xl bg-white border border-stone-200 text-[15px] font-medium text-[#15294B] flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showIslands}
                      onChange={(e) => setShowIslands(e.target.checked)}
                      className="accent-[#15294B]"
                    />
                    Hoàng Sa & Trường Sa (VN)
                  </label>
                )}

                <div className="flex items-center gap-1 bg-white border border-stone-200 rounded-xl p-1">
                  <button
                    type="button"
                    onClick={() => setZoomLevel((z) => Math.max(0.8, Number((z - 0.15).toFixed(2))))}
                    aria-label="Thu nhỏ bản đồ"
                    className="w-9 h-8 rounded-lg hover:bg-stone-100 flex items-center justify-center text-[#15294B]"
                  >
                    <ZoomOut className="w-4 h-4" />
                  </button>
                  <span className="text-[14px] font-bold text-[#15294B] px-1.5 tabular-nums">
                    {Math.round(zoomLevel * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => setZoomLevel((z) => Math.min(1.8, Number((z + 0.15).toFixed(2))))}
                    aria-label="Phóng to bản đồ"
                    className="w-9 h-8 rounded-lg hover:bg-stone-100 flex items-center justify-center text-[#15294B]"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {currentProgress && (
                  <span className="text-[15px] font-semibold text-[#15294B] bg-white border border-stone-200 px-3 py-1.5 rounded-xl whitespace-nowrap">
                    Tiến độ khám phá: <strong className="text-[#A67C37]">{currentProgress.progressPercent}%</strong>
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setShowRightPanel((v) => !v)}
                  className="app-btn min-h-[42px] px-3 py-1.5 rounded-xl bg-white border border-stone-300 text-[#15294B] text-[15px] font-semibold flex items-center gap-1.5 hover:border-[#A67C37]"
                >
                  {showRightPanel ? <PanelRightClose className="w-4 h-4 shrink-0" /> : <PanelRightOpen className="w-4 h-4 shrink-0" />}
                  <span>{showRightPanel ? 'Thu gọn bảng tư liệu' : 'Mở bảng tư liệu'}</span>
                </button>
              </div>
            </div>

            {/* Expandable Dynamic Data Layers Selector */}
            {showLayerMenu && (
              <div className="bg-white border-b border-stone-200 px-4 py-3 flex flex-wrap items-center gap-2">
                {MAP_LAYER_META.map((layer) => {
                  const on = activeLayers[layer.key];
                  return (
                    <button
                      key={layer.key}
                      type="button"
                      onClick={() =>
                        setActiveLayers((prev) => ({ ...prev, [layer.key]: !prev[layer.key] }))
                      }
                      className={`app-btn min-h-[40px] px-3 py-1 rounded-lg text-[15px] font-semibold border transition-colors ${
                        on
                          ? 'bg-[#15294B] text-white border-[#15294B]'
                          : 'bg-[#FAF8F4] text-slate-600 border-stone-200'
                      }`}
                    >
                      {on ? '✓ ' : ''}
                      {layer.label}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Main Workspace Split: Center Map + Resizable Collapsible Right Info/Tasks/Challenge Panel */}
            <div className="p-4 flex flex-col lg:flex-row gap-4 items-stretch">
              <div className="flex-1 min-w-0 space-y-3">
                {renderMode === '2d' ? (
                  <HistoricalMap2DCanvas
                    story={activeStory}
                    stage={currentStage}
                    selectedLandmarkId={selectedLandmark?.id ?? null}
                    onSelectLandmark={handleSelectLandmark}
                    activeLayers={activeLayers}
                    showLabels={showLabels}
                    zoomLevel={zoomLevel}
                    showVietnamIslands={showIslands}
                    challengePromptMode={challengePinpointMode && rightPanelTab === 'challenge'}
                    isPlaying={isPlaying}
                    speed={speed}
                  />
                ) : (
                  <HistoricalMap3DCanvas
                    story={activeStory}
                    stage={currentStage}
                    selectedLandmarkId={selectedLandmark?.id ?? null}
                    onSelectLandmark={handleSelectLandmark}
                    activeLayers={activeLayers}
                    showLabels={showLabels}
                    zoomLevel={zoomLevel}
                    showVietnamIslands={showIslands}
                    challengePromptMode={challengePinpointMode && rightPanelTab === 'challenge'}
                    isPlaying={isPlaying}
                    speed={speed}
                  />
                )}

                {/* Live Narration Caption Strip (Toggleable for Presentation Mode) */}
                {showCaptions && (
                  <div className="rounded-xl bg-[#15294B] text-white px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="space-y-0.5 min-w-0 flex-1">
                      <p className="text-[13px] font-bold uppercase text-[#E6C57B] leading-snug">
                        {atlasStageHeading.cleanTitle}
                        {atlasStageHeading.timeLabel ? ` · ${atlasStageHeading.timeLabel}` : ''}
                      </p>
                      <p className="text-[15.5px] leading-relaxed text-white/95">
                        {normalizeVietnameseText(currentStage.narrationText)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleToggleNarration}
                      className="app-btn min-h-[44px] px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-[14.5px] font-semibold flex items-center gap-2 self-start sm:self-center"
                    >
                      {isSpeaking ? (
                        <VolumeX className="w-4 h-4 shrink-0" />
                      ) : (
                        <Volume2 className="w-4 h-4 text-[#E6C57B] shrink-0" />
                      )}
                      <span>{isSpeaking ? 'Dừng đọc' : 'Nghe thuyết minh'}</span>
                    </button>
                  </div>
                )}

                <p className="text-[14px] text-slate-600 leading-relaxed px-1">
                  <strong className="text-[#15294B]">Ghi chú bản đồ lịch sử:</strong>{' '}
                  {normalizeVietnameseText(activeStory.historicalBoundaryNote)}
                </p>
              </div>

              {/* Desktop Drag-to-Resize Splitter */}
              {showRightPanel && isDesktopViewport && (
                <div
                  role="separator"
                  aria-orientation="vertical"
                  aria-label="Kéo để thay đổi chiều rộng bảng tư liệu"
                  title="Kéo sang trái hoặc phải để điều chỉnh độ rộng bảng tư liệu"
                  onPointerDown={handlePanelResizeStart}
                  className="hidden lg:flex w-2 shrink-0 cursor-col-resize items-center justify-center rounded-full bg-stone-100 hover:bg-[#A67C37]/25 active:bg-[#A67C37]/40 transition-colors select-none"
                >
                  <span className="w-0.5 h-12 rounded-full bg-stone-400/70" aria-hidden="true" />
                </div>
              )}

              {/* Collapsible, Resizable Right Information, Tasks & Challenge Panel (Unclipped on mobile) */}
              {showRightPanel && (
                <aside
                  style={isDesktopViewport ? { width: `${panelWidth}px` } : undefined}
                  className="w-full lg:shrink-0 bg-[#FAF8F4] border border-stone-200 rounded-2xl overflow-hidden flex flex-col lg:max-h-[760px]"
                >
                  {/* Sticky Tab Header */}
                  <div className="p-3 bg-white border-b border-stone-200 shrink-0 z-10">
                    <div className="grid grid-cols-3 gap-1.5 bg-stone-100 p-1 rounded-xl">
                      <button
                        type="button"
                        onClick={() => setRightPanelTab('info')}
                        className={`app-btn min-h-[40px] px-2 py-1.5 rounded-lg text-[13.5px] font-semibold ${
                          rightPanelTab === 'info' ? 'bg-[#15294B] text-white shadow-xs' : 'text-slate-700 hover:bg-white/70'
                        }`}
                      >
                        Diễn biến
                      </button>
                      <button
                        type="button"
                        onClick={() => setRightPanelTab('tasks')}
                        className={`app-btn min-h-[40px] px-2 py-1.5 rounded-lg text-[13.5px] font-semibold ${
                          rightPanelTab === 'tasks' ? 'bg-[#15294B] text-white shadow-xs' : 'text-slate-700 hover:bg-white/70'
                        }`}
                      >
                        Nhiệm vụ ({currentProgress?.completedTaskIds.length ?? 0}/{activeStory.tasks.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setRightPanelTab('challenge')}
                        className={`app-btn min-h-[40px] px-2 py-1.5 rounded-lg text-[13.5px] font-semibold flex items-center justify-center gap-1 ${
                          rightPanelTab === 'challenge' ? 'bg-[#15294B] text-white shadow-xs' : 'text-slate-700 hover:bg-white/70'
                        }`}
                      >
                        <Trophy className="w-3.5 h-3.5 text-[#E6C57B] shrink-0" />
                        <span>Thử thách</span>
                      </button>
                    </div>
                  </div>

                  {/* Scrollable Panel Body */}
                  <div className="p-4 pb-6 flex-1 lg:overflow-y-auto space-y-3.5">
                    {rightPanelTab === 'info' && (
                      <div className="space-y-3.5 text-[15px] text-slate-700">
                      {/* Selected Landmark Card */}
                      {selectedLandmark && (
                        <div className="bg-white border border-stone-200 rounded-xl p-3.5 space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-[12.5px] font-bold uppercase text-[#B83227]">
                                Địa danh số {selectedLandmark.codeNumber} · {normalizeVietnameseText(selectedLandmark.yearLabel)}
                              </p>
                              <h3 className="text-[17px] font-bold text-[#15294B] mt-0.5">
                                {normalizeVietnameseText(selectedLandmark.name)}
                              </h3>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                AudioManager.updateSettings({ rate: speed });
                                AudioManager.speak(`${selectedLandmark.name}. ${selectedLandmark.detail}`);
                              }}
                              aria-label="Đọc thuyết minh địa danh"
                              className="w-10 h-10 rounded-xl bg-[#FAF8F4] border border-stone-200 flex items-center justify-center text-[#15294B] hover:border-[#A67C37] shrink-0"
                            >
                              <Volume2 className="w-4 h-4 text-[#A67C37]" />
                            </button>
                          </div>
                          {activeMedia && (
                            <figure className="rounded-xl overflow-hidden border border-stone-200 bg-[#FAF8F4]">
                              <img
                                src={activeMedia.src}
                                alt={normalizeVietnameseText(activeMedia.caption)}
                                className="w-full h-40 object-cover block"
                              />
                              <figcaption className="px-3 py-2 text-[13px] text-slate-600 leading-snug space-y-0.5">
                                <span className="inline-block font-bold text-[#A67C37] uppercase text-[11px]">
                                  {activeMedia.kindLabel}
                                </span>
                                <p>{normalizeVietnameseText(activeMedia.caption)}</p>
                              </figcaption>
                            </figure>
                          )}
                          <p className="leading-relaxed">{normalizeVietnameseText(selectedLandmark.detail)}</p>
                          {selectedLandmark.significanceNote && (
                            <p className="text-[14.5px] bg-[#FAF8F4] p-2.5 rounded-lg border border-stone-200">
                              <strong className="text-[#15294B]">Ý nghĩa:</strong>{' '}
                              {normalizeVietnameseText(selectedLandmark.significanceNote)}
                            </p>
                          )}
                        </div>
                      )}

                      {/* Stage Key Takeaway */}
                      <div className="bg-white border border-stone-200 rounded-xl p-3.5 space-y-1.5">
                        <p className="text-[12.5px] font-bold uppercase text-[#A67C37]">
                          Trọng tâm giai đoạn ({normalizeVietnameseText(currentStage.yearLabel)})
                        </p>
                        <p className="leading-relaxed font-medium text-[#15294B]">
                          {normalizeVietnameseText(currentStage.keyTakeaway)}
                        </p>
                      </div>

                      {/* Context, Result, Significance */}
                      <div className="bg-white border border-stone-200 rounded-xl p-3.5 space-y-2.5">
                        <p>
                          <strong className="text-[#15294B]">Bối cảnh:</strong>{' '}
                          {normalizeVietnameseText(activeStory.context)}
                        </p>
                        <p>
                          <strong className="text-[#15294B]">Kết quả:</strong>{' '}
                          {normalizeVietnameseText(activeStory.result)}
                        </p>
                        <p>
                          <strong className="text-[#15294B]">Ý nghĩa lịch sử:</strong>{' '}
                          {normalizeVietnameseText(activeStory.significance)}
                        </p>
                      </div>

                      {/* Historical Primary Source Quote */}
                      <div className="bg-white border-l-4 border-[#A67C37] rounded-xl p-3.5 space-y-1">
                        <p className="italic text-slate-800 leading-relaxed">
                          “{normalizeVietnameseText(activeStory.historicalSourceQuote.quote)}”
                        </p>
                        <p className="text-[13.5px] font-semibold text-slate-500">
                          — {normalizeVietnameseText(activeStory.historicalSourceQuote.author)} ({normalizeVietnameseText(activeStory.historicalSourceQuote.origin)})
                        </p>
                      </div>

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => navigate('lesson', { lessonId: activeStory.lessonId })}
                          className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl bg-[#15294B] text-white text-[15px] font-semibold flex items-center justify-center gap-2 hover:bg-[#1f3b6b]"
                        >
                          <BookOpen className="w-4 h-4" />
                          Mở bài học SGK
                        </button>
                      </div>
                    </div>
                  )}

                  {rightPanelTab === 'tasks' && (
                    <div className="space-y-3">
                      <div className="bg-white border border-stone-200 rounded-xl p-3.5 space-y-2">
                        <div className="flex items-center justify-between text-[14.5px] font-bold text-[#15294B]">
                          <span>Tiến độ hoàn thành bản đồ</span>
                          <span>{currentProgress?.progressPercent ?? 0}%</span>
                        </div>
                        <div className="w-full h-2.5 bg-stone-200 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#15294B] transition-all"
                            style={{ width: `${currentProgress?.progressPercent ?? 0}%` }}
                          />
                        </div>
                        <p className="text-[13.5px] text-slate-600">
                          Đã khám phá {currentProgress?.exploredLandmarkIds.length ?? 0}/{activeStory.landmarks.length} địa danh · {currentProgress?.completedStageIds.length ?? 0}/{activeStory.stages.length} giai đoạn.
                        </p>
                      </div>

                      {activeStory.tasks.map((task) => {
                        const done = currentProgress?.completedTaskIds.includes(task.id) ?? false;
                        return (
                          <div
                            key={task.id}
                            className={`p-3.5 rounded-xl border space-y-1.5 ${
                              done
                                ? 'bg-emerald-50 border-emerald-300'
                                : 'bg-white border-stone-200'
                            }`}
                          >
                            <div className="flex items-start gap-2">
                              <CheckCircle2
                                className={`w-5 h-5 shrink-0 mt-0.5 ${
                                  done ? 'text-emerald-600' : 'text-stone-300'
                                }`}
                              />
                              <div>
                                <p className="text-[15px] font-bold text-[#15294B]">
                                  {normalizeVietnameseText(task.title)}
                                </p>
                                <p className="text-[14.5px] text-slate-700 mt-0.5">
                                  {normalizeVietnameseText(task.instruction)}
                                </p>
                                <p className="text-[13.5px] text-slate-500 mt-1">
                                  Gợi ý: {normalizeVietnameseText(task.hint)}
                                </p>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {rightPanelTab === 'challenge' && (
                    <MapChallengeRunner
                      story={activeStory}
                      clickedLandmarkForChallenge={clickedLandmarkForChallenge}
                      onRequestMapPinpointMode={setChallengePinpointMode}
                      onClearClickedLandmark={() => setClickedLandmarkForChallenge(null)}
                      onCompleteChallengeSet={(score, maxScore) => {
                        StorageManager.saveMapProgress(
                          {
                            id: activeStory.id,
                            title: activeStory.title,
                            grade: activeStory.grade,
                            totalLandmarks: activeStory.landmarks.length,
                            totalStages: activeStory.stages.length,
                            totalTasks: activeStory.tasks.length,
                          },
                          {
                            challengeScore: score,
                            challengeMaxScore: maxScore,
                          },
                        ).then((rec) => {
                          setMapProgressMap((prev) => ({ ...prev, [rec.mapId]: rec }));
                        });
                      }}
                    />
                  )}
                  </div>
                </aside>
              )}
            </div>

            {/* Bottom Interactive Timeline & Playback Bar */}
            <div className="bg-white border-t border-stone-200 px-4 py-3.5 space-y-3">
              {/* Timeline Slider + Clickable Stage Milestones */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[14.5px]">
                  <span className="font-bold text-[#15294B]">
                    Dòng thời gian ({stageIndex + 1}/{activeStory.stages.length}):{' '}
                    <span className="text-[#A67C37]">{normalizeVietnameseText(currentStage.yearLabel)}</span>
                  </span>
                  <span className="text-[13.5px] text-slate-500 hidden sm:inline">
                    {isFullscreen ? 'Phím ← / → chuyển giai đoạn · Space phát/dừng · Esc thoát' : 'Nhấn mốc thời gian hoặc kéo thanh trượt'}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={Math.max(0, activeStory.stages.length - 1)}
                  value={stageIndex}
                  onChange={(e) => {
                    setIsPlaying(false);
                    goToStage(Number(e.target.value));
                  }}
                  className="w-full accent-[#15294B] cursor-pointer"
                />
                <div className="flex flex-wrap gap-2">
                  {activeStory.stages.map((st, i) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        setIsPlaying(false);
                        goToStage(i);
                      }}
                      className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-[14px] font-semibold border transition-colors ${
                        i === stageIndex
                          ? 'bg-[#15294B] text-white border-[#15294B]'
                          : 'bg-[#FAF8F4] text-[#15294B] border-stone-200 hover:border-[#A67C37]'
                      }`}
                    >
                      {i + 1}. {normalizeVietnameseText(st.yearLabel)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Playback, Speed & Visibility Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-stone-100">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={stageIndex <= 0}
                    onClick={() => {
                      setIsPlaying(false);
                      goToStage(stageIndex - 1);
                    }}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl border border-stone-300 bg-[#FAF8F4] text-[#15294B] text-[14.5px] font-semibold flex items-center gap-1 disabled:opacity-40"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Trước
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!isPlaying && stageIndex >= activeStory.stages.length - 1) {
                        goToStage(0);
                      }
                      setIsPlaying((p) => !p);
                    }}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[#15294B] hover:bg-[#1f3b6b] text-white text-[14.5px] font-semibold flex items-center gap-1.5"
                  >
                    {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    {isPlaying ? 'Tạm dừng' : 'Phát diễn biến'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      goToStage(0);
                      setIsPlaying(true);
                    }}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl border border-stone-300 bg-[#FAF8F4] text-[#15294B] text-[14.5px] font-semibold flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-4 h-4 text-[#A67C37]" />
                    Phát lại
                  </button>
                  <button
                    type="button"
                    disabled={stageIndex >= activeStory.stages.length - 1}
                    onClick={() => {
                      setIsPlaying(false);
                      goToStage(stageIndex + 1);
                    }}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl border border-stone-300 bg-[#FAF8F4] text-[#15294B] text-[14.5px] font-semibold flex items-center gap-1 disabled:opacity-40"
                  >
                    Tiếp theo
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Speed Selector: 0,5x | 1x | 1,5x | 2x */}
                  <div className="flex items-center gap-1 bg-[#FAF8F4] border border-stone-200 rounded-xl p-1">
                    {PLAYBACK_SPEEDS.map((sp) => (
                      <button
                        key={sp}
                        type="button"
                        onClick={() => setSpeed(sp)}
                        className={`min-h-[36px] px-2.5 rounded-lg text-[14px] font-bold transition-colors ${
                          speed === sp ? 'bg-[#15294B] text-white' : 'text-slate-700 hover:bg-stone-200/70'
                        }`}
                      >
                        {String(sp).replace('.', ',')}×
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowLabels((v) => !v)}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl border border-stone-300 bg-[#FAF8F4] text-[#15294B] text-[14.5px] font-semibold flex items-center gap-1.5"
                  >
                    {showLabels ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    {showLabels ? 'Ẩn nhãn' : 'Hiện nhãn'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowCaptions((v) => !v)}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl border border-stone-300 bg-[#FAF8F4] text-[#15294B] text-[14.5px] font-semibold flex items-center gap-1.5"
                  >
                    <Subtitles className="w-4 h-4 text-[#A67C37]" />
                    {showCaptions ? 'Ẩn lời dẫn' : 'Hiện lời dẫn'}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setZoomLevel(1);
                      goToStage(0);
                      setActiveLayers(DEFAULT_ACTIVE_LAYERS);
                    }}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl border border-stone-300 bg-white text-slate-700 text-[14.5px] font-semibold hover:border-[#A67C37]"
                  >
                    Làm lại
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================
          MODE 2 & 3: CLASSIC ATLAS & COMPARE 2 PERIODS (PRESERVED)
         ============================================================ */}
      {(atlasHubTab === 'classic' || atlasHubTab === 'compare') && (
        <div className="space-y-4">
          <div className="bg-white border border-stone-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {(Object.keys(REGIONS) as RegionKey[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setRegion(key)}
                  disabled={atlasHubTab === 'classic' && classicView3D}
                  className={`min-h-[40px] px-3 py-1.5 rounded-lg text-[14px] font-semibold border disabled:opacity-40 ${
                    region === key
                      ? 'bg-[#15294B] text-white border-[#15294B]'
                      : 'bg-[#FAF8F4] text-slate-700 border-stone-200 hover:border-[#A67C37]'
                  }`}
                >
                  {REGIONS[key].label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {atlasHubTab === 'classic' && (
                <SimulationModeSwitcher
                  mode={classicView3D ? '3d' : '2d'}
                  onChange={(m) => setClassicView3D(m === '3d')}
                  ariaLabel="Chuyển đổi Atlas phẳng và Địa cầu 3D"
                />
              )}
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Tìm địa danh, sự kiện..."
                  className="min-h-[40px] pl-9 pr-3 py-1.5 rounded-lg border border-stone-300 text-[14.5px] bg-white"
                />
              </div>
            </div>
          </div>

          <div className="bg-white border border-stone-200 rounded-2xl p-4 space-y-2">
            <div className="flex items-center justify-between text-[15px]">
              <span className="font-bold text-[#15294B]">
                Giai đoạn lịch sử: <span className="text-[#A67C37]">{PERIOD_STOPS[periodIdx].label}</span>
              </span>
              <span className="text-sm text-slate-500">{visibleClassicEvents.length} địa điểm trên bản đồ</span>
            </div>
            <input
              type="range"
              min={0}
              max={PERIOD_STOPS.length - 1}
              value={periodIdx}
              onChange={(e) => setPeriodIdx(Number(e.target.value))}
              className="w-full accent-[#15294B]"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-8 space-y-4">
              {atlasHubTab === 'classic' && !classicView3D && (
                <ClassicAtlasMap2D
                  region={region}
                  events={visibleClassicEvents}
                  selectedId={selectedClassicEvent?.id ?? null}
                  onSelect={handleSelectClassicEvent}
                  showIslands={showIslands}
                />
              )}
              {atlasHubTab === 'classic' && classicView3D && (
                <Globe3DCanvas
                  pins={visibleClassicEvents.map((e) => ({
                    id: e.id,
                    title: e.title,
                    yearDisplay: e.yearDisplay,
                    coordinates: e.coordinates!,
                    scope: e.scope,
                  }))}
                  selectedPinId={selectedClassicEvent?.id ?? null}
                  onSelectPin={handleSelectClassicEvent}
                />
              )}
              {atlasHubTab === 'compare' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <p className="text-[15px] font-bold text-[#15294B]">
                      Giai đoạn A: {PERIOD_STOPS[periodIdx].label}
                    </p>
                    <ClassicAtlasMap2D
                      region={region}
                      events={visibleClassicEvents}
                      selectedId={selectedClassicEvent?.id ?? null}
                      onSelect={handleSelectClassicEvent}
                      showIslands={showIslands}
                      compact
                    />
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[15px] font-bold text-[#15294B]">Giai đoạn B:</p>
                      <select
                        value={comparePeriodB}
                        onChange={(e) => setComparePeriodB(Number(e.target.value))}
                        className="text-sm border border-stone-300 rounded-lg px-2 py-1 bg-white"
                      >
                        {PERIOD_STOPS.map((p, i) => (
                          <option key={p.id} value={i}>
                            {p.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <ClassicAtlasMap2D
                      region={region}
                      events={visibleClassicEventsB}
                      selectedId={selectedClassicEvent?.id ?? null}
                      onSelect={handleSelectClassicEvent}
                      showIslands={showIslands}
                      compact
                    />
                  </div>
                </div>
              )}
            </div>

            <aside className="lg:col-span-4 space-y-4">
              {selectedClassicEvent && (
                <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-3">
                  <p className="text-xs font-bold uppercase text-[#A67C37]">
                    {selectedClassicEvent.yearDisplay} · {selectedClassicEvent.locationName || 'Địa danh lịch sử'}
                  </p>
                  <h2 className="text-xl font-bold text-[#15294B]">{selectedClassicEvent.title}</h2>
                  <p className="text-[15px] text-slate-700 leading-relaxed">{selectedClassicEvent.summary}</p>
                  <div className="p-3.5 rounded-xl bg-[#FAF8F4] border border-stone-200 text-[15px] text-slate-700">
                    <strong className="text-[#15294B]">Ý nghĩa lịch sử:</strong> {selectedClassicEvent.significance}
                  </div>
                  <div className="flex flex-wrap gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => navigate('lesson', { lessonId: selectedClassicEvent.lessonId })}
                      className="flex-1 min-h-[44px] py-2 px-3.5 rounded-xl bg-[#15294B] text-white text-[15px] font-semibold flex items-center justify-center gap-1.5"
                    >
                      <BookOpen className="w-4 h-4" />
                      Bài học SGK
                    </button>
                    {selectedClassicEvent.scene3DId && (
                      <button
                        type="button"
                        onClick={() => navigate('explore-3d', { sceneId: selectedClassicEvent.scene3DId })}
                        className="flex-1 min-h-[44px] py-2 px-3.5 rounded-xl border border-stone-300 bg-[#FAF8F4] text-[#15294B] text-[15px] font-semibold flex items-center justify-center gap-1.5"
                      >
                        <Box className="w-4 h-4 text-[#A67C37]" />
                        Mô phỏng 3D
                      </button>
                    )}
                  </div>
                </div>
              )}
            </aside>
          </div>
        </div>
      )}

      {/* Teacher Visual Map Creator Modal */}
      {creatorOpen && (
        <TeacherMapCreatorModal
          initialStory={editingCustomStory}
          onClose={() => {
            setCreatorOpen(false);
            setEditingCustomStory(null);
          }}
          onSave={handleSaveTeacherMap}
        />
      )}
    </div>
  );
}
