import { useMemo, useState } from 'react';
import { feature } from 'topojson-client';
import { geoMercator, geoNaturalEarth1, geoPath } from 'd3-geo';
import worldAtlas from 'world-atlas/countries-110m.json';
import { CheckCircle2, Compass, Globe2, MapPin, RotateCcw, XCircle, ZoomIn, ZoomOut } from 'lucide-react';
import { MAP_QUIZ_TARGETS, RELIC_MAP_TARGETS, type GameDefinition, type MapQuizTarget } from '../gamesCatalog';
import { HISTORICAL_MAP_STORIES } from '../../data/historicalMapsData';
import {
  GameAudioManager,
  type GamePlayMode,
  type GameResultPayload,
  type GameReviewItem,
} from '../gameEngine';
import { GameHUD } from '../components/GameHUD';

export function HistoricalMapGame({
  game,
  playMode,
  isFullscreen,
  onToggleFullscreen,
  onExit,
  onComplete,
}: {
  game: GameDefinition;
  playMode: GamePlayMode;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onExit: () => void;
  onComplete: (result: GameResultPayload) => void;
}) {
  const isRelicMode = game.id === 'g19-truy-tim-dau-tich';
  const [scopePack, setScopePack] = useState<'vietnam' | 'world'>('vietnam');
  const worldTargets: MapQuizTarget[] = useMemo(() => {
    return HISTORICAL_MAP_STORIES.filter((s) => s.scope === 'world' || s.scope === 'sea')
      .flatMap((s) =>
        s.landmarks.slice(0, 2).map((lm) => ({
          id: `w-${lm.id}`,
          name: lm.name,
          era: `Lớp ${s.grade} · ${lm.yearLabel}`,
          coordinates: lm.coordinates,
          x: 50,
          y: 50,
          hint: lm.summary,
          explanation: lm.detail,
        })),
      )
      .slice(0, 8);
  }, []);

  const targets: MapQuizTarget[] = useMemo(() => {
    if (scopePack === 'world' && !isRelicMode) return worldTargets;
    return isRelicMode ? RELIC_MAP_TARGETS : MAP_QUIZ_TARGETS;
  }, [isRelicMode, scopePack, worldTargets]);

  const width = 760;
  const height = 560;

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

  const [zoom, setZoom] = useState(1);
  const [targetIdx, setTargetIdx] = useState(0);
  const [showHintZone, setShowHintZone] = useState(false);
  const [attempt, setAttempt] = useState<{
    clickSvg: [number, number];
    targetSvg: [number, number];
    status: 'exact' | 'close' | 'miss';
    pts: number;
  } | null>(null);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [reviewItems, setReviewItems] = useState<GameReviewItem[]>([]);
  const [startTime, setStartTime] = useState(() => Date.now());
  const [activeTeam, setActiveTeam] = useState<'A' | 'B'>('A');
  const [teamScores, setTeamScores] = useState({ teamA: 0, teamB: 0 });

  const current = targets[targetIdx] ?? targets[0];

  const projection = useMemo(() => {
    if (scopePack === 'world' && !isRelicMode) {
      return geoNaturalEarth1()
        .scale(155 * zoom)
        .translate([width / 2, height / 2 + 18]);
    }
    return geoMercator()
      .center([108.5, 16.0])
      .scale(1750 * zoom)
      .translate([width / 2, height / 2]);
  }, [zoom, scopePack, isRelicMode]);

  const pathGen = useMemo(() => geoPath(projection), [projection]);
  const hoangSaPt = scopePack === 'vietnam' || isRelicMode ? projection([112.0, 16.5]) : null;
  const truongSaPt = scopePack === 'vietnam' || isRelicMode ? projection([114.2, 9.8]) : null;
  const currentTargetPt = projection(current.coordinates);

  const handleRestart = () => {
    setZoom(1);
    setTargetIdx(0);
    setShowHintZone(false);
    setAttempt(null);
    setScore(0);
    setCorrectCount(0);
    setWrongCount(0);
    setStreak(0);
    setBestStreak(0);
    setReviewItems([]);
    setTeamScores({ teamA: 0, teamB: 0 });
    setStartTime(Date.now());
  };

  const handleMapClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (attempt || !currentTargetPt) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = ((e.clientX - rect.left) / rect.width) * width;
    const clickY = ((e.clientY - rect.top) / rect.height) * height;

    const dist = Math.hypot(clickX - currentTargetPt[0], clickY - currentTargetPt[1]);
    const exactRadius = 46 * zoom;
    const closeRadius = 86 * zoom;

    const status: 'exact' | 'close' | 'miss' =
      dist <= exactRadius ? 'exact' : dist <= closeRadius ? 'close' : 'miss';
    const pts = status === 'exact' ? 20 : status === 'close' ? 10 : 0;

    setAttempt({
      clickSvg: [clickX, clickY],
      targetSvg: [currentTargetPt[0], currentTargetPt[1]],
      status,
      pts,
    });

    if (pts > 0) {
      GameAudioManager.playCorrect();
      setScore((s) => s + pts);
      setCorrectCount((c) => c + 1);
      const ns = streak + 1;
      setStreak(ns);
      setBestStreak((b) => Math.max(b, ns));
      if (playMode === 'classroom') {
        setTeamScores((ts) => ({
          teamA: activeTeam === 'A' ? ts.teamA + pts : ts.teamA,
          teamB: activeTeam === 'B' ? ts.teamB + pts : ts.teamB,
        }));
      }
    } else {
      GameAudioManager.playWrong();
      setWrongCount((w) => w + 1);
      setStreak(0);
    }

    setReviewItems((prev) => [
      ...prev,
      {
        id: current.id,
        prompt: `Định vị: ${current.name}`,
        userAnswer:
          status === 'exact'
            ? 'Ghim chuẩn xác (+20đ)'
            : status === 'close'
              ? 'Ghim gần đúng vùng (+10đ)'
              : 'Chưa đúng vị trí (0đ)',
        correctAnswer: `${current.name} (${current.coordinates[1].toFixed(2)}°B, ${current.coordinates[0].toFixed(2)}°Đ)`,
        isCorrect: pts > 0,
        explanation: current.explanation,
      },
    ]);
  };

  const handleNext = () => {
    if (targetIdx + 1 >= targets.length) {
      GameAudioManager.playVictory();
      const durationSec = Math.max(1, Math.round((Date.now() - startTime) / 1000));
      onComplete({
        score,
        maxScore: targets.length * 20,
        correctCount,
        wrongCount,
        bestStreak,
        durationSec,
        reviewItems,
        teamScores: playMode === 'classroom' ? teamScores : undefined,
      });
    } else {
      setTargetIdx((i) => i + 1);
      setAttempt(null);
      setShowHintZone(false);
    }
  };

  const isPresentation = playMode === 'classroom';

  return (
    <GameHUD
      game={game}
      playMode={playMode}
      score={score}
      maxScore={targets.length * 20}
      roundLabel={`${isRelicMode ? 'Di tích' : 'Địa danh'} ${targetIdx + 1}/${targets.length}`}
      progressPercent={((targetIdx + (attempt ? 1 : 0)) / targets.length) * 100}
      streak={streak}
      isFullscreen={isFullscreen}
      onToggleFullscreen={onToggleFullscreen}
      onExit={onExit}
      onRestart={handleRestart}
      onHint={() => {
        if (!attempt && !showHintZone) {
          GameAudioManager.playReveal();
          setShowHintZone(true);
        }
      }}
      hintDisabled={Boolean(attempt) || showHintZone}
      hintLabel="Khoanh vùng gợi ý"
      showNext={Boolean(attempt)}
      onNext={handleNext}
      nextLabel={targetIdx + 1 >= targets.length ? 'Xem kết quả' : 'Địa danh tiếp theo'}
      activeTeam={activeTeam}
      teamScores={teamScores}
      onSwitchTeam={setActiveTeam}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT: TARGET BRIEF & CONTROLS */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white border border-[#B28A43]/40 rounded-2xl p-5 space-y-3">
            <p className="text-sm font-semibold text-[#B28A43] flex items-center gap-1.5">
              <MapPin className="w-4 h-4" />
              {current.era} · Nhiệm vụ {targetIdx + 1}/{targets.length}
            </p>
            <h2 className={`font-bold text-[#142644] ${isPresentation ? 'text-3xl' : 'text-2xl'}`}>
              {current.name}
            </h2>
            <p className={isPresentation ? 'text-xl text-slate-700 leading-relaxed' : 'text-base text-slate-700 leading-relaxed'}>
              {current.hint}
            </p>
            {!isRelicMode && (
              <div className="flex gap-1.5 pb-1">
                <button
                  type="button"
                  onClick={() => {
                    setScopePack('vietnam');
                    setTargetIdx(0);
                    setAttempt(null);
                    setShowHintZone(false);
                  }}
                  className={`flex-1 min-h-[40px] px-3 py-1.5 rounded-xl text-[14px] font-semibold border ${
                    scopePack === 'vietnam'
                      ? 'bg-[#142644] text-white border-[#142644]'
                      : 'bg-[#FAF8F4] text-[#142644] border-stone-200'
                  }`}
                >
                  Việt Nam & Biển Đông
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setScopePack('world');
                    setTargetIdx(0);
                    setAttempt(null);
                    setShowHintZone(false);
                  }}
                  className={`flex-1 min-h-[40px] px-3 py-1.5 rounded-xl text-[14px] font-semibold border flex items-center justify-center gap-1.5 ${
                    scopePack === 'world'
                      ? 'bg-[#142644] text-white border-[#142644]'
                      : 'bg-[#FAF8F4] text-[#142644] border-stone-200'
                  }`}
                >
                  <Globe2 className="w-4 h-4" />
                  Thế giới & Khu vực
                </button>
              </div>
            )}
            <p className="text-sm text-slate-500 pt-2 border-t border-stone-100">
              {scopePack === 'world' && !isRelicMode
                ? 'Nhấn trực tiếp vào vị trí tương ứng trên bản đồ thế giới bên phải để ghim tọa độ.'
                : 'Nhấn trực tiếp vào vị trí tương ứng trên bản đồ Việt Nam & Biển Đông bên phải để ghim tọa độ.'}
            </p>
          </div>

          {/* Feedback Card */}
          {attempt && (
            <div
              className={`rounded-2xl border-2 p-5 space-y-2 hs-pop ${
attempt.status === 'exact'
? 'bg-emerald-50 border-[#22C55E]'
: attempt.status === 'close'
? 'bg-amber-50 border-[#B28A43]'
: 'bg-red-50 border-[#EF4444]'
}`}
            >
              <div className="flex items-center gap-2 font-bold text-lg text-[#142644]">
                {attempt.pts > 0 ? (
                  <CheckCircle2 className="w-6 h-6 text-[#22C55E] shrink-0" />
                ) : (
                  <XCircle className="w-6 h-6 text-[#EF4444] shrink-0" />
                )}
                <span>
                  {attempt.status === 'exact'
                    ? 'Định vị chuẩn xác! +20 điểm'
                    : attempt.status === 'close'
                      ? 'Gần đúng khu vực! +10 điểm'
                      : 'Chưa trúng vùng địa danh (0 điểm)'}
                </span>
              </div>
              <p className="text-[15px] text-slate-700 leading-relaxed">{current.explanation}</p>
            </div>
          )}

          {/* Legend & Zoom Controls */}
          <div className="bg-white border border-stone-200 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-[#142644] flex items-center gap-1.5">
                <Compass className="w-4 h-4 text-[#B28A43]" />
                Thu phóng bản đồ ({Math.round(zoom * 100)}%)
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.85, Number((z - 0.2).toFixed(2))))}
                  aria-label="Thu nhỏ bản đồ"
                  className="min-w-[44px] min-h-[44px] rounded-xl border border-stone-300 bg-[#F8F6F0] hover:border-[#142644] flex items-center justify-center cursor-pointer"
                >
                  <ZoomOut className="w-4 h-4 text-[#142644]" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoom(1)}
                  aria-label="Đặt lại tỉ lệ bản đồ"
                  className="min-w-[44px] min-h-[44px] rounded-xl border border-stone-300 bg-[#F8F6F0] hover:border-[#142644] flex items-center justify-center cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4 text-[#142644]" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.2).toFixed(2))))}
                  aria-label="Phóng to bản đồ"
                  className="min-w-[44px] min-h-[44px] rounded-xl border border-stone-300 bg-[#F8F6F0] hover:border-[#142644] flex items-center justify-center cursor-pointer"
                >
                  <ZoomIn className="w-4 h-4 text-[#142644]" />
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-4 text-xs text-slate-600 pt-2 border-t border-stone-100">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-[#e6cf99] border border-[#795C3A]" /> Lãnh thổ Việt Nam
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-[#142644]" /> Vị trí bạn chọn
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-[#22C55E]" /> Tọa độ chuẩn
              </span>
            </div>
          </div>
        </div>

        {/* RIGHT: REAL D3-GEO VIETNAM & EAST SEA MAP */}
        <div className="lg:col-span-7">
          <div className="relative bg-[#cfe4f2] border-2 border-[#795C3A]/35 rounded-2xl overflow-hidden shadow-inner">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              onClick={handleMapClick}
              className="w-full h-auto block select-none cursor-crosshair"
              role="img"
              aria-label="Bản đồ tương tác Việt Nam và Biển Đông"
            >
              <rect width={width} height={height} fill="#cfe4f2" />
              {/* Coordinate graticule */}
              {[0.25, 0.5, 0.75].map((f) => (
                <g key={f}>
                  <line x1={0} y1={height * f} x2={width} y2={height * f} stroke="#a6c6dc" strokeDasharray="4 4" strokeWidth={0.9} />
                  <line x1={width * f} y1={0} x2={width * f} y2={height} stroke="#a6c6dc" strokeDasharray="4 4" strokeWidth={0.9} />
                </g>
              ))}

              {/* TopoJSON landmass */}
              <g>
                {countries.map((feat, idx) => {
                  const isVN = String(feat.id) === '704';
                  const d = pathGen(feat as never) ?? '';
                  return (
                    <path
                      key={String(feat.id ?? idx)}
                      d={d}
                      fill={isVN ? '#e6cf99' : '#ede7db'}
                      stroke={isVN ? '#795C3A' : '#ada494'}
                      strokeWidth={isVN ? 1.8 : 0.8}
                    />
                  );
                })}
              </g>

              {/* Hoàng Sa & Trường Sa (Việt Nam) */}
              {hoangSaPt && (
                <g transform={`translate(${hoangSaPt[0]}, ${hoangSaPt[1]})`}>
                  <circle r={5} fill="#b91c1c" stroke="#ffffff" strokeWidth={1.6} />
                  <circle r={11} fill="none" stroke="#b91c1c" strokeDasharray="2 2" strokeWidth={1.1} />
                  <text x={14} y={4} fontSize={12} fontWeight="bold" fill="#7f1d1d">
                    Hoàng Sa (VN)
                  </text>
                </g>
              )}
              {truongSaPt && (
                <g transform={`translate(${truongSaPt[0]}, ${truongSaPt[1]})`}>
                  <circle r={5} fill="#b91c1c" stroke="#ffffff" strokeWidth={1.6} />
                  <circle r={11} fill="none" stroke="#b91c1c" strokeDasharray="2 2" strokeWidth={1.1} />
                  <text x={14} y={4} fontSize={12} fontWeight="bold" fill="#7f1d1d">
                    Trường Sa (VN)
                  </text>
                </g>
              )}

              {/* Optional Hint Zone Circle */}
              {showHintZone && !attempt && currentTargetPt && (
                <circle
                  cx={currentTargetPt[0]}
                  cy={currentTargetPt[1]}
                  r={72 * zoom}
                  fill="#B28A43"
                  fillOpacity={0.18}
                  stroke="#B28A43"
                  strokeWidth={2}
                  strokeDasharray="6 5"
                />
              )}

              {/* Attempt Feedback Vector + Pins */}
              {attempt && (
                <g>
                  <line
                    x1={attempt.clickSvg[0]}
                    y1={attempt.clickSvg[1]}
                    x2={attempt.targetSvg[0]}
                    y2={attempt.targetSvg[1]}
                    stroke="#142644"
                    strokeWidth={2}
                    strokeDasharray="5 4"
                  />
                  {/* User click pin */}
                  <circle
                    cx={attempt.clickSvg[0]}
                    cy={attempt.clickSvg[1]}
                    r={7}
                    fill="#142644"
                    stroke="#ffffff"
                    strokeWidth={2}
                  />
                  {/* True target marker */}
                  <circle
                    cx={attempt.targetSvg[0]}
                    cy={attempt.targetSvg[1]}
                    r={18}
                    fill="#22C55E"
                    fillOpacity={0.22}
                    stroke="#22C55E"
                    strokeWidth={2}
                  />
                  <circle
                    cx={attempt.targetSvg[0]}
                    cy={attempt.targetSvg[1]}
                    r={8}
                    fill="#22C55E"
                    stroke="#ffffff"
                    strokeWidth={2.2}
                  />
                  <g transform={`translate(${attempt.targetSvg[0]}, ${attempt.targetSvg[1] - 20})`}>
                    <rect x={-96} y={-22} width={192} height={24} rx={6} fill="#142644" opacity={0.94} />
                    <text textAnchor="middle" y={-6} fontSize={12} fontWeight="bold" fill="#E8CB91">
                      {current.name.slice(0, 26)}
                    </text>
                  </g>
                </g>
              )}

              {/* Compass Rose */}
              <g transform={`translate(${width - 46}, 46)`}>
                <circle r={24} fill="rgba(255,255,255,0.9)" stroke="#142644" strokeWidth={1.4} />
                <polygon points="0,-18 5,0 0,4 -5,0" fill="#142644" />
                <polygon points="0,18 5,0 0,-4 -5,0" fill="#B28A43" />
                <text textAnchor="middle" y={-6} fontSize={10} fontWeight="bold" fill="#ffffff">
                  B
                </text>
              </g>
            </svg>
          </div>
        </div>
      </div>
    </GameHUD>
  );
}
