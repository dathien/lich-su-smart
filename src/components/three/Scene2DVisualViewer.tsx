import { useEffect, useMemo, useState } from 'react';
import {
  Compass,
  Image as ImageIcon,
  Info,
  Layers,
} from 'lucide-react';
import type { HistoricalLayer, Scene3DConfig, Lesson3DHotspot } from '../../types/history';
import { getVerifiedSceneAsset, type HistoricalVisualAsset } from '../../data/historicalAssetRegistry';
import type { AnchoredProjectedLabel } from '../../engines/LabelManager';
import { SimulationLabelsOverlay } from './SimulationLabelsOverlay';

interface Scene2DVisualViewerProps {
  sceneConfig: Scene3DConfig;
  stageIndex: number;
  selectedHotspotId: string | null;
  completedHotspots: string[];
  showLabels?: boolean;
  zoom?: number;
  onZoomChange?: (nextZoom: number) => void;
  layerVisibility: Record<string, boolean>;
  highlightedLayerId: string | null;
  onSelectHotspot: (hotspot: Lesson3DHotspot) => void;
  onSelectLayer?: (layer: HistoricalLayer) => void;
  webglError?: string | null;
}

interface Landmark2DAnchor {
  anchorX: number;
  anchorY: number;
  labelX: number;
  labelY: number;
}

/**
 * Curated landmark-accurate 2D anchor & non-overlapping label coordinates (in %)
 * so every discovery label points directly to its real historical feature with a crisp leader line.
 */
const SCENE_2D_ANCHORS: Partial<Record<Scene3DConfig['kind'], Record<string, Landmark2DAnchor>>> = {
  bach_dang_sandtable: {
    'hs-bd-hills': { anchorX: 18, anchorY: 50, labelX: 22, labelY: 31 },
    'hs-bd-stakes': { anchorX: 49, anchorY: 58, labelX: 52, labelY: 36 },
  },
  chi_lang_sandtable: {
    'hs-clg-pass': { anchorX: 50, anchorY: 16, labelX: 50, labelY: 29 },
    'hs-clg-caikinh': { anchorX: 20, anchorY: 48, labelX: 23, labelY: 69 },
    'hs-clg-mayen': { anchorX: 51, anchorY: 60, labelX: 51, labelY: 43 },
  },
  ngoc_hoi_dong_da: {
    'hs-nh-dongda': { anchorX: 52, anchorY: 53, labelX: 52, labelY: 37 },
    'hs-nh-thanglong': { anchorX: 50, anchorY: 16, labelX: 50, labelY: 31 },
  },
  dien_bien_phu_sandtable: {
    'hs-dbp-north': { anchorX: 47, anchorY: 23, labelX: 27, labelY: 19 },
    'hs-dbp-a1': { anchorX: 63, anchorY: 52, labelX: 73, labelY: 34 },
    'hs-dbp-center': { anchorX: 46, anchorY: 52, labelX: 35, labelY: 72 },
  },
  spring_1975_sandtable: {
    'hs-75-tn': { anchorX: 42, anchorY: 48, labelX: 26, labelY: 33 },
    'hs-75-hue': { anchorX: 57, anchorY: 18, labelX: 73, labelY: 24 },
    'hs-75-hcm': { anchorX: 47, anchorY: 76, labelX: 68, labelY: 63 },
  },
  co_loa_citadel: {
    'hs-cl-inner': { anchorX: 50, anchorY: 47, labelX: 50, labelY: 29 },
    'hs-cl-moat': { anchorX: 74, anchorY: 76, labelX: 70, labelY: 60 },
  },
  dong_son_drum: {
    'hs-ds-star': { anchorX: 50, anchorY: 50, labelX: 50, labelY: 27 },
    'hs-ds-tang': { anchorX: 68, anchorY: 54, labelX: 72, labelY: 34 },
    'hs-ds-house': { anchorX: 33, anchorY: 64, labelX: 30, labelY: 44 },
  },
  egypt_giza: {
    'hs-eg-khufu': { anchorX: 50, anchorY: 44, labelX: 28, labelY: 29 },
    'hs-eg-khafre': { anchorX: 50, anchorY: 24, labelX: 72, labelY: 28 },
    'hs-eg-nile': { anchorX: 34, anchorY: 74, labelX: 29, labelY: 56 },
  },
  greece_parthenon: {
    'hs-gr-pediment': { anchorX: 50, anchorY: 24, labelX: 50, labelY: 14 },
    'hs-gr-columns': { anchorX: 64, anchorY: 58, labelX: 72, labelY: 40 },
  },
  china_great_wall: {
    'hs-cn-wall': { anchorX: 30, anchorY: 52, labelX: 28, labelY: 32 },
    'hs-cn-tower': { anchorX: 68, anchorY: 46, labelX: 70, labelY: 28 },
  },
  my_son_champa: {
    'hs-ms-kalan': { anchorX: 50, anchorY: 48, labelX: 50, labelY: 28 },
  },
  thang_long_citadel: {
    'hs-tl-doanmon': { anchorX: 22, anchorY: 54, labelX: 24, labelY: 35 },
    'hs-tl-kinhthien': { anchorX: 52, anchorY: 54, labelX: 54, labelY: 35 },
  },
  van_mieu_hanoi: {
    'hs-vm-khuevan': { anchorX: 30, anchorY: 50, labelX: 28, labelY: 31 },
    'hs-vm-bia': { anchorX: 64, anchorY: 54, labelX: 68, labelY: 35 },
  },
  hue_imperial_city: {
    'hs-hue-nguphung': { anchorX: 50, anchorY: 44, labelX: 50, labelY: 25 },
  },
  industrial_steam_factory: {
    'hs-ind-boiler': { anchorX: 16, anchorY: 48, labelX: 22, labelY: 28 },
    'hs-ind-flywheel': { anchorX: 66, anchorY: 52, labelX: 68, labelY: 31 },
  },
  ho_chi_minh_gallery: {
    'hs-hcm-dec': { anchorX: 28, anchorY: 58, labelX: 27, labelY: 40 },
    'hs-hcm-unesco': { anchorX: 72, anchorY: 58, labelX: 72, labelY: 40 },
  },
  un_asean_exhibition: {
    'hs-un-emblem': { anchorX: 17, anchorY: 35, labelX: 20, labelY: 20 },
    'hs-un-hq': { anchorX: 48, anchorY: 34, labelX: 50, labelY: 20 },
    'hs-un-charter': { anchorX: 82, anchorY: 52, labelX: 77, labelY: 33 },
    'hs-asean-emblem': { anchorX: 16, anchorY: 34, labelX: 21, labelY: 19 },
    'hs-asean-map': { anchorX: 48, anchorY: 38, labelX: 52, labelY: 21 },
    'hs-asean-pillars': { anchorX: 50, anchorY: 78, labelX: 50, labelY: 62 },
    'hs-vn-timeline': { anchorX: 50, anchorY: 32, labelX: 50, labelY: 18 },
    'hs-vn-peacekeeping': { anchorX: 25, anchorY: 70, labelX: 27, labelY: 54 },
    'hs-vn-cooperation': { anchorX: 74, anchorY: 70, labelX: 73, labelY: 54 },
  },
};

function computeHotspot2DAnchor(
  hotspot: Lesson3DHotspot,
  allHotspots: Lesson3DHotspot[],
  sceneKind: Scene3DConfig['kind'],
): Landmark2DAnchor {
  const fixed = SCENE_2D_ANCHORS[sceneKind]?.[hotspot.id];
  if (fixed) return fixed;

  const xs = allHotspots.map((h) => h.position[0]);
  const zs = allHotspots.map((h) => h.position[2]);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minZ = Math.min(...zs);
  const maxZ = Math.max(...zs);
  const spanX = Math.max(2.2, maxX - minX);
  const spanZ = Math.max(2.2, maxZ - minZ);

  const nx = (hotspot.position[0] - minX) / spanX;
  const nz = (hotspot.position[2] - minZ) / spanZ;
  const idx = allHotspots.findIndex((h) => h.id === hotspot.id);

  if (maxX - minX < 0.8 && maxZ - minZ < 0.8) {
    const slots: Landmark2DAnchor[] = [
      { anchorX: 28, anchorY: 46, labelX: 28, labelY: 30 },
      { anchorX: 72, anchorY: 48, labelX: 72, labelY: 32 },
      { anchorX: 50, anchorY: 68, labelX: 50, labelY: 52 },
    ];
    return slots[idx % slots.length];
  }

  const anchorX = Math.round(18 + nx * 64);
  const anchorY = Math.round(28 + nz * 52);
  const labelY = anchorY > 36 ? anchorY - 14 : anchorY + 14;
  return {
    anchorX,
    anchorY,
    labelX: Math.max(18, Math.min(82, anchorX)),
    labelY: Math.max(14, Math.min(86, labelY)),
  };
}

/** Rich, historically accurate, stage-synced 2D Educational Diagrams & Maps for all 20 Scene3DKind scenes */
function StageSynced2DSVG({
  sceneConfig,
  stageIndex,
  visibleLayers,
  highlightedLayerId,
  onSelectLayer,
}: {
  sceneConfig: Scene3DConfig;
  stageIndex: number;
  visibleLayers: Record<string, boolean>;
  highlightedLayerId: string | null;
  onSelectLayer?: (layerId: string) => void;
}) {
  const isLayerOn = (id: string) => visibleLayers[id] !== false;
  const layerOpacity = (id: string) => {
    if (!isLayerOn(id)) return 0;
    if (highlightedLayerId && highlightedLayerId !== id) return 0.28;
    return 1;
  };
  const layerWidth = (id: string, base = 5) =>
    highlightedLayerId === id ? base + 3 : base;

  // ── 1. UN, ASEAN & VIETNAM INTEGRATION 3-ZONE EXHIBITION DIAGRAM ──────────
  if (sceneConfig.kind === 'un_asean_exhibition') {
    const activeZone = Math.max(0, Math.min(2, stageIndex));

    if (activeZone === 0) {
      // KHU 1 – LIÊN HỢP QUỐC
      return (
        <svg viewBox="0 0 920 520" className="w-full h-full bg-[#F8FAFC] select-none">
          <defs>
            <linearGradient id="unHeaderGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#0C4A6E" />
              <stop offset="100%" stopColor="#0284C7" />
            </linearGradient>
          </defs>
          <rect width="920" height="520" fill="#F4F7FA" />
          <rect x="0" y="0" width="920" height="58" fill="url(#unHeaderGrad)" />
          <text x="26" y="28" fill="#FFFFFF" fontSize="18" fontWeight="800">
            KHU 1 – LIÊN HỢP QUỐC (THÀNH LẬP 24/10/1945)
          </text>
          <text x="26" y="47" fill="#BAE6FD" fontSize="12" fontWeight="600">
            Biểu trưng chính thức · Trụ sở New York · Phân biệt Mục tiêu – Nguyên tắc – 6 Cơ quan chính
          </text>

          {/* Left Card: Official UN Emblem Vector */}
          <rect x="24" y="76" width="248" height="248" rx="14" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
          <circle cx="148" cy="176" r="76" fill="#009EDB" stroke="#0369A1" strokeWidth="3" />
          {/* Azimuthal equidistant grid */}
          <g stroke="#FFFFFF" strokeWidth="1.4" fill="none" opacity="0.9">
            <circle cx="148" cy="172" r="14" />
            <circle cx="148" cy="172" r="28" />
            <circle cx="148" cy="172" r="42" />
            <circle cx="148" cy="172" r="54" />
            <line x1="148" y1="118" x2="148" y2="226" />
            <line x1="94" y1="172" x2="202" y2="172" />
            <line x1="110" y1="134" x2="186" y2="210" />
            <line x1="186" y1="134" x2="110" y2="210" />
          </g>
          {/* Stylized polar continents */}
          <g fill="#FFFFFF" opacity="0.96">
            <path d="M 145 154 L 164 146 L 184 158 L 178 176 L 160 174 L 152 162 Z" />
            <path d="M 136 178 L 152 182 L 156 206 L 142 212 L 132 194 Z" />
            <path d="M 112 152 L 136 148 L 138 164 L 116 170 Z" />
            <path d="M 116 184 L 130 190 L 124 214 L 112 204 Z" />
            <path d="M 180 192 L 194 192 L 196 204 L 182 206 Z" />
          </g>
          {/* Olive branches wreath */}
          <path d="M 134 238 C 92 226, 76 184, 92 140" fill="none" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />
          <path d="M 162 238 C 204 226, 220 184, 204 140" fill="none" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />
          <path d="M 136 236 L 160 242 M 160 236 L 136 242" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" />
          <text x="148" y="276" textAnchor="middle" fill="#0F172A" fontSize="13.5" fontWeight="800">
            Biểu trưng chính thức LHQ
          </text>
          <text x="148" y="295" textAnchor="middle" fill="#475569" fontSize="11">
            Bản đồ cực Bắc &amp; hai nhành ô-liu hòa bình
          </text>
          <text x="148" y="311" textAnchor="middle" fill="#0284C7" fontSize="11" fontWeight="700">
            Việt Nam gia nhập: 20/09/1977 (TV thứ 149)
          </text>

          {/* Center Card: UN Headquarters & 6 Principal Organs */}
          <rect x="290" y="76" width="320" height="248" rx="14" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
          <text x="310" y="102" fill="#0C4A6E" fontSize="14" fontWeight="800">
            TRỤ SỞ NEW YORK &amp; 6 CƠ QUAN CHÍNH
          </text>
          {/* Clean architectural silhouette of Secretariat + General Assembly */}
          <g transform="translate(310, 114)">
            <rect x="0" y="0" width="280" height="82" rx="8" fill="#E0F2FE" />
            <rect x="34" y="12" width="44" height="64" fill="#0369A1" stroke="#0C4A6E" strokeWidth="1.5" />
            <g stroke="#BAE6FD" strokeWidth="1">
              <line x1="34" y1="26" x2="78" y2="26" />
              <line x1="34" y1="40" x2="78" y2="40" />
              <line x1="34" y1="54" x2="78" y2="54" />
              <line x1="48" y1="12" x2="48" y2="76" />
              <line x1="63" y1="12" x2="63" y2="76" />
            </g>
            <path d="M 92 76 L 92 46 Q 142 32 192 46 L 192 76 Z" fill="#F8FAFC" stroke="#475569" strokeWidth="1.5" />
            <path d="M 122 40 A 20 14 0 0 1 162 40 Z" fill="#94A3B8" />
            <text x="56" y="80" textAnchor="middle" fill="#0F172A" fontSize="9.5" fontWeight="700">Ban Thư ký</text>
            <text x="142" y="68" textAnchor="middle" fill="#0F172A" fontSize="9.5" fontWeight="700">Hội trường ĐHĐ</text>
            <rect x="206" y="42" width="54" height="34" fill="#CBD5E1" stroke="#475569" strokeWidth="1.2" />
            <text x="233" y="62" textAnchor="middle" fill="#1E293B" fontSize="9">Hội nghị</text>
          </g>
          {/* 6 Organs Grid */}
          {[
            ['1. Đại hội đồng', '2. Hội đồng Bảo an'],
            ['3. HĐ Kinh tế – Xã hội', '4. Tòa án Quốc tế'],
            ['5. Ban Thư ký', '6. Hội đồng Quản thác'],
          ].map((row, rIdx) => (
            <g key={rIdx} transform={`translate(308, ${210 + rIdx * 34})`}>
              <rect x="0" y="0" width="136" height="26" rx="6" fill="#F1F5F9" stroke="#CBD5E1" />
              <text x="8" y="17" fill="#0F172A" fontSize="11" fontWeight="700">{row[0]}</text>
              <rect x="146" y="0" width="138" height="26" rx="6" fill="#F1F5F9" stroke="#CBD5E1" />
              <text x="154" y="17" fill="#0F172A" fontSize="11" fontWeight="700">{row[1]}</text>
            </g>
          ))}

          {/* Right Card: 4 Purposes & 5 Principles (Clear Distinction!) */}
          <rect x="628" y="76" width="268" height="418" rx="14" fill="#FFFFFF" stroke="#0284C7" strokeWidth="1.8" />
          <rect x="628" y="76" width="268" height="36" rx="14" fill="#0369A1" />
          <text x="762" y="99" textAnchor="middle" fill="#FFFFFF" fontSize="13.5" fontWeight="800">
            HIẾN CHƯƠNG LHQ (1945)
          </text>
          <text x="644" y="134" fill="#0C4A6E" fontSize="13" fontWeight="800">A. 4 Mục tiêu cơ bản:</text>
          {[
            '• Duy trì hòa bình & an ninh quốc tế.',
            '• Phát triển quan hệ hữu nghị giữa các dân tộc.',
            '• Hợp tác giải quyết vấn đề kinh tế, xã hội,',
            '  văn hóa, nhân đạo & quyền con người.',
            '• Trung tâm điều hòa hành động quốc tế.',
          ].map((line, i) => (
            <text key={i} x="644" y={155 + i * 19} fill="#334155" fontSize="11.5">{line}</text>
          ))}

          <line x1="644" y1="252" x2="880" y2="252" stroke="#E2E8F0" strokeWidth="1.5" />
          <text x="644" y="274" fill="#0C4A6E" fontSize="13" fontWeight="800">B. 5 Nguyên tắc hoạt động:</text>
          {[
            '1. Bình đẳng chủ quyền các quốc gia.',
            '2. Tôn trọng toàn vẹn lãnh thổ & độc lập.',
            '3. Không can thiệp công việc nội bộ.',
            '4. Giải quyết tranh chấp bằng hòa bình.',
            '5. Chung sống hòa bình & nhất trí giữa',
            '   5 nước Ủy viên thường trực HĐBA (P5).',
          ].map((line, i) => (
            <text key={i} x="644" y={296 + i * 21} fill="#334155" fontSize="11.5">{line}</text>
          ))}
          <rect x="642" y="432" width="240" height="48" rx="8" fill="#E0F2FE" stroke="#7DD3FC" />
          <text x="652" y="451" fill="#0C4A6E" fontSize="11" fontWeight="700">Lưu ý sử học (GDPT 2018):</text>
          <text x="652" y="469" fill="#0369A1" fontSize="10.5">Phân biệt rõ Mục tiêu – Nguyên tắc – 6 Cơ quan.</text>

          {/* Bottom Timeline Strip */}
          <rect x="24" y="340" width="586" height="154" rx="14" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
          <text x="44" y="366" fill="#0C4A6E" fontSize="13.5" fontWeight="800">
            TIẾN TRÌNH HÌNH THÀNH &amp; DẤU MỐC LỊCH SỬ LIÊN HỢP QUỐC
          </text>
          <line x1="56" y1="422" x2="574" y2="422" stroke="#0284C7" strokeWidth="3.5" />
          {[
            { x: 74, yr: '1943–02/1945', desc: 'Hội nghị Tê-hê-ran & I-an-ta' },
            { x: 212, yr: '06/1945', desc: '50 nước kí Hiến chương' },
            { x: 350, yr: '24/10/1945', desc: 'Hiến chương có hiệu lực' },
            { x: 506, yr: '20/09/1977', desc: 'Việt Nam gia nhập LHQ' },
          ].map((m, idx) => (
            <g key={idx}>
              <circle cx={m.x} cy="422" r="9" fill={idx === 3 ? '#DC2626' : '#009EDB'} stroke="#FFFFFF" strokeWidth="2.5" />
              <text x={m.x} y="402" textAnchor="middle" fill={idx === 3 ? '#B91C1C' : '#0C4A6E'} fontSize="12" fontWeight="800">
                {m.yr}
              </text>
              <text x={m.x} y="452" textAnchor="middle" fill="#334155" fontSize="10.5" fontWeight="600">
                {m.desc}
              </text>
            </g>
          ))}
        </svg>
      );
    }

    if (activeZone === 1) {
      // KHU 2 – ASEAN & 3 TRỤ CỘT CỘNG ĐỒNG
      const pillars = [
        {
          id: 'asean-pillar-apsc',
          x: 24,
          color: '#2563EB',
          bg: '#EFF6FF',
          short: 'APSC',
          name: 'Chính trị – An ninh',
          desc: 'Hòa bình, ổn định, luật pháp quốc tế',
        },
        {
          id: 'asean-pillar-aec',
          x: 318,
          color: '#B4883E',
          bg: '#FEF9EC',
          short: 'AEC',
          name: 'Kinh tế ASEAN',
          desc: 'Thị trường chung & sản xuất thống nhất',
        },
        {
          id: 'asean-pillar-ascc',
          x: 612,
          color: '#16A34A',
          bg: '#F0FDF4',
          short: 'ASCC',
          name: 'Văn hóa – Xã hội',
          desc: 'Lấy con người làm trung tâm, bền vững',
        },
      ];

      return (
        <svg viewBox="0 0 920 520" className="w-full h-full bg-[#FAF8F4] select-none">
          <rect width="920" height="520" fill="#F8F7F3" />
          <rect x="0" y="0" width="920" height="58" fill="#1E3A8A" />
          <text x="26" y="28" fill="#FFFFFF" fontSize="18" fontWeight="800">
            KHU 2 – ASEAN (08/08/1967) &amp; CỘNG ĐỒNG ASEAN (31/12/2015)
          </text>
          <text x="26" y="47" fill="#FDE68A" fontSize="12" fontWeight="600">
            Biểu trưng 10 bông lúa · Bản đồ Đông Nam Á · Tiến trình ASEAN 5 → 10 (Việt Nam 28/07/1995) · 3 Trụ cột
          </text>

          {/* Left: Official ASEAN 10-Stalk Emblem */}
          <rect x="24" y="74" width="232" height="236" rx="14" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
          <circle cx="140" cy="166" r="70" fill="#003399" />
          <circle cx="140" cy="166" r="62" fill="#FFFFFF" />
          <circle cx="140" cy="166" r="57" fill="#003399" />
          <circle cx="140" cy="166" r="51" fill="#FFFFFF" />
          <circle cx="140" cy="166" r="47" fill="#DA291C" />
          {/* 10 Bound Golden Rice Stalks */}
          {Array.from({ length: 10 }).map((_, i) => {
            const norm = (i - 4.5) / 4.5;
            const topX = 140 + norm * 25;
            const topY = 132 + Math.abs(norm) * 8;
            const botX = 140 + norm * 15;
            const botY = 200 - Math.abs(norm) * 5;
            return (
              <path
                key={i}
                d={`M ${botX} ${botY} Q ${140 + norm * 6} 174 ${topX} ${topY}`}
                stroke="#FFCC00"
                strokeWidth="2.6"
                fill="none"
                strokeLinecap="round"
              />
            );
          })}
          <rect x="128" y="170" width="24" height="7" fill="#FFCC00" stroke="#B45309" strokeWidth="1" />
          <text x="140" y="258" textAnchor="middle" fill="#0F172A" fontSize="13" fontWeight="800">
            Biểu trưng chính thức ASEAN
          </text>
          <text x="140" y="276" textAnchor="middle" fill="#475569" fontSize="11">
            10 bông lúa vàng gắn kết trong hòa bình
          </text>
          <text x="140" y="294" textAnchor="middle" fill="#1E3A8A" fontSize="11" fontWeight="700">
            Hiến chương ASEAN (2007)
          </text>

          {/* Center-Right: SEA Map + Accession Milestones 5 → 10 */}
          <rect x="272" y="74" width="624" height="236" rx="14" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
          <text x="292" y="98" fill="#1E3A8A" fontSize="13.5" fontWeight="800">
            BẢN ĐỒ ĐÔNG NAM Á &amp; CÁC MỐC MỞ RỘNG THÀNH VIÊN (5 → 10)
          </text>
          {/* Simplified crisp SEA map inset */}
          <g transform="translate(290, 108)">
            <rect x="0" y="0" width="276" height="186" rx="10" fill="#0F3D6E" />
            <polygon points="24,18 62,18 64,74 44,82 22,52" fill="#4D8B6F" stroke="#FFF" strokeWidth="1" />
            <polygon points="64,42 98,48 96,94 72,102 62,72" fill="#5BA37E" stroke="#FFF" strokeWidth="1" />
            <polygon points="84,22 108,28 116,66 96,64" fill="#67AE8B" stroke="#FFF" strokeWidth="1" />
            <polygon points="96,70 118,72 114,96 92,92" fill="#569D7A" stroke="#FFF" strokeWidth="1" />
            {/* Vietnam highlighted */}
            <polygon points="104,16 128,22 126,56 138,80 128,104 116,102 122,76 112,48" fill="#DC2626" stroke="#FEF08A" strokeWidth="1.6" />
            <text x="144" y="64" fill="#FEF08A" fontSize="11" fontWeight="800">Việt Nam (1995)</text>
            <polygon points="80,114 102,120 108,142 92,146" fill="#4F9A76" stroke="#FFF" strokeWidth="1" />
            <circle cx="108" cy="148" r="4.5" fill="#F59E0B" stroke="#FFF" strokeWidth="1" />
            <polygon points="140,116 184,116 188,148 144,150" fill="#4F9A76" stroke="#FFF" strokeWidth="1" />
            <polygon points="62,150 130,170 218,172 228,162 184,180 110,178" fill="#3F8666" stroke="#FFF" strokeWidth="1" />
            <polygon points="204,48 228,54 236,102 212,106" fill="#5BA37E" stroke="#FFF" strokeWidth="1" />
            <text x="12" y="176" fill="#BAE6FD" fontSize="10">Biển Đông · Cầu nối Ấn Độ Dương – TBD</text>
          </g>

          {/* Accession Milestones list */}
          <g transform="translate(582, 110)">
            {[
              { yr: '08/08/1967 (5 nước)', txt: 'In-đô-nê-xi-a, Ma-lai-xi-a, Phi-líp-pin, Xin-ga-po, Thái Lan', hi: false },
              { yr: '1984 (Thành viên 6)', txt: 'Bru-nây Đa-rút-xa-lam gia nhập ASEAN', hi: false },
              { yr: '28/07/1995 (TV thứ 7)', txt: 'VIỆT NAM chính thức gia nhập ASEAN', hi: true },
              { yr: '1997 (TV thứ 8 & 9)', txt: 'Lào và Mi-an-ma gia nhập ASEAN', hi: false },
              { yr: '1999 (Hoàn thiện 10)', txt: 'Cam-pu-chia gia nhập → ASEAN 10 nước', hi: false },
            ].map((row, i) => (
              <g key={i} transform={`translate(0, ${i * 37})`}>
                <rect
                  x="0"
                  y="0"
                  width="298"
                  height="31"
                  rx="7"
                  fill={row.hi ? '#FEF2F2' : '#F8FAFC'}
                  stroke={row.hi ? '#DC2626' : '#CBD5E1'}
                  strokeWidth={row.hi ? 1.8 : 1}
                />
                <text x="10" y="13" fill={row.hi ? '#B91C1C' : '#1E3A8A'} fontSize="10.5" fontWeight="800">
                  {row.yr}
                </text>
                <text x="10" y="26" fill="#334155" fontSize="10" fontWeight={row.hi ? '700' : '500'}>
                  {row.txt}
                </text>
              </g>
            ))}
          </g>

          {/* Bottom: 3 Interactive ASEAN Pillars */}
          <text x="24" y="336" fill="#0F172A" fontSize="13.5" fontWeight="800">
            BA TRỤ CỘT CỘNG ĐỒNG ASEAN (31/12/2015) — Nhấn vào từng trụ cột để xem chi tiết
          </text>
          {pillars.map((p) => {
            const op = layerOpacity(p.id);
            const active = highlightedLayerId === p.id;
            return (
              <g
                key={p.id}
                opacity={op === 0 ? 0.14 : op}
                onClick={() => onSelectLayer?.(p.id)}
                className="cursor-pointer"
              >
                <rect
                  x={p.x}
                  y="348"
                  width="284"
                  height="126"
                  rx="12"
                  fill={p.bg}
                  stroke={p.color}
                  strokeWidth={active ? 3.5 : 2}
                />
                <rect x={p.x} y="348" width="284" height="34" rx="12" fill={p.color} />
                <text x={p.x + 14} y="370" fill="#FFFFFF" fontSize="13.5" fontWeight="800">
                  {p.short} · {p.name}
                </text>
                <text x={p.x + 14} y="408" fill="#1E293B" fontSize="12" fontWeight="700">
                  {p.desc}
                </text>
                <text x={p.x + 14} y="432" fill="#475569" fontSize="11">
                  {p.id === 'asean-pillar-apsc'
                    ? 'Hiệp ước TAC · Giải quyết tranh chấp hòa bình'
                    : p.id === 'asean-pillar-aec'
                      ? 'Lưu chuyển hàng hóa, dịch vụ, đầu tư & vốn'
                      : 'Giáo dục, y tế, môi trường & bản sắc văn hóa'}
                </text>
                <text x={p.x + 14} y="458" fill={p.color} fontSize="10.5" fontWeight="700">
                  {active ? '● Đang làm nổi bật trên mô hình 3D' : 'Nhấn để đối chiếu trên 3D →'}
                </text>
              </g>
            );
          })}
          <text x="24" y="502" fill="#64748B" fontSize="11" fontStyle="italic">
            * Ghi chú: Màu xanh dương (APSC), vàng đồng (AEC) và xanh lá (ASCC) dùng để phân biệt trực quan trên giao diện giáo dục, không phải quy chuẩn màu thương hiệu chính thức của ASEAN.
          </text>
        </svg>
      );
    }

    // KHU 3 – VIỆT NAM VÀ HỘI NHẬP QUỐC TẾ
    return (
      <svg viewBox="0 0 920 520" className="w-full h-full bg-[#FAF8F4] select-none">
        <rect width="920" height="520" fill="#FAF8F4" />
        <rect x="0" y="0" width="920" height="58" fill="#991B1B" />
        <text x="26" y="28" fill="#FFFFFF" fontSize="18" fontWeight="800">
          KHU 3 – VIỆT NAM VÀ HỘI NHẬP QUỐC TẾ (1977 – NAY)
        </text>
        <text x="26" y="47" fill="#FDE68A" fontSize="12" fontWeight="600">
          Đường lối đối ngoại độc lập, tự chủ, hòa bình, hợp tác &amp; phát triển (Bám sát GDPT 2018 &amp; SGK Lịch sử 12)
        </text>

        {/* Top Full-Width Integration Timeline */}
        <rect x="24" y="76" width="872" height="170" rx="14" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
        <text x="44" y="102" fill="#991B1B" fontSize="14" fontWeight="800">
          DÒNG THỜI GIAN CÁC CỘT MỐC HỘI NHẬP QUỐC TẾ TIÊU BIỂU CỦA VIỆT NAM
        </text>
        <line x1="66" y1="166" x2="854" y2="166" stroke="#B91C1C" strokeWidth="4" />
        {[
          { x: 96, yr: '20/09/1977', title: 'Gia nhập LHQ', sub: 'Thành viên thứ 149' },
          { x: 244, yr: '12/1986', title: 'Đổi mới', sub: 'Đa phương hóa đối ngoại' },
          { x: 392, yr: '28/07/1995', title: 'Gia nhập ASEAN', sub: 'Thành viên thứ 7' },
          { x: 540, yr: '1998', title: 'Gia nhập APEC', sub: 'Hội nhập Châu Á – TBD' },
          { x: 688, yr: '11/01/2007', title: 'Gia nhập WTO', sub: 'Thành viên thứ 150' },
          { x: 822, yr: '2014 – nay', title: 'Mũ nồi xanh', sub: 'Gìn giữ hòa bình LHQ' },
        ].map((m, idx) => (
          <g key={idx}>
            <circle cx={m.x} cy="166" r="10" fill={idx === 0 || idx === 2 || idx === 5 ? '#DC2626' : '#15294B'} stroke="#FEF08A" strokeWidth="2.5" />
            <text x={m.x} y="142" textAnchor="middle" fill="#991B1B" fontSize="12" fontWeight="800">{m.yr}</text>
            <text x={m.x} y="196" textAnchor="middle" fill="#0F172A" fontSize="11.5" fontWeight="800">{m.title}</text>
            <text x={m.x} y="214" textAnchor="middle" fill="#475569" fontSize="10.5">{m.sub}</text>
          </g>
        ))}

        {/* Bottom Left: UN Peacekeeping (Mũ nồi xanh) */}
        <rect x="24" y="264" width="424" height="228" rx="14" fill="#EFF6FF" stroke="#0284C7" strokeWidth="1.8" />
        <rect x="24" y="264" width="424" height="38" rx="14" fill="#0284C7" />
        <text x="44" y="288" fill="#FFFFFF" fontSize="13.5" fontWeight="800">
          LỰC LƯỢNG GÌN GIỮ HÒA BÌNH LHQ (MŨ NỒI XANH)
        </text>
        {/* Stylized Blue Beret & Field Hospital badge */}
        <g transform="translate(46, 320)">
          <ellipse cx="44" cy="36" rx="36" ry="22" fill="#009EDB" stroke="#0369A1" strokeWidth="2" />
          <path d="M 12 44 Q 44 54 76 44" fill="none" stroke="#0C4A6E" strokeWidth="4" />
          <circle cx="58" cy="32" r="8" fill="#FFFFFF" />
          <text x="44" y="76" textAnchor="middle" fill="#0C4A6E" fontSize="11" fontWeight="800">Mũ nồi xanh</text>
        </g>
        <g transform="translate(148, 322)">
          <text x="0" y="14" fill="#0F172A" fontSize="12.5" fontWeight="800">Đóng góp nhân đạo quốc tế (từ 2014):</text>
          <text x="0" y="38" fill="#334155" fontSize="11.5">• Triển khai Bệnh viện dã chiến cấp 2 tại Nam Sudan.</text>
          <text x="0" y="60" fill="#334155" fontSize="11.5">• Cử Đội Công binh tham gia phái bộ tại Abyei.</text>
          <text x="0" y="82" fill="#334155" fontSize="11.5">• Cử sĩ quan tham mưu, quan sát viên quân sự.</text>
          <text x="0" y="106" fill="#0369A1" fontSize="11.5" fontWeight="700">→ Lan tỏa hình ảnh Việt Nam yêu chuộng hòa bình.</text>
        </g>

        {/* Bottom Right: Multilateral Contributions */}
        <rect x="468" y="264" width="428" height="228" rx="14" fill="#FFFFFF" stroke="#B91C1C" strokeWidth="1.8" />
        <rect x="468" y="264" width="428" height="38" rx="14" fill="#15294B" />
        <text x="488" y="288" fill="#FDE68A" fontSize="13.5" fontWeight="800">
          VAI TRÒ &amp; ĐÓNG GÓP CỦA VIỆT NAM TẠI LHQ &amp; ASEAN
        </text>
        {[
          { badge: '2 LẦN', text: 'Ủy viên không thường trực Hội đồng Bảo an LHQ (2008–2009; 2020–2021).' },
          { badge: '3 LẦN', text: 'Đảm nhiệm vai trò Chủ tịch ASEAN (1998, 2010, 2020) với nhiều sáng kiến.' },
          { badge: 'NHÂN QUYỀN', text: 'Trúng cử thành viên Hội đồng Nhân quyền LHQ (2014–2016; 2023–2025).' },
          { badge: 'ĐỐI TÁC', text: 'Là bạn, đối tác tin cậy & thành viên có trách nhiệm vì phát triển bền vững.' },
        ].map((item, idx) => (
          <g key={idx} transform={`translate(486, ${318 + idx * 41})`}>
            <rect x="0" y="0" width="84" height="26" rx="6" fill="#FEF2F2" stroke="#FCA5A5" />
            <text x="42" y="17" textAnchor="middle" fill="#991B1B" fontSize="10.5" fontWeight="800">{item.badge}</text>
            <text x="94" y="17" fill="#1E293B" fontSize="11.5" fontWeight="600">{item.text}</text>
          </g>
        ))}
      </svg>
    );
  }

  // ── 2. SPRING 1975 SANDTABLE (3 CAMPAIGNS + 5 COLOR-CODED WINGS) ──────────
  if (sceneConfig.kind === 'spring_1975_sandtable') {
    const showStage0 = stageIndex === 0;
    const showStage1 = stageIndex === 1;
    const showStage2 = stageIndex >= 2;
    return (
      <svg viewBox="0 0 920 520" className="w-full h-full bg-[#EAF2F8] select-none">
        <defs>
          <marker id="arrRed" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#DC2626" />
          </marker>
          <marker id="arrBlue" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#2563EB" />
          </marker>
          <marker id="arrGreen" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#16A34A" />
          </marker>
          <marker id="arrOrange" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#EA580C" />
          </marker>
          <marker id="arrPurple" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#7C3AED" />
          </marker>
        </defs>
        <rect x="0" y="0" width="920" height="520" fill="#CFE4F2" />
        <text x="740" y="210" fill="#2A527A" opacity="0.5" fontSize="22" fontWeight="700" fontStyle="italic">BIỂN ĐÔNG</text>
        <path
          d="M 270 18 L 495 18 L 545 88 L 605 170 L 635 268 L 592 365 L 515 430 L 420 492 L 260 475 L 285 375 L 250 285 L 230 165 Z"
          fill="#E8DFC5"
          stroke="#8C7A5B"
          strokeWidth="3"
        />
        <ellipse cx="375" cy="235" rx="95" ry="72" fill="#D5C093" opacity="0.7" />
        <text x="330" y="215" fill="#5D4B2B" fontSize="13" fontWeight="700">CAO NGUYÊN TÂY NGUYÊN</text>
        <text x="530" y="75" fill="#15294B" fontSize="14" fontWeight="700">Huế (26/3)</text>
        <circle cx="515" cy="70" r="7" fill="#2563EB" />
        <text x="572" y="138" fill="#15294B" fontSize="14" fontWeight="700">Đà Nẵng (29/3)</text>
        <circle cx="556" cy="133" r="7" fill="#2563EB" />
        <text x="275" y="254" fill="#991B1B" fontSize="14" fontWeight="800">Buôn Ma Thuột (10/3)</text>
        <circle cx="385" cy="248" r="8" fill="#DC2626" />

        {isLayerOn('layer-75-tay-nguyen') && (
          <path
            d="M 210 220 Q 290 230 375 246"
            fill="none"
            stroke="#DC2626"
            strokeWidth={layerWidth('layer-75-tay-nguyen', showStage0 ? 6 : 4)}
            opacity={showStage0 ? layerOpacity('layer-75-tay-nguyen') : 0.45}
            markerEnd="url(#arrRed)"
          />
        )}
        {isLayerOn('layer-75-hue-danang') && (
          <path
            d="M 415 55 Q 465 62 508 70 M 516 78 Q 536 105 552 126"
            fill="none"
            stroke="#2563EB"
            strokeWidth={layerWidth('layer-75-hue-danang', showStage1 ? 6 : 4)}
            opacity={showStage1 ? layerOpacity('layer-75-hue-danang') : stageIndex > 1 ? 0.5 : 0.2}
            markerEnd="url(#arrBlue)"
          />
        )}

        <g transform="translate(0, 0)">
          <circle cx="430" cy="395" r="24" fill="#FEF3C7" stroke="#A67C37" strokeWidth="3" />
          <circle cx="430" cy="395" r="9" fill="#B91C1C" />
          <text x="462" y="400" fill="#15294B" fontSize="15" fontWeight="800">DINH ĐỘC LẬP · SÀI GÒN (30/4/1975)</text>
          {showStage2 && (
            <>
              {isLayerOn('wing-1-nw') && (
                <g opacity={layerOpacity('wing-1-nw')} onClick={() => onSelectLayer?.('wing-1-nw')} className="cursor-pointer">
                  <path d="M 300 315 Q 355 345 412 384" fill="none" stroke="#DC2626" strokeWidth={layerWidth('wing-1-nw', 5.5)} markerEnd="url(#arrRed)" />
                  <rect x="195" y="294" width="118" height="24" rx="6" fill="#DC2626" />
                  <text x="204" y="310" fill="#FFF" fontSize="11.5" fontWeight="700">1. Tây Bắc (QĐ3)</text>
                </g>
              )}
              {isLayerOn('wing-2-n') && (
                <g opacity={layerOpacity('wing-2-n')} onClick={() => onSelectLayer?.('wing-2-n')} className="cursor-pointer">
                  <path d="M 435 285 Q 432 332 430 370" fill="none" stroke="#2563EB" strokeWidth={layerWidth('wing-2-n', 5.5)} markerEnd="url(#arrBlue)" />
                  <rect x="382" y="262" width="110" height="24" rx="6" fill="#2563EB" />
                  <text x="392" y="278" fill="#FFF" fontSize="11.5" fontWeight="700">2. Bắc (QĐ1)</text>
                </g>
              )}
              {isLayerOn('wing-3-e') && (
                <g opacity={layerOpacity('wing-3-e')} onClick={() => onSelectLayer?.('wing-3-e')} className="cursor-pointer">
                  <path d="M 565 340 Q 505 365 452 389" fill="none" stroke="#16A34A" strokeWidth={layerWidth('wing-3-e', 5.5)} markerEnd="url(#arrGreen)" />
                  <rect x="556" y="316" width="152" height="24" rx="6" fill="#16A34A" />
                  <text x="565" y="332" fill="#FFF" fontSize="11.5" fontWeight="700">3. Đông – ĐN (QĐ2 &amp; 4)</text>
                </g>
              )}
              {isLayerOn('wing-4-sw') && (
                <g opacity={layerOpacity('wing-4-sw')} onClick={() => onSelectLayer?.('wing-4-sw')} className="cursor-pointer">
                  <path d="M 290 432 Q 355 418 408 402" fill="none" stroke="#EA580C" strokeWidth={layerWidth('wing-4-sw', 5.5)} markerEnd="url(#arrOrange)" />
                  <rect x="134" y="424" width="150" height="24" rx="6" fill="#EA580C" />
                  <text x="142" y="440" fill="#FFF" fontSize="11.5" fontWeight="700">4. Tây – TN (Đoàn 232)</text>
                </g>
              )}
              {isLayerOn('wing-5-local') && (
                <g opacity={layerOpacity('wing-5-local')} onClick={() => onSelectLayer?.('wing-5-local')} className="cursor-pointer">
                  <path d="M 465 462 Q 450 435 438 415" fill="none" stroke="#7C3AED" strokeWidth={layerWidth('wing-5-local', 5)} strokeDasharray="7 4" markerEnd="url(#arrPurple)" />
                  <rect x="448" y="458" width="176" height="24" rx="6" fill="#7C3AED" />
                  <text x="456" y="474" fill="#FFF" fontSize="11.5" fontWeight="700">5. Biệt động &amp; Nội đô</text>
                </g>
              )}
            </>
          )}
        </g>
      </svg>
    );
  }

  // ── 3. ĐIỆN BIÊN PHỦ 1954 ────────────────────────────────────────────────
  if (sceneConfig.kind === 'dien_bien_phu_sandtable') {
    return (
      <svg viewBox="0 0 920 520" className="w-full h-full bg-[#DCE6D5] select-none">
        <defs>
          <marker id="dbpRed" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#DC2626" />
          </marker>
          <marker id="dbpOrange" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#EA580C" />
          </marker>
          <marker id="dbpGreen" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#16A34A" />
          </marker>
        </defs>
        <ellipse cx="460" cy="260" rx="410" ry="230" fill="#B5C6A2" stroke="#7A8F67" strokeWidth="3" />
        <ellipse cx="460" cy="260" rx="285" ry="175" fill="#D2DEC3" stroke="#8CA078" strokeWidth="2" />
        <ellipse cx="460" cy="260" rx="170" ry="125" fill="#EBE2C6" stroke="#B6A57A" strokeWidth="2" />
        <path d="M 435 30 Q 455 155 445 260 Q 430 375 452 490" fill="none" stroke="#4F96C9" strokeWidth="14" opacity="0.85" />
        <rect x="372" y="218" width="44" height="122" rx="4" fill="#7D8590" stroke="#475569" strokeWidth="2" />
        <text x="274" y="286" fill="#15294B" fontSize="13" fontWeight="700">Sân bay Mường Thanh</text>
        <circle cx="430" cy="118" r="14" fill="#FCA5A5" stroke="#B91C1C" strokeWidth="2.5" />
        <text x="454" y="122" fill="#991B1B" fontSize="14" fontWeight="800">Phân khu Bắc (Him Lam – Độc Lập)</text>
        <circle cx="578" cy="268" r="16" fill="#FDBA74" stroke="#C2410C" strokeWidth="2.5" />
        <text x="602" y="273" fill="#9A3412" fontSize="14" fontWeight="800">Đồi A1 – Dãy đồi Đông</text>
        <circle cx="424" cy="272" r="13" fill="#86EFAC" stroke="#15803D" strokeWidth="2.5" />
        <text x="450" y="316" fill="#14532D" fontSize="14" fontWeight="800">Sở chỉ huy Mường Thanh (07/5/1954)</text>
        {isLayerOn('dbp-phase-1') && (
          <path d="M 330 62 Q 385 88 418 112" fill="none" stroke="#DC2626" strokeWidth={layerWidth('dbp-phase-1', stageIndex === 0 ? 6 : 4)} opacity={stageIndex === 0 ? layerOpacity('dbp-phase-1') : 0.45} markerEnd="url(#dbpRed)" />
        )}
        {isLayerOn('dbp-phase-2') && (
          <path d="M 730 220 Q 655 245 596 264" fill="none" stroke="#EA580C" strokeWidth={layerWidth('dbp-phase-2', stageIndex === 1 ? 6 : 4)} opacity={stageIndex >= 1 ? layerOpacity('dbp-phase-2') : 0.25} markerEnd="url(#dbpOrange)" />
        )}
        {isLayerOn('dbp-phase-3') && (
          <path d="M 562 270 Q 496 270 442 272" fill="none" stroke="#16A34A" strokeWidth={layerWidth('dbp-phase-3', stageIndex === 2 ? 6.5 : 4)} opacity={stageIndex >= 2 ? layerOpacity('dbp-phase-3') : 0.2} markerEnd="url(#dbpGreen)" />
        )}
      </svg>
    );
  }

  // ── 4. BẠCH ĐẰNG 938 & 1288 ──────────────────────────────────────────────
  if (sceneConfig.kind === 'bach_dang_sandtable') {
    const isLowTide = stageIndex >= 1;
    return (
      <svg viewBox="0 0 920 520" className="w-full h-full bg-[#D8E7EC] select-none">
        <path d="M 0 0 L 265 0 Q 320 220 250 520 L 0 520 Z" fill="#9BB086" />
        <path d="M 655 0 L 920 0 L 920 520 L 665 520 Q 605 260 655 0 Z" fill="#8FA57C" />
        <rect x="240" y="0" width="440" height="520" fill={isLowTide ? '#5C98B8' : '#2E6C92'} opacity="0.88" />
        <text x="460" y="54" textAnchor="middle" fill="#FFFFFF" fontSize="18" fontWeight="800">
          {isLowTide ? 'PHA 2: THỦY TRIỀU RÚT NHANH — LỘ TRẬN ĐỊA CỌC NGẦM' : 'PHA 1: THỦY TRIỀU DÂNG CAO — CỌC NGẦM CHÌM DƯỚI NƯỚC'}
        </text>
        {Array.from({ length: 24 }).map((_, i) => {
          const col = i % 6;
          const row = Math.floor(i / 6);
          return (
            <circle
              key={i}
              cx={330 + col * 52 + (row % 2) * 18}
              cy={245 + row * 46}
              r={isLowTide ? 9 : 6}
              fill={isLowTide ? '#5A3820' : '#A8D0E6'}
              stroke={isLowTide ? '#E5C57B' : '#FFFFFF'}
              strokeWidth="2"
              opacity={isLowTide ? 1 : 0.45}
            />
          );
        })}
        <text x="85" y="255" fill="#15294B" fontSize="15" fontWeight="800">Bờ Tây (Mai phục)</text>
        <text x="720" y="255" fill="#15294B" fontSize="15" fontWeight="800">Bờ Đông (Núi đá vôi)</text>
      </svg>
    );
  }

  // ── 5. ẢI CHI LĂNG (1427) ────────────────────────────────────────────────
  if (sceneConfig.kind === 'chi_lang_sandtable') {
    return (
      <svg viewBox="0 0 920 520" className="w-full h-full bg-[#DCE6D5] select-none">
        <rect width="920" height="520" fill="#DDE7D5" />
        {/* West Limestone Wall Cai Kinh */}
        <path d="M 0 0 L 340 0 Q 280 260 350 520 L 0 520 Z" fill="#8C997A" stroke="#5A664B" strokeWidth="3" />
        <text x="48" y="245" fill="#1E293B" fontSize="17" fontWeight="800">DÃY NÚI ĐÁ VÔI CAI KINH</text>
        <text x="48" y="268" fill="#334155" fontSize="13">(Vách dựng đứng sườn Tây)</text>
        {/* East Bao Dai range */}
        <path d="M 590 0 L 920 0 L 920 520 L 580 520 Q 645 260 590 0 Z" fill="#9AA889" stroke="#647455" strokeWidth="3" />
        <text x="650" y="245" fill="#1E293B" fontSize="17" fontWeight="800">DÃY NÚI BẢO ĐÀI</text>
        <text x="650" y="268" fill="#334155" fontSize="13">(Khóa chặt sườn Đông)</text>
        {/* Thuong River & Narrow Valley Corridor */}
        <path d="M 485 0 Q 515 180 495 340 Q 478 440 505 520" fill="none" stroke="#3B82F6" strokeWidth="18" opacity="0.65" />
        <path d="M 432 20 Q 445 250 436 490" fill="none" stroke="#0D9488" strokeWidth="6" strokeDasharray="10 6" />
        <rect x="355" y="54" width="210" height="36" rx="8" fill="#15294B" />
        <text x="460" y="77" textAnchor="middle" fill="#FDE68A" fontSize="13.5" fontWeight="800">Cửa ải Quỷ Môn Quan (Bắc)</text>
        <circle cx="465" cy="312" r="24" fill="#FEF3C7" stroke="#D97706" strokeWidth="3.5" />
        <text x="465" y="317" textAnchor="middle" fill="#9A3412" fontSize="12" fontWeight="800">Núi Mã Yên</text>
        {stageIndex >= 1 && (
          <>
            <path d="M 275 290 L 435 310" stroke="#D97706" strokeWidth="6" strokeLinecap="round" />
            <path d="M 645 295 L 495 310" stroke="#2563EB" strokeWidth="6" strokeLinecap="round" />
            <rect x="305" y="372" width="310" height="38" rx="8" fill="#FFFBEB" stroke="#D97706" strokeWidth="2" />
            <text x="460" y="396" textAnchor="middle" fill="#9A3412" fontSize="13" fontWeight="800">
              10/10/1427: Chặn đứng đạo viện binh Liễu Thăng
            </text>
          </>
        )}
      </svg>
    );
  }

  // ── 6. NGỌC HỒI – ĐỐNG ĐA (1789) ─────────────────────────────────────────
  if (sceneConfig.kind === 'ngoc_hoi_dong_da') {
    return (
      <svg viewBox="0 0 920 520" className="w-full h-full bg-[#F2ECE0] select-none">
        <rect width="920" height="520" fill="#F2ECE0" />
        {/* Red River on East */}
        <path d="M 650 0 Q 615 160 660 320 Q 690 420 670 520" fill="none" stroke="#3B82F6" strokeWidth="26" opacity="0.55" />
        <text x="688" y="185" fill="#1D4ED8" fontSize="14" fontWeight="800">SÔNG HỒNG</text>
        {/* Thang Long Citadel (North) */}
        <rect x="355" y="44" width="210" height="66" rx="10" fill="#FEF3C7" stroke="#A67C37" strokeWidth="3" />
        <text x="460" y="72" textAnchor="middle" fill="#15294B" fontSize="15" fontWeight="800">KINH THÀNH THĂNG LONG</text>
        <text x="460" y="94" textAnchor="middle" fill="#B91C1C" fontSize="12" fontWeight="700">Giải phóng trưa Mùng 5 Tết (30/01/1789)</text>

        {/* Dong Da & Ngoc Hoi forts */}
        <circle cx="315" cy="238" r="26" fill="#DBEAFE" stroke="#2563EB" strokeWidth="3" />
        <text x="315" y="242" textAnchor="middle" fill="#1E3A8A" fontSize="12" fontWeight="800">Đống Đa</text>
        <circle cx="485" cy="276" r="28" fill="#FEE2E2" stroke="#DC2626" strokeWidth="3" />
        <text x="485" y="280" textAnchor="middle" fill="#991B1B" fontSize="12" fontWeight="800">Ngọc Hồi</text>
        <circle cx="485" cy="396" r="20" fill="#FEF3C7" stroke="#D97706" strokeWidth="2.5" />
        <text x="485" y="401" textAnchor="middle" fill="#92400E" fontSize="11.5" fontWeight="800">Hà Hồi</text>

        {/* Attack routes */}
        <path d="M 485 486 L 485 418 M 485 374 L 485 306 M 482 248 L 465 114" stroke="#DC2626" strokeWidth="6" strokeDasharray={stageIndex === 0 ? '10 6' : 'none'} />
        <text x="526" y="346" fill="#B91C1C" fontSize="13" fontWeight="800">Đạo 1: Vua Quang Trung</text>
        <path d="M 210 420 Q 260 320 306 264 M 332 214 L 415 114" stroke="#2563EB" strokeWidth="5.5" />
        <text x="112" y="328" fill="#1D4ED8" fontSize="13" fontWeight="800">Đạo 2: Đô đốc Long</text>
        {stageIndex >= 1 && (
          <>
            <path d="M 760 340 Q 725 220 572 95" stroke="#16A34A" strokeWidth="5" strokeDasharray="8 5" />
            <text x="720" y="295" fill="#15803D" fontSize="12.5" fontWeight="800">Cánh chặn phía Đông</text>
          </>
        )}
      </svg>
    );
  }

  // ── 7. TRỐNG ĐỒNG NGỌC LŨ ────────────────────────────────────────────────
  if (sceneConfig.kind === 'dong_son_drum') {
    return (
      <svg viewBox="0 0 920 520" className="w-full h-full bg-[#1C212A] select-none">
        <circle cx="460" cy="260" r="220" fill="#5D4728" stroke="#D5B36A" strokeWidth="5" />
        <circle cx="460" cy="260" r="180" fill="none" stroke="#E5C57B" strokeWidth="2" strokeDasharray="10 6" />
        <circle cx="460" cy="260" r="130" fill="none" stroke="#E5C57B" strokeWidth="2.5" />
        <circle cx="460" cy="260" r="78" fill="#3F311C" stroke="#E5C57B" strokeWidth="2" />
        <circle cx="460" cy="260" r="26" fill="#E5C57B" />
        {Array.from({ length: 14 }).map((_, i) => {
          const a = (i / 14) * Math.PI * 2;
          return (
            <line
              key={i}
              x1={460 + Math.cos(a) * 26}
              y1={260 + Math.sin(a) * 26}
              x2={460 + Math.cos(a) * 74}
              y2={260 + Math.sin(a) * 74}
              stroke="#E5C57B"
              strokeWidth="4"
            />
          );
        })}
        <text x="460" y="42" textAnchor="middle" fill="#E5C57B" fontSize="16" fontWeight="700">
          {stageIndex === 0 ? 'MẶT TRỐNG ĐỒNG NGỌC LŨ — SAO 14 CÁNH & VÀNH CHIM LẠC' : 'CẤU TRÚC MẶT – TANG – LƯNG – CHÂN & 4 QUAI KÉP'}
        </text>
      </svg>
    );
  }

  // ── 8. THÀNH CỔ LOA 3 VÒNG ───────────────────────────────────────────────
  if (sceneConfig.kind === 'co_loa_citadel') {
    return (
      <svg viewBox="0 0 920 520" className="w-full h-full bg-[#EBF2E8] select-none">
        <rect width="920" height="520" fill="#E9F0E5" />
        {/* Hoang Giang river */}
        <path d="M 40 465 Q 440 430 880 470" fill="none" stroke="#3B82F6" strokeWidth="22" opacity="0.6" />
        <text x="460" y="472" textAnchor="middle" fill="#1E3A8A" fontSize="13" fontWeight="800">SÔNG HOÀNG GIANG (Nối hệ thống hào nước)</text>
        {/* Outer, Middle, Inner ramparts */}
        <ellipse cx="460" cy="245" rx="345" ry="178" fill="#D5E3CC" stroke="#6B7F58" strokeWidth="10" />
        <ellipse cx="460" cy="248" rx="232" ry="125" fill="#E5DFC8" stroke="#8C6D46" strokeWidth="9" />
        <rect x="358" y="192" width="204" height="108" rx="6" fill="#FDE68A" stroke="#92400E" strokeWidth="6" />
        <text x="460" y="92" textAnchor="middle" fill="#15294B" fontSize="14.5" fontWeight="800">Thành Ngoại (~8 km) + Hào nước</text>
        <text x="460" y="150" textAnchor="middle" fill="#78350F" fontSize="14" fontWeight="800">Thành Trung (~6,5 km)</text>
        <text x="460" y="242" textAnchor="middle" fill="#7C2D12" fontSize="15" fontWeight="800">THÀNH NỘI (~1,65 km)</text>
        <text x="460" y="264" textAnchor="middle" fill="#78350F" fontSize="12">Khu vực hành chính – cung điện Âu Lạc</text>
        <text x="460" y="34" textAnchor="middle" fill="#15294B" fontSize="17" fontWeight="800">
          SƠ ĐỒ QUY HOẠCH 3 VÒNG THÀNH CỔ LOA (KINH ĐÔ ÂU LẠC – THẾ KỈ III TCN)
        </text>
      </svg>
    );
  }

  // ── 9. KIM TỰ THÁP GI-ZA (MẶT CẮT) ───────────────────────────────────────
  if (sceneConfig.kind === 'egypt_giza') {
    return (
      <svg viewBox="0 0 920 520" className="w-full h-full bg-[#F5EAD3] select-none">
        <polygon points="150,450 460,80 770,450" fill={stageIndex >= 1 ? '#F7F2E4' : '#D5B27A'} stroke="#8C6D46" strokeWidth="4" />
        {stageIndex >= 1 && <polygon points="424,123 460,80 496,123" fill="#E5B94B" />}
        <rect x="425" y="275" width="76" height="44" fill="#5A4528" stroke="#FDE68A" strokeWidth="2.5" />
        <text x="463" y="302" textAnchor="middle" fill="#FFF" fontSize="12" fontWeight="700">Phòng Vua</text>
        <rect x="440" y="345" width="54" height="32" fill="#6B5332" stroke="#FDE68A" strokeWidth="2" />
        <text x="467" y="365" textAnchor="middle" fill="#FFF" fontSize="11">Hoàng hậu</text>
        <line x1="290" y1="300" x2="425" y2="295" stroke="#3F2E1A" strokeWidth="8" />
        <text x="460" y="48" textAnchor="middle" fill="#15294B" fontSize="17" fontWeight="800">
          {stageIndex >= 1 ? 'PHỤC DỰNG ÁO ĐÁ VÔI TRẮNG TURA & ĐỈNH VÀNG (CỔ ĐẠI)' : 'BẢN VẼ MẶT CẮT ĐẠI KIM TỰ THÁP KHUFU (CAO 146,6 M)'}
        </text>
      </svg>
    );
  }

  // ── 10. ĐỀN PARTHENON (HY LẠP CỔ ĐẠI) ────────────────────────────────────
  if (sceneConfig.kind === 'greece_parthenon') {
    return (
      <svg viewBox="0 0 920 520" className="w-full h-full bg-[#F4F2EC] select-none">
        <rect width="920" height="520" fill="#F4F2EC" />
        <text x="460" y="40" textAnchor="middle" fill="#15294B" fontSize="17" fontWeight="800">
          BẢN VẼ MẶT ĐỨNG KIẾN TRÚC ĐỀN PARTHENON (THỨC CỘT ĐÔ-RÍCH · 447–432 TCN)
        </text>
        {/* Triangular Pediment */}
        <polygon points="150,155 460,72 770,155" fill="#E8E3D8" stroke="#64748B" strokeWidth="3" />
        <text x="460" y="132" textAnchor="middle" fill="#15294B" fontSize="13.5" fontWeight="700">Tam giác hồi (Pediment)</text>
        {/* Entablature + Triglyphs */}
        <rect x="165" y="155" width="590" height="44" fill="#DCD6C8" stroke="#64748B" strokeWidth="2.5" />
        {Array.from({ length: 11 }).map((_, i) => (
          <rect key={i} x={188 + i * 52} y="160" width="16" height="34" fill="#94A3B8" />
        ))}
        {/* 8 Front Doric Columns */}
        {Array.from({ length: 8 }).map((_, i) => {
          const cx = 192 + i * 76;
          return (
            <g key={i}>
              <rect x={cx - 18} y="199" width="36" height="12" fill="#CBD5E1" stroke="#475569" />
              <rect x={cx - 13} y="211" width="26" height="186" fill="#FAF8F4" stroke="#475569" strokeWidth="2" />
              <line x1={cx - 5} y1="213" x2={cx - 5} y2="395" stroke="#CBD5E1" strokeWidth="1.5" />
              <line x1={cx + 5} y1="213" x2={cx + 5} y2="395" stroke="#CBD5E1" strokeWidth="1.5" />
            </g>
          );
        })}
        {/* 3-Step Stylobate */}
        <rect x="148" y="397" width="624" height="18" fill="#E2DDD2" stroke="#64748B" strokeWidth="2" />
        <rect x="132" y="415" width="656" height="18" fill="#D5CFC3" stroke="#64748B" strokeWidth="2" />
        <rect x="116" y="433" width="688" height="20" fill="#C8C1B4" stroke="#64748B" strokeWidth="2" />
        <text x="460" y="482" textAnchor="middle" fill="#475569" fontSize="13" fontWeight="700">
          8 cột mặt tiền × 17 cột dọc (46 cột chu vi) · Tỉ lệ vàng &amp; hiệu chỉnh quang học (Entasis)
        </text>
      </svg>
    );
  }

  // ── 11. MÁY HƠI NƯỚC JAMES WATT (CMCN LẦN 1 & 2) ─────────────────────────
  if (sceneConfig.kind === 'industrial_steam_factory') {
    return (
      <svg viewBox="0 0 920 520" className="w-full h-full bg-[#FAF6EE] select-none">
        <rect width="920" height="520" fill="#FAF6EE" />
        <text x="460" y="38" textAnchor="middle" fill="#15294B" fontSize="17" fontWeight="800">
          SƠ ĐỒ NGUYÊN LÍ ĐỘNG CƠ HƠI NƯỚC JAMES WATT (1784) &amp; DÂY CHUYỀN CƠ KHÍ
        </text>
        {/* 1. Furnace + Boiler */}
        <rect x="52" y="280" width="175" height="110" rx="8" fill="#B45309" stroke="#78350F" strokeWidth="3" />
        <rect x="108" y="325" width="64" height="55" rx="6" fill="#F97316" />
        <text x="140" y="308" textAnchor="middle" fill="#FFF" fontSize="12.5" fontWeight="800">1. Lò đốt than đá</text>
        <rect x="64" y="185" width="150" height="88" rx="34" fill="#D97706" stroke="#78350F" strokeWidth="3" />
        <text x="139" y="234" textAnchor="middle" fill="#FFF" fontSize="13" fontWeight="800">Nồi hơi áp suất</text>
        {/* Steam Pipe */}
        <path d="M 140 185 L 140 135 L 315 135 L 315 190" fill="none" stroke="#92400E" strokeWidth="12" />
        {/* 2. Steam Cylinder + Piston */}
        <rect x="275" y="190" width="84" height="175" rx="6" fill="#475569" stroke="#1E293B" strokeWidth="3" />
        <rect x="285" y="250" width="64" height="22" fill="#E5C57B" />
        <line x1="317" y1="110" x2="317" y2="250" stroke="#94A3B8" strokeWidth="8" />
        <text x="317" y="392" textAnchor="middle" fill="#1E293B" fontSize="13" fontWeight="800">2. Xi-lanh &amp; Pít-tông</text>
        {/* 3. Overhead Walking Beam */}
        <rect x="448" y="110" width="24" height="260" fill="#334155" />
        <line x1="305" y1="108" x2="615" y2="124" stroke="#1E293B" strokeWidth="18" strokeLinecap="round" />
        <circle cx="460" cy="116" r="14" fill="#D97706" />
        <text x="460" y="84" textAnchor="middle" fill="#15294B" fontSize="13" fontWeight="800">3. Đòn bẩy truyền lực</text>
        {/* 4. Spoked Flywheel */}
        <line x1="605" y1="124" x2="605" y2="270" stroke="#94A3B8" strokeWidth="8" />
        <circle cx="605" cy="270" r="95" fill="none" stroke="#1E293B" strokeWidth="16" />
        <circle cx="605" cy="270" r="18" fill="#D97706" />
        {[0, 30, 60, 90, 120, 150].map((deg) => (
          <line
            key={deg}
            x1={605 - Math.cos((deg * Math.PI) / 180) * 90}
            y1={270 - Math.sin((deg * Math.PI) / 180) * 90}
            x2={605 + Math.cos((deg * Math.PI) / 180) * 90}
            y2={270 + Math.sin((deg * Math.PI) / 180) * 90}
            stroke="#334155"
            strokeWidth="6"
          />
        ))}
        <text x="605" y="395" textAnchor="middle" fill="#1E293B" fontSize="13" fontWeight="800">4. Tay quay &amp; Bánh đà</text>
        {/* 5. Mechanical Textile Loom */}
        <rect x="748" y="215" width="128" height="150" rx="8" fill="#92400E" stroke="#451A03" strokeWidth="3" />
        <text x="812" y="294" textAnchor="middle" fill="#FEF3C7" fontSize="13" fontWeight="800">5. Máy dệt cơ khí</text>
        <line x1="696" y1="240" x2="748" y2="255" stroke="#B45309" strokeWidth="5" strokeDasharray="8 4" />
        <rect x="52" y="432" width="824" height="54" rx="10" fill="#15294B" />
        <text x="464" y="464" textAnchor="middle" fill="#FDE68A" fontSize="13.5" fontWeight="700">
          {stageIndex >= 1
            ? 'Giai đoạn 2 (CMCN lần thứ hai): Kết hợp điện khí hóa & dây chuyền sản xuất hàng loạt'
            : 'Chu trình chuyển hóa: Nhiệt năng (Than đá) → Áp suất hơi nước → Cơ năng quay đều (Động cơ đa năng)'}
        </text>
      </svg>
    );
  }

  // ── 12. KHÔNG GIAN DI SẢN CHỦ TỊCH HỒ CHÍ MINH ──────────────────────────
  if (sceneConfig.kind === 'ho_chi_minh_gallery') {
    return (
      <svg viewBox="0 0 920 520" className="w-full h-full bg-[#FAF8F4] select-none">
        <rect width="920" height="520" fill="#FAF8F4" />
        <rect x="0" y="0" width="920" height="56" fill="#7C2D12" />
        <text x="26" y="35" fill="#FEF3C7" fontSize="17" fontWeight="800">
          SƠ ĐỒ HÀNH TRÌNH CỨU NƯỚC &amp; KHÔNG GIAN DI SẢN CHỦ TỊCH HỒ CHÍ MINH
        </text>
        {/* Timeline strip */}
        <line x1="62" y1="138" x2="858" y2="138" stroke="#A67C37" strokeWidth="4" />
        {[
          { x: 96, yr: '05/06/1911', lbl: 'Bến Nhà Rồng', sub: 'Ra đi tìm đường cứu nước' },
          { x: 244, yr: '07/1920', lbl: 'Luận cương Lê-nin', sub: 'Tìm thấy con đường cứu nước' },
          { x: 392, yr: '02/1930', lbl: 'Thành lập Đảng', sub: 'Đảng Cộng sản Việt Nam' },
          { x: 540, yr: '02/09/1945', lbl: 'Quảng trường Ba Đình', sub: 'Tuyên ngôn Độc lập' },
          { x: 688, yr: '1958–1969', lbl: 'Nhà sàn Bác Hồ', sub: 'Sống & làm việc giản dị' },
          { x: 822, yr: '1987', lbl: 'UNESCO tôn vinh', sub: 'Anh hùng GPDT & Danh nhân VH' },
        ].map((m, idx) => (
          <g key={idx}>
            <circle cx={m.x} cy="138" r="9.5" fill={idx === 3 || idx === 5 ? '#B91C1C' : '#15294B'} stroke="#FDE68A" strokeWidth="2.5" />
            <text x={m.x} y="114" textAnchor="middle" fill="#7C2D12" fontSize="12" fontWeight="800">{m.yr}</text>
            <text x={m.x} y="166" textAnchor="middle" fill="#0F172A" fontSize="11.5" fontWeight="800">{m.lbl}</text>
            <text x={m.x} y="183" textAnchor="middle" fill="#475569" fontSize="10">{m.sub}</text>
          </g>
        ))}

        {/* Two Space Cards */}
        <rect x="34" y="220" width="410" height="256" rx="14" fill="#FFFBEB" stroke={stageIndex === 0 ? '#B45309' : '#CBD5E1'} strokeWidth={stageIndex === 0 ? 3 : 1.5} />
        <text x="56" y="252" fill="#7C2D12" fontSize="15" fontWeight="800">1. Nhà sàn Bác Hồ (1958 – 1969)</text>
        <text x="56" y="280" fill="#334155" fontSize="12.5">• Tầng 1: Không gian mở họp Bộ Chính trị, bàn gỗ giản dị.</text>
        <text x="56" y="306" fill="#334155" fontSize="12.5">• Tầng 2: Phòng làm việc và phòng ngủ mộc mạc bằng gỗ.</text>
        <text x="56" y="332" fill="#334155" fontSize="12.5">• Biểu tượng phong cách sống thanh bạch, gần gũi nhân dân.</text>
        <text x="56" y="366" fill="#92400E" fontSize="12" fontWeight="700">Nối tiếp tinh thần Tuyên ngôn Độc lập (02/09/1945)</text>

        <rect x="476" y="220" width="410" height="256" rx="14" fill="#F0FDF4" stroke={stageIndex >= 1 ? '#15803D' : '#CBD5E1'} strokeWidth={stageIndex >= 1 ? 3 : 1.5} />
        <text x="498" y="252" fill="#14532D" fontSize="15" fontWeight="800">2. Ao cá, Vườn xoài &amp; Nghị quyết UNESCO (1987)</text>
        <text x="498" y="280" fill="#334155" fontSize="12.5">• Ao cá, đường xoài thể hiện nếp sống hài hòa cùng thiên nhiên.</text>
        <text x="498" y="306" fill="#334155" fontSize="12.5">• Đại hội đồng UNESCO khóa 24 (1987) ban hành Nghị quyết 24C/18.65.</text>
        <text x="498" y="332" fill="#334155" fontSize="12.5">• Tôn vinh Anh hùng giải phóng dân tộc và Nhà văn hóa kiệt xuất.</text>
        <text x="498" y="366" fill="#15803D" fontSize="12" fontWeight="700">Sức lan tỏa nhân văn của tư tưởng Hồ Chí Minh với thế giới</text>
      </svg>
    );
  }

  // ── 13. OTHER ARCHITECTURAL / HERITAGE SCENES (Dedicated Structured Blueprints) ─
  const heritageBlueprints: Record<
    string,
    { header: string; subtitle: string; blocks: Array<{ title: string; detail: string; accent: string }> }
  > = {
    thang_long_citadel: {
      header: 'SƠ ĐỒ TRỤC THẦN ĐẠO & ĐỊA TẦNG KHẢO CỔ HOÀNG THÀNH THĂNG LONG',
      subtitle: 'Di sản Thế giới UNESCO (2010) · Liên tục 13 thế kỉ (Đại La → Lý → Trần → Lê → Nguyễn)',
      blocks: [
        { title: '1. Đoan Môn (Cổng phía Nam)', detail: '5 vòm cửa cuốn gạch đá dẫn trực tiếp vào trung tâm Cấm thành.', accent: '#B45309' },
        { title: '2. Nền Điện Kính Thiên', detail: 'Trung tâm quyền lực cao nhất với đôi rồng đá chạm khắc thời Lê sơ (1467).', accent: '#991B1B' },
        { title: '3. Khu khảo cổ 18 Hoàng Diệu', detail: 'Tầng văn hóa dày >4m chồng xếp dấu tích kiến trúc qua các triều đại.', accent: '#15294B' },
      ],
    },
    van_mieu_hanoi: {
      header: 'SƠ ĐỒ 5 KHU KHÔNG GIAN VĂN MIẾU – QUỐC TỬ GIÁM (1070 – 1780)',
      subtitle: 'Trường đại học đầu tiên của Việt Nam · 82 Bia Tiến sĩ Di sản Tư liệu Thế giới UNESCO (2011)',
      blocks: [
        { title: 'Khu 1–2: Văn Miếu Môn & Đại Trung Môn', detail: 'Không gian nhập đạo dẫn tới Khuê Văn Các (xây năm 1805).', accent: '#B91C1C' },
        { title: 'Khu 3: Giếng Thiên Quang & 82 Bia Tiến sĩ', detail: 'Lưu danh 1.304 vị tiến sĩ trên lưng rùa đá – "Hiền tài là nguyên khí quốc gia".', accent: '#15294B' },
        { title: 'Khu 4–5: Điện Đại Thành & Khu Thái Học', detail: 'Nơi thờ Khổng Tử, Chu Văn An và tổ chức giảng dạy Quốc Tử Giám.', accent: '#B45309' },
      ],
    },
    hue_imperial_city: {
      header: 'SƠ ĐỒ KIẾN TRÚC NGỌ MÔN – LẦU NGŨ PHỤNG – ĐIỆN THÁI HÒA (HUẾ)',
      subtitle: 'Quần thể Di tích Cố đô Huế · Di sản Thế giới UNESCO (1993) · Mốc 30/08/1945',
      blocks: [
        { title: '1. Đài thành chữ U & 5 Cửa Ngọ Môn (1833)', detail: 'Cửa chính giữa dành cho Vua; hai cửa bên cho quan văn – võ; hai cửa dịch môn cho binh lính.', accent: '#B45309' },
        { title: '2. Lầu Ngũ Phụng (9 bộ mái lưu li)', detail: 'Mái giữa lợp ngói hoàng lưu li (vàng), hai cánh lợp ngói thanh lưu li (xanh).', accent: '#047857' },
        { title: '3. Mốc lịch sử 30/08/1945', detail: 'Tại Ngọ Môn, vua Bảo Đại thoái vị, chấm dứt chế độ quân chủ ở Việt Nam.', accent: '#991B1B' },
      ],
    },
    my_son_champa: {
      header: 'SƠ ĐỒ CẤU TRÚC ĐỀN THÁP KALAN – THÁNH ĐỊA MỸ SƠN (THẾ KỈ IV – XIII)',
      subtitle: 'Kĩ thuật xây gạch nung mài chập không lộ mạch vữa · Di sản Thế giới UNESCO (1999)',
      blocks: [
        { title: '1. Đế tháp (Bhurloka – Thế giới trần gian)', detail: 'Nền gạch vuông vững chắc chạm khắc hoa văn sóng nước và hình thú.', accent: '#9A3412' },
        { title: '2. Thân tháp (Bhuvarloka – Thế giới tâm linh)', detail: 'Cửa chính hướng Đông đón mặt trời mọc, bên trong đặt bộ tượng Linga – Yoni.', accent: '#B45309' },
        { title: '3. Mái tháp xếp tầng (Svarloka – Đỉnh núi Meru)', detail: 'Thu nhỏ dần theo nhiều tầng tháp giả trang trí tháp góc và chóp đá sa thạch.', accent: '#15294B' },
      ],
    },
    china_great_wall: {
      header: 'SƠ ĐỒ MẶT CẮT TƯỜNG THÀNH & HỆ THỐNG PHONG HỎA ĐÀI VẠN LÝ TRƯỜNG THÀNH',
      subtitle: 'Phòng tuyến biên giới phía Bắc Trung Quốc (Thời Tần → Thời Minh)',
      blocks: [
        { title: '1. Tường thành đá – gạch & Lỗ châu mai', detail: 'Mặt đường rộng cho quân kị cơ động, tường chắn răng cưa bảo vệ mặt ngoài.', accent: '#475569' },
        { title: '2. Địch lâu & Kho dự trữ 2 tầng', detail: 'Trạm gác đóng quân bố trí dọc các đỉnh núi cao chiến lược.', accent: '#15294B' },
        { title: '3. Phong hỏa đài truyền tin', detail: 'Truyền báo tin cấp tốc bằng cột khói ban ngày và ngọn lửa ban đêm.', accent: '#C2410C' },
      ],
    },
    rome_colosseum: {
      header: 'BẢN VẼ MẶT CẮT ĐẤU TRƯỜNG LA MÃ (COLOSSEUM · 72 – 80 SCN)',
      subtitle: 'Kĩ thuật vòm cuốn bán nguyệt, bê tông La Mã và sức chứa hơn 50.000 khán giả',
      blocks: [
        { title: '1. Mặt đứng 4 tầng vòm cuốn', detail: 'Kết hợp 3 thức cột cổ điển: Doric (tầng 1), Ionic (tầng 2), Corinthian (tầng 3).', accent: '#B45309' },
        { title: '2. Khán đài hình elip (Cavea)', detail: '80 cửa ra vào (Vomitoria) phân luồng hàng vạn khán giả nhanh chóng.', accent: '#15294B' },
        { title: '3. Hầm ngầm Hypogeum', detail: 'Hệ thống hành lang và tời gỗ dưới sàn đấu phục vụ tổ chức biểu diễn.', accent: '#475569' },
      ],
    },
    india_sanchi: {
      header: 'BẢN VẼ MẶT CẮT ĐẠI BẢO THÁP SANCHI (ẤN ĐỘ CỔ ĐẠI · TK III TCN)',
      subtitle: 'Công trình kiến trúc Phật giáo tiêu biểu thời Hoàng đế A-sô-ca (Maurya)',
      blocks: [
        { title: '1. Vòm bán cầu Anda & Bệ Medhi', detail: 'Biểu trưng vòm trời vũ trụ bao bọc xá lợi thiêng liêng và lối đi kinh hành.', accent: '#B45309' },
        { title: '2. Đỉnh Harmika & Lọng 3 tầng Chattra', detail: 'Tượng trưng cho Tam Bảo trong triết lí Phật giáo Ấn Độ cổ đại.', accent: '#991B1B' },
        { title: '3. Bốn cổng đá Torana', detail: 'Chạm khắc tinh xảo các tích truyện Phật giáo theo 4 hướng Đông – Tây – Nam – Bắc.', accent: '#15294B' },
      ],
    },
    mesopotamia_ziggurat: {
      header: 'BẢN VẼ MẶT CẮT ĐỀN THÁP ZIGGURAT THÀNH BANG UR (LƯỠNG HÀ · ~2100 TCN)',
      subtitle: 'Kiến trúc gạch mộc phơi nắng bậc thang đặc trưng của văn minh Lưỡng Hà',
      blocks: [
        { title: '1. Ba tầng khối gạch bậc thang', detail: 'Lõi gạch mộc phơi nắng bọc ngoài bằng gạch nung chống lũ lụt hai sông Ti-gơ-rơ & Ơ-phơ-rát.', accent: '#B45309' },
        { title: '2. Ba cầu thang dốc hội tụ', detail: 'Dẫn các đoàn rước nghi lễ từ sân thành bang lên tầng trên cùng.', accent: '#15294B' },
        { title: '3. Đền thờ thần Mặt Trăng Nanna', detail: 'Đặt trên đỉnh cao nhất, vừa là trung tâm tôn giáo vừa là đài quan sát thiên văn.', accent: '#0369A1' },
      ],
    },
  };

  const bp = heritageBlueprints[sceneConfig.kind];
  return (
    <svg viewBox="0 0 920 520" className="w-full h-full bg-[#FAF8F4] select-none">
      <rect width="920" height="520" fill="#FAF8F4" />
      <rect x="0" y="0" width="920" height="66" fill="#15294B" />
      <text x="28" y="31" fill="#FFFFFF" fontSize="16.5" fontWeight="800">
        {bp?.header ?? sceneConfig.title.toUpperCase()}
      </text>
      <text x="28" y="52" fill="#E5C57B" fontSize="12" fontWeight="600">
        {bp?.subtitle ?? sceneConfig.subtitle}
      </text>

      {(bp?.blocks ?? []).map((b, idx) => (
        <g key={idx} transform={`translate(${28 + idx * 296}, 102)`}>
          <rect
            x="0"
            y="0"
            width="276"
            height="270"
            rx="14"
            fill="#FFFFFF"
            stroke={idx === stageIndex ? b.accent : '#CBD5E1'}
            strokeWidth={idx === stageIndex ? 3 : 1.5}
          />
          <rect x="0" y="0" width="276" height="44" rx="14" fill={b.accent} />
          <text x="14" y="27" fill="#FFFFFF" fontSize="12.5" fontWeight="800">{b.title}</text>
          <foreignObject x="16" y="60" width="244" height="190">
            <div className="text-[14px] text-slate-700 leading-relaxed font-medium">
              {b.detail}
            </div>
          </foreignObject>
        </g>
      ))}

      <rect x="28" y="402" width="864" height="84" rx="12" fill="#F1F5F9" stroke="#CBD5E1" />
      <text x="48" y="430" fill="#15294B" fontSize="13.5" fontWeight="800">
        Giai đoạn đang chọn: {sceneConfig.stages[stageIndex]?.title ?? sceneConfig.title}
      </text>
      <text x="48" y="458" fill="#475569" fontSize="12.5">
        {sceneConfig.stages[stageIndex]?.description ?? sceneConfig.objective}
      </text>
    </svg>
  );
}

export function Scene2DVisualViewer({
  sceneConfig,
  stageIndex,
  selectedHotspotId,
  completedHotspots,
  showLabels = true,
  zoom: controlledZoom,
  onZoomChange,
  layerVisibility,
  highlightedLayerId,
  onSelectHotspot,
  onSelectLayer,
  webglError,
}: Scene2DVisualViewerProps) {
  const asset: HistoricalVisualAsset = useMemo(
    () => getVerifiedSceneAsset(sceneConfig.kind),
    [sceneConfig.kind],
  );

  const hasVerifiedPlate = Boolean(asset.imageSrc);
  const [viewMode, setViewMode] = useState<'diagram' | 'plate'>(
    hasVerifiedPlate ? asset.defaultViewMode : 'diagram',
  );
  const [internalZoom, setInternalZoom] = useState<number>(1);
  const zoom = controlledZoom ?? internalZoom;

  useEffect(() => {
    setViewMode(asset.imageSrc ? asset.defaultViewMode : 'diagram');
    if (onZoomChange) {
      onZoomChange(1);
    } else {
      setInternalZoom(1);
    }
  }, [sceneConfig.id, asset.imageSrc, asset.defaultViewMode]);

  // Strict Stage/Zone Scoping: Only display hotspots belonging to the active stage/zone
  const activeStageHotspots = useMemo(() => {
    const filtered = sceneConfig.hotspots.filter(
      (hs) => hs.stage === undefined || hs.stage === stageIndex,
    );
    return filtered.length > 0 ? filtered : sceneConfig.hotspots;
  }, [sceneConfig.hotspots, stageIndex]);

  const projected2DLabels: AnchoredProjectedLabel[] = useMemo(
    () =>
      activeStageHotspots.map((hs, idx) => {
        const anchor = computeHotspot2DAnchor(hs, activeStageHotspots, sceneConfig.kind);
        const dist = Math.hypot(anchor.labelX - anchor.anchorX, anchor.labelY - anchor.anchorY);
        return {
          id: hs.id,
          index: idx + 1,
          text: hs.shortLabel.normalize('NFC'),
          anchorX: anchor.anchorX,
          anchorY: anchor.anchorY,
          labelX: anchor.labelX,
          labelY: anchor.labelY,
          visible: true,
          isSelected: selectedHotspotId === hs.id,
          isExplored: completedHotspots.includes(hs.id),
          isOccluded: false,
          needsLeaderLine: dist > 4,
        };
      }),
    [activeStageHotspots, sceneConfig.kind, selectedHotspotId, completedHotspots],
  );

  const handleSelectLayerById = (layerId: string) => {
    const found = sceneConfig.layers?.find((l) => l.id === layerId);
    if (found) onSelectLayer?.(found);
  };

  const activeStage = sceneConfig.stages[stageIndex];
  const captionText =
    asset.stageCaptions?.[stageIndex] ?? activeStage?.description ?? asset.description;

  return (
    <div className="relative w-full h-full bg-[#1C212A] flex flex-col">
      {webglError && (
        <div className="px-4 py-2.5 bg-amber-950/90 text-amber-100 text-[15px] border-b border-amber-700/60">
          {webglError}
        </div>
      )}

      {/* Clean Resource Sub-Bar (Standardized Vietnamese resource labels, zero redundant 2D/3D) */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 bg-[#15294B] text-white border-b border-white/10">
        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="inline-flex items-center gap-1.5 text-[15px] font-bold text-[#E5C57B]">
            <Compass className="w-4 h-4 shrink-0" />
            {asset.resourceCategoryLabel}
          </span>
          <span className="text-white/35">·</span>
          <span className="text-[15px] text-slate-100 font-medium">
            {activeStage?.yearLabel ?? asset.historicalPeriod}
          </span>
          {zoom > 1 && (
            <span className="text-sm font-bold text-[#E5C57B] bg-white/10 px-2.5 py-0.5 rounded-md tabular-nums">
              {Math.round(zoom * 100)}%
            </span>
          )}
        </div>

        {hasVerifiedPlate && (
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setViewMode('diagram')}
              className={`min-h-[44px] px-3.5 py-2 rounded-lg text-[15px] font-semibold flex items-center gap-1.5 transition-colors ${
                viewMode === 'diagram'
                  ? 'bg-[#E5C57B] text-[#15294B]'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              <Layers className="w-4 h-4 shrink-0" />
              {asset.diagramTabLabel}
            </button>
            <button
              type="button"
              onClick={() => setViewMode('plate')}
              className={`min-h-[44px] px-3.5 py-2 rounded-lg text-[15px] font-semibold flex items-center gap-1.5 transition-colors ${
                viewMode === 'plate'
                  ? 'bg-[#E5C57B] text-[#15294B]'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              <ImageIcon className="w-4 h-4 shrink-0" />
              {asset.plateTabLabel ?? asset.assetTypeLabel}
            </button>
          </div>
        )}
      </div>

      {/* Main Zoomable 2D Canvas (Labels stay anchored inside zoomed frame) */}
      <div className="relative flex-1 overflow-auto flex items-center justify-center p-2 bg-[#161B24]">
        <div
          className="relative w-full h-full min-h-[380px] transition-transform duration-200 origin-center rounded-xl overflow-hidden shadow-lg border border-white/10"
          style={{ transform: `scale(${zoom})` }}
        >
          {viewMode === 'plate' && hasVerifiedPlate && asset.imageSrc ? (
            <img
              src={asset.imageSrc}
              alt={asset.imageAlt ?? sceneConfig.title}
              className="w-full h-full object-cover select-none"
              draggable={false}
            />
          ) : (
            <StageSynced2DSVG
              sceneConfig={sceneConfig}
              stageIndex={stageIndex}
              visibleLayers={layerVisibility}
              highlightedLayerId={highlightedLayerId}
              onSelectLayer={handleSelectLayerById}
            />
          )}

          {/* Subtle gradient scrim on photographic/reconstructed plates so anchored labels stay crisp */}
          {viewMode === 'plate' && hasVerifiedPlate && (
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/55 via-transparent to-slate-950/15 pointer-events-none" />
          )}

          {/* Unified Anchored Discovery Labels ("1. Tên đối tượng") with Crisp SVG Leader Lines */}
          <SimulationLabelsOverlay
            labels={projected2DLabels}
            showLabels={showLabels}
            unit="percent"
            onSelect={(id) => {
              const found = activeStageHotspots.find((h) => h.id === id);
              if (found) onSelectHotspot(found);
            }}
          />
        </div>
      </div>

      {/* Bottom Verified Historical Metadata & Source Caption Bar (>= 15px readable font) */}
      <div className="px-4 py-2.5 bg-[#0F172A] text-slate-100 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[15px]">
        <div className="flex items-start gap-2 min-w-0">
          <Info className="w-4 h-4 text-[#E5C57B] shrink-0 mt-1" />
          <span className="leading-snug">
            <strong className="text-[#E5C57B]">
              {viewMode === 'plate' && hasVerifiedPlate ? `${asset.assetTypeLabel}:` : `${asset.diagramTabLabel}:`}
            </strong>{' '}
            {captionText}
          </span>
        </div>
        <span className="text-slate-300 text-[14px] shrink-0">
          {asset.location} · {asset.source}
        </span>
      </div>
    </div>
  );
}
