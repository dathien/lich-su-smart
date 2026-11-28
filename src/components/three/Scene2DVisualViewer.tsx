import { useEffect, useState } from 'react';
import { Check, Compass, Layers, Map as MapIcon, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import type { HistoricalLayer, Lesson3DHotspot, Scene3DConfig, Scene3DKind } from '../../types/history';
import type { LayerVisibilityMap } from '../../engines/historicalLayerManager';

import imgDongSon from '../../assets/images/museum_dong_son_drum_1795784435163.jpg';
import imgGreatWall from '../../assets/images/plate_great_wall_1795791730149.jpg';
import imgGiza from '../../assets/images/plate_giza_pyramids_1795791731644.jpg';
import imgChiLang from '../../assets/images/plate_chi_lang_pass_1795791733680.jpg';
import imgDienBienPhu from '../../assets/images/plate_dien_bien_phu_1795791733887.jpg';
import imgThangLong from '../../assets/images/hero_thang_long_1795784431159.jpg';
import imgWorldCiv from '../../assets/images/hero_world_civilizations_1795784431887.jpg';
import imgVietnamHeritage from '../../assets/images/hero_vietnam_heritage_1795784433993.jpg';
import imgMaritime from '../../assets/images/atlas_maritime_heritage_1795784435313.jpg';

interface Scene2DVisualViewerProps {
  sceneConfig: Scene3DConfig;
  stageIndex: number;
  selectedHotspotId: string | null;
  completedHotspots: string[];
  showLabels: boolean;
  layerVisibility: LayerVisibilityMap;
  highlightedLayerId: string | null;
  onSelectHotspot: (hs: Lesson3DHotspot) => void;
  onSelectLayer?: (layer: HistoricalLayer) => void;
  webglError?: string | null;
}

const PLATE_BY_KIND: Record<Scene3DKind, { src: string; caption: string; isMap: boolean }> = {
  dong_son_drum: { src: imgDongSon, caption: 'Bản ảnh tư liệu mặt & thân trống đồng Đông Sơn (Ngọc Lũ)', isMap: false },
  china_great_wall: { src: imgGreatWall, caption: 'Ảnh tư liệu kiến trúc phân đoạn Trường Thành & Phong hỏa đài thời Minh', isMap: false },
  egypt_giza: { src: imgGiza, caption: 'Ảnh toàn cảnh quần thể Kim tự tháp Khufu – Khafre – Menkaure trên cao nguyên Gi-za', isMap: false },
  chi_lang_sandtable: { src: imgChiLang, caption: 'Ảnh địa hình tự nhiên thung lũng Ải Chi Lăng – vách đá vôi Cai Kinh & sông Thương', isMap: true },
  dien_bien_phu_sandtable: { src: imgDienBienPhu, caption: 'Ảnh địa hình lòng chảo Mường Thanh – sông Nậm Rốm & dãy núi Tây Bắc', isMap: true },
  thang_long_citadel: { src: imgThangLong, caption: 'Bản ảnh minh họa Hoàng thành Thăng Long – trục Đoan Môn & Kính Thiên', isMap: false },
  van_mieu_hanoi: { src: imgVietnamHeritage, caption: 'Bản ảnh di sản kiến trúc truyền thống Việt Nam – Văn Miếu Quốc Tử Giám', isMap: false },
  hue_imperial_city: { src: imgThangLong, caption: 'Bản ảnh kiến trúc cung đình Huế – Ngọ Môn & Lầu Ngũ Phụng', isMap: false },
  my_son_champa: { src: imgVietnamHeritage, caption: 'Bản ảnh di sản đền tháp gạch nung Chăm-pa trong thung lũng Mỹ Sơn', isMap: false },
  co_loa_citadel: { src: imgVietnamHeritage, caption: 'Bản ảnh di tích quy hoạch Cổ Loa – Kinh đô Âu Lạc', isMap: true },
  greece_parthenon: { src: imgWorldCiv, caption: 'Bản ảnh tư liệu kiến trúc cổ điển Hy Lạp – Đền Parthenon', isMap: false },
  mesopotamia_ziggurat: { src: imgWorldCiv, caption: 'Bản ảnh tư liệu kiến trúc văn minh phương Đông cổ đại', isMap: false },
  rome_colosseum: { src: imgWorldCiv, caption: 'Bản ảnh tư liệu kiến trúc La Mã cổ đại', isMap: false },
  india_sanchi: { src: imgWorldCiv, caption: 'Bản ảnh tư liệu kiến trúc Ấn Độ cổ đại', isMap: false },
  industrial_steam_factory: { src: imgWorldCiv, caption: 'Bản ảnh minh họa cuộc Cách mạng công nghiệp & động cơ hơi nước', isMap: false },
  bach_dang_sandtable: { src: imgMaritime, caption: 'Bản ảnh cửa sông biển Bạch Đằng & địa hình thủy triều Đông Bắc', isMap: true },
  ngoc_hoi_dong_da: { src: imgThangLong, caption: 'Bản ảnh địa danh cửa ngõ phía Nam kinh thành Thăng Long (1789)', isMap: true },
  spring_1975_sandtable: { src: imgMaritime, caption: 'Lược đồ dải đất miền Trung – Tây Nguyên – Nam Bộ năm 1975', isMap: true },
  un_asean_exhibition: { src: imgWorldCiv, caption: 'Bản ảnh không gian triển lãm Liên hợp quốc & Cộng đồng ASEAN', isMap: false },
  ho_chi_minh_gallery: { src: imgVietnamHeritage, caption: 'Bản ảnh không gian di sản Chủ tịch Hồ Chí Minh – Khu di tích Phủ Chủ tịch', isMap: false },
};

/** Maps 3D hotspot world [x,y,z] cleanly to normalized [pctX, pctY] over the 2D visual plate */
function computePinPosition(hs: Lesson3DHotspot, idx: number, total: number): { x: number; y: number } {
  const [wx, wy, wz] = hs.position;
  const normX = 50 + Math.max(-34, Math.min(34, wx * 7.2));
  const normY = 52 + Math.max(-28, Math.min(28, wz * 6.5 - (wy - 1.4) * 3.8));
  const spreadX = total > 1 && Math.abs(wx) < 0.35 ? 30 + (idx / Math.max(1, total - 1)) * 40 : normX;
  return {
    x: Math.max(15, Math.min(85, Math.round(spreadX))),
    y: Math.max(20, Math.min(80, Math.round(normY))),
  };
}

/** Stage-Synchronized 2D Interactive Blueprint / Historical Map SVG */
function StageSynced2DSVG({
  sceneConfig,
  stageIndex,
  layerVisibility,
  highlightedLayerId,
  onSelectLayer,
}: {
  sceneConfig: Scene3DConfig;
  stageIndex: number;
  layerVisibility: LayerVisibilityMap;
  highlightedLayerId: string | null;
  onSelectLayer?: (layer: HistoricalLayer) => void;
}) {
  const kind = sceneConfig.kind;
  const layers = sceneConfig.layers ?? [];
  const isLayerOn = (id: string) => layerVisibility[id] !== false;
  const layerOpacity = (id: string) => {
    if (!isLayerOn(id)) return 0;
    if (highlightedLayerId && highlightedLayerId !== id) return 0.22;
    return 1;
  };
  const findLayer = (id: string) => layers.find((l) => l.id === id);

  // 1. SPRING 1975 — FULL 3-STAGE + 5 COLOR-CODED WINGS INTERACTIVE 2D MAP
  if (kind === 'spring_1975_sandtable') {
    const wings: Array<{
      id: string;
      num: number;
      color: string;
      path: string;
      badgeX: number;
      badgeY: number;
      short: string;
    }> = [
      { id: 'wing-1-nw', num: 1, color: '#DC2626', path: 'M 145 145 Q 230 200, 305 258', badgeX: 168, badgeY: 162, short: 'Tây Bắc (QĐ 3)' },
      { id: 'wing-2-n', num: 2, color: '#2563EB', path: 'M 325 95 Q 325 180, 326 248', badgeX: 325, badgeY: 118, short: 'Bắc (QĐ 1)' },
      { id: 'wing-3-e', num: 3, color: '#16A34A', path: 'M 505 215 Q 430 245, 355 268', badgeX: 486, badgeY: 222, short: 'Đông – ĐN (QĐ 2&4)' },
      { id: 'wing-4-sw', num: 4, color: '#EA580C', path: 'M 145 330 Q 225 305, 298 282', badgeX: 170, badgeY: 324, short: 'Tây – TN (Đoàn 232)' },
      { id: 'wing-5-local', num: 5, color: '#7C3AED', path: 'M 380 370 Q 355 335, 336 296', badgeX: 378, badgeY: 356, short: 'Biệt động & Nội đô' },
    ];

    return (
      <svg viewBox="0 0 640 440" className="w-full h-full">
        <defs>
          <marker id="arr-red" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#DC2626" />
          </marker>
          <marker id="arr-blue" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#2563EB" />
          </marker>
          <marker id="arr-green" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#16A34A" />
          </marker>
          <marker id="arr-orange" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#EA580C" />
          </marker>
          <marker id="arr-purple" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#7C3AED" />
          </marker>
        </defs>

        {/* Sea & Coastal Landmass */}
        <rect width="640" height="440" fill="#dbeafe" />
        <path
          d="M 0 0 L 395 0 C 430 65, 470 120, 480 185 C 485 245, 445 315, 375 375 C 320 410, 240 425, 160 440 L 0 440 Z"
          fill="#efe6d0"
          stroke="#9d8b66"
          strokeWidth="2"
        />
        {/* Topographic relief hints */}
        <ellipse cx="220" cy="205" rx="76" ry="52" fill="#dfd1b1" opacity="0.7" />
        <ellipse cx="220" cy="205" rx="45" ry="28" fill="#d3be94" opacity="0.65" />

        {/* Stage 0: Tây Nguyên */}
        {stageIndex === 0 && (
          <g opacity={layerOpacity('layer-75-tay-nguyen')}>
            <circle cx="235" cy="205" r="36" fill="#DC2626" fillOpacity="0.16" stroke="#DC2626" strokeWidth="2.5" strokeDasharray="5 4" />
            <path d="M 110 130 Q 170 165, 224 198" fill="none" stroke="#DC2626" strokeWidth="5.5" markerEnd="url(#arr-red)" />
            <circle cx="235" cy="205" r="9" fill="#DC2626" stroke="#fff" strokeWidth="2" />
            <text x="252" y="200" fontSize="14" fontWeight="700" fill="#991B1B">BUÔN MA THUỘT (10/03/1975)</text>
            <text x="252" y="218" fontSize="12" fontWeight="600" fill="#475569">Đòn điểm huyệt mở màn Tây Nguyên</text>
          </g>
        )}

        {/* Stage 1: Huế – Đà Nẵng */}
        {stageIndex === 1 && (
          <g opacity={layerOpacity('layer-75-hue-danang')}>
            <circle cx="385" cy="98" r="42" fill="#2563EB" fillOpacity="0.14" stroke="#2563EB" strokeWidth="2.5" strokeDasharray="5 4" />
            <path d="M 270 42 Q 335 66, 375 94" fill="none" stroke="#2563EB" strokeWidth="5.5" markerEnd="url(#arr-blue)" />
            <path d="M 385 102 Q 418 135, 435 162" fill="none" stroke="#2563EB" strokeWidth="5" markerEnd="url(#arr-blue)" />
            <circle cx="385" cy="98" r="8" fill="#2563EB" stroke="#fff" strokeWidth="2" />
            <circle cx="442" cy="170" r="8" fill="#2563EB" stroke="#fff" strokeWidth="2" />
            <text x="404" y="94" fontSize="14" fontWeight="700" fill="#1E3A8A">HUẾ (26/03/1975)</text>
            <text x="456" y="175" fontSize="14" fontWeight="700" fill="#1E3A8A">ĐÀ NẴNG (29/03/1975)</text>
          </g>
        )}

        {/* Stage 2: Chiến dịch Hồ Chí Minh — 5 COLOR-CODED WINGS */}
        {stageIndex === 2 && (
          <g>
            {/* Central Target: Sài Gòn – Dinh Độc Lập */}
            <circle cx="326" cy="272" r="34" fill="#16A34A" fillOpacity="0.15" stroke="#15803D" strokeWidth="2.5" />
            <circle cx="326" cy="272" r="10" fill="#DC2626" stroke="#FACC15" strokeWidth="2.5" />
            <text x="242" y="260" fontSize="13" fontWeight="800" fill="#15294B">DINH ĐỘC LẬP</text>
            <text x="242" y="276" fontSize="11.5" fontWeight="700" fill="#B91C1C">11h30 – 30/04/1975</text>

            {wings.map((w) => {
              const op = layerOpacity(w.id);
              if (op === 0) return null;
              const marker =
                w.num === 1
                  ? 'url(#arr-red)'
                  : w.num === 2
                  ? 'url(#arr-blue)'
                  : w.num === 3
                  ? 'url(#arr-green)'
                  : w.num === 4
                  ? 'url(#arr-orange)'
                  : 'url(#arr-purple)';
              const layerObj = findLayer(w.id);
              const isHi = highlightedLayerId === w.id;
              return (
                <g
                  key={w.id}
                  opacity={op}
                  className="cursor-pointer"
                  onClick={() => layerObj && onSelectLayer?.(layerObj)}
                >
                  <path
                    d={w.path}
                    fill="none"
                    stroke={w.color}
                    strokeWidth={isHi ? 7.5 : 5}
                    strokeLinecap="round"
                    markerEnd={marker}
                  />
                  <circle cx={w.badgeX} cy={w.badgeY} r="14" fill={w.color} stroke="#ffffff" strokeWidth="2.5" />
                  <text
                    x={w.badgeX}
                    y={w.badgeY + 5}
                    textAnchor="middle"
                    fontSize="13"
                    fontWeight="800"
                    fill="#ffffff"
                  >
                    {w.num}
                  </text>
                  <rect
                    x={w.badgeX + 17}
                    y={w.badgeY - 12}
                    width={w.short.length * 7.2 + 12}
                    height="23"
                    rx="5"
                    fill="#ffffff"
                    fillOpacity="0.95"
                    stroke={w.color}
                    strokeWidth="1.5"
                  />
                  <text x={w.badgeX + 23} y={w.badgeY + 4} fontSize="11.5" fontWeight="700" fill="#15294B">
                    {w.short}
                  </text>
                </g>
              );
            })}
          </g>
        )}

        {/* Map Header Bar */}
        <rect x="14" y="12" width="612" height="36" rx="8" fill="#15294B" fillOpacity="0.92" />
        <text x="28" y="35" fontSize="13.5" fontWeight="700" fill="#F4D380">
          {stageIndex === 0
            ? 'GĐ 1: CHIẾN DỊCH TÂY NGUYÊN (04 – 24/03/1975) – BUÔN MA THUỘT'
            : stageIndex === 1
            ? 'GĐ 2: CHIẾN DỊCH HUẾ – ĐÀ NẴNG (21 – 29/03/1975)'
            : 'GĐ 3: CHIẾN DỊCH HỒ CHÍ MINH (26 – 30/04/1975) – 5 CÁNH QUÂN PHÂN MÀU'}
        </text>
      </svg>
    );
  }

  // 2. ĐIỆN BIÊN PHỦ — 3-STAGE SECTOR MAP
  if (kind === 'dien_bien_phu_sandtable') {
    return (
      <svg viewBox="0 0 640 440" className="w-full h-full">
        <rect width="640" height="440" fill="#ebe5d5" />
        <g fill="none" stroke="#8a7c5d" strokeWidth="1.3" opacity="0.55">
          {[1, 2, 3].map((k) => (
            <ellipse key={k} cx="320" cy="225" rx={110 + k * 56} ry={75 + k * 38} />
          ))}
        </g>
        {/* Nậm Rốm river */}
        <path d="M 300 40 C 330 140, 275 260, 315 415" fill="none" stroke="#2563EB" strokeWidth="10" opacity="0.55" />
        {/* Airstrip */}
        <rect x="210" y="175" width="38" height="125" rx="3" fill="#64748b" opacity="0.85" />
        <text x="150" y="242" fontSize="12" fontWeight="700" fill="#334155">Sân bay Mường Thanh</text>

        {/* Phase 1 */}
        <g opacity={stageIndex === 0 ? 1 : 0.35}>
          <circle cx="315" cy="95" r="30" fill="#DC2626" fillOpacity="0.22" stroke="#DC2626" strokeWidth="3" />
          <text x="352" y="98" fontSize="13.5" fontWeight="700" fill="#991B1B">ĐỢT 1: Him Lam – Độc Lập (13–17/3)</text>
        </g>
        {/* Phase 2 */}
        <g opacity={stageIndex === 1 ? 1 : 0.35}>
          <circle cx="445" cy="230" r="34" fill="#EA580C" fillOpacity="0.24" stroke="#EA580C" strokeWidth="3" />
          <text x="400" y="280" fontSize="13.5" fontWeight="700" fill="#9A3412">ĐỢT 2: Đồi A1 – C1 (30/3–26/4)</text>
        </g>
        {/* Phase 3 */}
        <g opacity={stageIndex === 2 ? 1 : 0.35}>
          <circle cx="290" cy="235" r="36" fill="#16A34A" fillOpacity="0.25" stroke="#16A34A" strokeWidth="3.5" />
          <text x="205" y="340" fontSize="14" fontWeight="800" fill="#166534">ĐỢT 3: Hầm Đờ Ca-xtơ-ri (07/05/1954)</text>
        </g>
        <rect x="14" y="12" width="612" height="34" rx="8" fill="#15294B" fillOpacity="0.92" />
        <text x="28" y="34" fontSize="13.5" fontWeight="700" fill="#F4D380">
          LƯỢC ĐỒ LÒNG CHẢO ĐIỆN BIÊN PHỦ — ĐỢT {stageIndex + 1}/3
        </text>
      </svg>
    );
  }

  // 3. BẠCH ĐẰNG — HIGH TIDE (STAGE 0) VS EBB TIDE EXPOSING STAKES (STAGE 1)
  if (kind === 'bach_dang_sandtable') {
    const isLowTide = stageIndex >= 1;
    return (
      <svg viewBox="0 0 640 440" className="w-full h-full">
        <rect width="640" height="440" fill={isLowTide ? '#bfdbfe' : '#1d4ed8'} />
        <path d="M 0 0 L 160 0 C 190 120, 150 300, 185 440 L 0 440 Z" fill="#6b8e5a" />
        <path d="M 640 0 L 475 0 C 445 130, 495 290, 455 440 L 640 440 Z" fill="#6b8e5a" />
        {/* Stakes grid */}
        {Array.from({ length: 24 }, (_, i) => {
          const x = 225 + (i % 6) * 38;
          const y = 140 + Math.floor(i / 6) * 48;
          return (
            <circle
              key={i}
              cx={x}
              cy={y}
              r={isLowTide ? 7 : 4}
              fill={isLowTide ? '#78350f' : '#93c5fd'}
              stroke={isLowTide ? '#f59e0b' : 'none'}
              strokeWidth="2"
              opacity={isLowTide ? 1 : 0.4}
            />
          );
        })}
        <rect x="14" y="12" width="612" height="34" rx="8" fill="#15294B" fillOpacity="0.92" />
        <text x="28" y="34" fontSize="13.5" fontWeight="700" fill="#F4D380">
          {isLowTide
            ? 'GIAI ĐOẠN 2: THỦY TRIỀU RÚT — LỘ TOÀN BỘ TRẬN ĐỊA CỌC GỖ LIM BỊT SẮT'
            : 'GIAI ĐOẠN 1: THỦY TRIỀU DÂNG CAO — PHỦ KÍN BÃI CỌC NGẦM BẠCH ĐẰNG'}
        </text>
      </svg>
    );
  }

  // 4. ĐÔNG SƠN DRUM — STAGE HIGHLIGHTED CONCENTRIC BANDS
  if (kind === 'dong_son_drum') {
    return (
      <svg viewBox="0 0 640 440" className="w-full h-full">
        <rect width="640" height="440" fill="#1e2530" />
        <g stroke="#d4af64" fill="none" opacity="0.9">
          {[170, 148, 120, 92, 66, 44].map((r, i) => (
            <circle
              key={r}
              cx="320"
              cy="228"
              r={r}
              strokeWidth={stageIndex === 1 && (i === 0 || i === 5) ? 3.2 : 1.4}
              stroke={stageIndex === 1 && i === 5 ? '#FACC15' : '#d4af64'}
            />
          ))}
          <polygon
            fill={stageIndex === 1 ? '#facc15' : '#c9a154'}
            fillOpacity={stageIndex === 1 ? 0.55 : 0.28}
            strokeWidth="1.8"
            points={Array.from({ length: 28 }, (_, i) => {
              const a = (i * Math.PI) / 14 - Math.PI / 2;
              const r = i % 2 === 0 ? 42 : 18;
              return `${320 + Math.cos(a) * r},${228 + Math.sin(a) * r}`;
            }).join(' ')}
          />
          {Array.from({ length: 18 }, (_, i) => {
            const a = (i / 18) * Math.PI * 2;
            return <circle key={i} cx={320 + Math.cos(a) * 134} cy={228 + Math.sin(a) * 134} r="4" fill="#e6c77f" />;
          })}
        </g>
        <rect x="14" y="12" width="612" height="34" rx="8" fill="#0f172a" fillOpacity="0.88" />
        <text x="28" y="34" fontSize="13.5" fontWeight="700" fill="#F4D380">
          TRỐNG ĐỒNG NGỌC LŨ — GIAI ĐOẠN {stageIndex + 1}/{sceneConfig.stages.length}: {sceneConfig.stages[stageIndex]?.title}
        </text>
      </svg>
    );
  }

  // 5. GIZA — MODERN STEPPED VS ANCIENT WHITE TURA CASING
  if (kind === 'egypt_giza') {
    const ancient = stageIndex >= 1;
    return (
      <svg viewBox="0 0 640 440" className="w-full h-full">
        <rect width="640" height="440" fill="#f3ebd9" />
        <line x1="36" y1="350" x2="604" y2="350" stroke="#8a7248" strokeWidth="2.5" />
        <polygon points="85,350 220,115 355,350" fill={ancient ? '#faf6ec' : '#d4b37e'} stroke="#6f5834" strokeWidth="2" />
        {ancient && <polygon points="203,145 220,115 237,145" fill="#eab308" stroke="#92400e" strokeWidth="1.5" />}
        <polygon points="315,350 430,130 545,350" fill={ancient ? '#faf6ec' : '#cbb082'} stroke="#6f5834" strokeWidth="2" />
        <polygon points="406,176 430,130 454,176" fill={ancient ? '#eab308' : '#f7f2e6'} stroke="#6f5834" strokeWidth="1.5" />
        <polygon points="495,350 550,242 605,350" fill={ancient ? '#faf6ec' : '#c29f6a'} stroke="#6f5834" strokeWidth="2" />
        <rect x="14" y="12" width="612" height="34" rx="8" fill="#15294B" fillOpacity="0.92" />
        <text x="28" y="34" fontSize="13.5" fontWeight="700" fill="#F4D380">
          {ancient
            ? 'PHỤC DỰNG CỔ ĐẠI: ÁO ĐÁ VÔI TRẮNG TURA & ĐỈNH MẠ VÀNG'
            : 'HIỆN TRẠNG NGÀY NAY: MẶT CẮT SO SÁNH KHUFU (146,6M) – KHAFRE – MENKAURE'}
        </text>
      </svg>
    );
  }

  // 6. GENERIC STAGE-SYNCED TOPOGRAPHIC / ARCHITECTURAL BLUEPRINT FOR ALL OTHER SCENES
  const isSandtable = sceneConfig.category === 'su_kien_sa_ban';
  return (
    <svg viewBox="0 0 640 440" className="w-full h-full">
      <rect width="640" height="440" fill={isSandtable ? '#ece8dc' : '#f4f0e6'} />
      {isSandtable ? (
        <>
          <g fill="none" stroke="#8a7c5d" strokeWidth="1.3" opacity="0.6">
            {[1, 2, 3, 4].map((k) => (
              <ellipse key={`w${k}`} cx="115" cy="230" rx={32 * k} ry={52 * k} />
            ))}
            {[1, 2, 3, 4].map((k) => (
              <ellipse key={`e${k}`} cx="525" cy="230" rx={30 * k} ry={48 * k} />
            ))}
          </g>
          <path d="M 320 45 C 360 140, 275 240, 335 330 C 355 370, 315 410, 315 435" fill="none" stroke="#2d748c" strokeWidth="16" opacity="0.72" />
          <path d="M 275 55 C 295 150, 255 250, 295 415" fill="none" stroke={stageIndex === 0 ? '#0D9488' : '#DC2626'} strokeWidth="4.5" strokeDasharray="8 5" />
        </>
      ) : (
        <>
          <g stroke="#294061" strokeWidth="1.2" opacity="0.16">
            {Array.from({ length: 16 }, (_, i) => (
              <line key={`v${i}`} x1={i * 40} y1="0" x2={i * 40} y2="440" />
            ))}
            {Array.from({ length: 11 }, (_, i) => (
              <line key={`h${i}`} x1="0" y1={i * 40} x2="640" y2={i * 40} />
            ))}
          </g>
          <rect x="75" y="90" width="490" height="260" rx="8" fill="none" stroke="#15294B" strokeWidth="2.5" />
          <rect x="145" y="138" width="350" height="164" rx="6" fill="#15294B" fillOpacity="0.06" stroke="#A67C37" strokeWidth="2" strokeDasharray="6 4" />
        </>
      )}
      <rect x="14" y="12" width="612" height="34" rx="8" fill="#15294B" fillOpacity="0.92" />
      <text x="28" y="34" fontSize="13.5" fontWeight="700" fill="#F4D380">
        GĐ {stageIndex + 1}/{sceneConfig.stages.length}: {sceneConfig.stages[stageIndex]?.title ?? sceneConfig.title}
      </text>
    </svg>
  );
}

export function Scene2DVisualViewer({
  sceneConfig,
  stageIndex,
  selectedHotspotId,
  completedHotspots,
  showLabels,
  layerVisibility,
  highlightedLayerId,
  onSelectHotspot,
  onSelectLayer,
  webglError,
}: Scene2DVisualViewerProps) {
  const plate = PLATE_BY_KIND[sceneConfig.kind] ?? {
    src: imgVietnamHeritage,
    caption: sceneConfig.title,
    isMap: false,
  };

  // Default sandtables to interactive stage-synced 2D blueprint map so all color layers are immediately visible
  const [layerMode, setLayerMode] = useState<'plate' | 'blueprint'>(
    plate.isMap ? 'blueprint' : 'plate',
  );
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    setLayerMode(plate.isMap ? 'blueprint' : 'plate');
    setZoom(1);
  }, [sceneConfig.id, plate.isMap]);

  return (
    <div className="relative w-full h-full min-h-[470px] lg:min-h-[600px] bg-[#1b2432] flex flex-col overflow-hidden select-none">
      {webglError && (
        <div className="mx-3 mt-16 mb-1 px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-sm text-amber-900 z-20">
          {webglError}
        </div>
      )}

      {/* Top-right 2D Layer & Zoom Switcher */}
      <div className="absolute top-16 right-3 z-20 flex flex-wrap items-center gap-1.5">
        <div className="bg-white/95 border border-stone-200 rounded-lg p-0.5 flex items-center shadow-sm">
          <button
            type="button"
            onClick={() => setLayerMode('blueprint')}
            className={`px-3 py-1.5 rounded-md text-sm font-semibold flex items-center gap-1.5 transition-colors ${
              layerMode === 'blueprint' ? 'bg-[#15294B] text-white' : 'text-slate-700 hover:bg-stone-100'
            }`}
          >
            {plate.isMap ? <MapIcon className="w-4 h-4" /> : <Compass className="w-4 h-4" />}
            <span>{plate.isMap ? 'Lược đồ tương tác 2D' : 'Bản vẽ mặt cắt 2D'}</span>
          </button>
          <button
            type="button"
            onClick={() => setLayerMode('plate')}
            className={`px-3 py-1.5 rounded-md text-sm font-semibold flex items-center gap-1.5 transition-colors ${
              layerMode === 'plate' ? 'bg-[#15294B] text-white' : 'text-slate-700 hover:bg-stone-100'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Ảnh tư liệu</span>
          </button>
        </div>

        <div className="bg-white/95 border border-stone-200 rounded-lg p-0.5 flex items-center shadow-sm">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(1, Number((z - 0.2).toFixed(1))))}
            className="p-2 text-slate-700 hover:bg-stone-100 rounded-md"
            title="Thu nhỏ"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-sm font-semibold text-slate-700 px-1.5">{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.0, Number((z + 0.2).toFixed(1))))}
            className="p-2 text-slate-700 hover:bg-stone-100 rounded-md"
            title="Phóng to"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          {zoom > 1 && (
            <button
              type="button"
              onClick={() => setZoom(1)}
              className="p-2 text-slate-700 hover:bg-stone-100 rounded-md"
              title="Đặt lại tỉ lệ"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Main Zoomable 2D Visual Canvas with >=44x44px Interactive Hotspot Targets */}
      <div className="flex-1 relative overflow-auto flex items-center justify-center p-4 pt-24 pb-20">
        <div
          className="relative w-full max-w-[840px] aspect-[16/11] rounded-xl overflow-hidden shadow-xl border border-white/15 bg-slate-900 transition-transform duration-200 origin-center"
          style={{ transform: `scale(${zoom})` }}
        >
          {layerMode === 'plate' ? (
            <img
              src={plate.src}
              alt={plate.caption}
              className="w-full h-full object-cover"
              draggable={false}
            />
          ) : (
            <StageSynced2DSVG
              sceneConfig={sceneConfig}
              stageIndex={stageIndex}
              layerVisibility={layerVisibility}
              highlightedLayerId={highlightedLayerId}
              onSelectLayer={onSelectLayer}
            />
          )}

          {/* Subtle bottom caption gradient */}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-transparent px-4 py-3 pointer-events-none">
            <p className="text-sm text-stone-100 font-medium">
              {sceneConfig.stages[stageIndex]?.description ?? plate.caption}
            </p>
          </div>

          {/* Interactive Numbered Hotspot Pins (>= 44x44px ergonomic target) */}
          {sceneConfig.hotspots.map((hs, idx) => {
            const pos = computePinPosition(hs, idx, sceneConfig.hotspots.length);
            const isSelected = hs.id === selectedHotspotId;
            const isExplored = completedHotspots.includes(hs.id);
            const isCurrentStage = hs.stage === undefined || hs.stage === stageIndex;

            return (
              <div
                key={hs.id}
                style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 z-10 flex flex-col items-center transition-opacity ${
                  isCurrentStage ? 'opacity-100' : 'opacity-65 hover:opacity-100'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectHotspot(hs)}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center group"
                  title={hs.title}
                >
                  <span
                    className={`flex items-center justify-center w-9 h-9 rounded-full border-2 font-bold text-sm shadow-lg transition-transform ${
                      isSelected
                        ? 'bg-[#15294B] text-[#F5D68E] border-[#E5C57B] scale-115 ring-4 ring-[#E5C57B]/35'
                        : isExplored
                        ? 'bg-emerald-700 text-white border-emerald-200 group-hover:scale-110'
                        : 'bg-white/95 text-[#15294B] border-[#B4883E] group-hover:scale-110'
                    }`}
                  >
                    {isExplored && !isSelected ? <Check className="w-4 h-4" /> : idx + 1}
                  </span>
                </button>
                {showLabels && (
                  <button
                    type="button"
                    onClick={() => onSelectHotspot(hs)}
                    className={`px-2.5 py-1 rounded-md text-[15px] font-semibold whitespace-nowrap shadow-md border transition-colors ${
                      isSelected
                        ? 'bg-[#15294B] text-white border-[#E5C57B]'
                        : 'bg-white/95 text-[#15294B] border-stone-200 hover:border-[#B4883E]'
                    }`}
                  >
                    {hs.shortLabel}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
