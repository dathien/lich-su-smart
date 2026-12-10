import * as THREE from 'three';
import type { MaterialLibrary } from '../materialLibrary';
import type { BuiltHistoricalScene } from '../history3DBuilders';
import { APP_FONT_FAMILY, normalizeVietnameseText, waitForAppFonts } from '../../utils/vietnameseText';

/** Helper: render a crisp high-res CanvasTexture with sRGB color space and Be Vietnam Pro font readiness */
function makeCanvasTex(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  void waitForAppFonts().then(() => {
    ctx.clearRect(0, 0, w, h);
    draw(ctx, w, h);
    tex.needsUpdate = true;
  });
  return tex;
}

/** Official UN Emblem (Azimuthal equidistant polar world projection + crossed olive branches on UN Blue #009EDB) */
function createUNEmblemTexture(): THREE.CanvasTexture {
  return makeCanvasTex(512, 512, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;

    // Background disc — official UN Blue
    ctx.fillStyle = '#009EDB';
    ctx.fillRect(0, 0, w, h);

    // Subtle radial museum spotlight sheen
    const grad = ctx.createRadialGradient(cx, cy - 40, 20, cx, cy, w * 0.56);
    grad.addColorStop(0, 'rgba(255,255,255,0.14)');
    grad.addColorStop(1, 'rgba(0,40,80,0.18)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Outer brass/white gallery border ring
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, 236, 0, Math.PI * 2);
    ctx.stroke();

    // Azimuthal equidistant grid centered slightly above center (leaving room for olive wreath base)
    const mapY = cy - 12;
    const maxR = 148;
    ctx.strokeStyle = 'rgba(255,255,255,0.88)';
    ctx.lineWidth = 2.6;
    [0.24, 0.48, 0.74, 1.0].forEach((f) => {
      ctx.beginPath();
      ctx.arc(cx, mapY, maxR * f, 0, Math.PI * 2);
      ctx.stroke();
    });

    // 8 Polar meridians
    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(cx, mapY);
      ctx.lineTo(cx + Math.cos(ang) * maxR, mapY + Math.sin(ang) * maxR);
      ctx.stroke();
    }

    // Stylized North-Pole-centered continents (white silhouettes)
    ctx.fillStyle = '#FFFFFF';
    const drawBlob = (pts: [number, number][]) => {
      ctx.beginPath();
      pts.forEach(([x, y], idx) => {
        const px = cx + x;
        const py = mapY + y;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.fill();
    };
    // Eurasia (top-right to bottom-right)
    drawBlob([
      [-10, -28], [26, -54], [74, -46], [108, -16], [96, 22], [68, 44], [38, 28], [24, 52], [4, 24], [8, -4],
    ]);
    // Africa (bottom)
    drawBlob([
      [-26, 24], [8, 30], [26, 72], [8, 118], [-16, 108], [-32, 64],
    ]);
    // North America (left-top)
    drawBlob([
      [-28, -22], [-72, -52], [-116, -24], [-96, 18], [-58, 12], [-34, -2],
    ]);
    // South America (bottom-left)
    drawBlob([
      [-64, 28], [-38, 44], [-48, 102], [-78, 124], [-96, 84], [-82, 42],
    ]);
    // Australia / Oceania (far right-bottom)
    drawBlob([
      [88, 66], [122, 64], [130, 96], [96, 104],
    ]);

    // Twin crossed olive branches encircling lower & side arcs
    [-1, 1].forEach((side) => {
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 5;
      ctx.beginPath();
      const startA = side === -1 ? Math.PI * 0.56 : Math.PI * 0.44;
      const endA = side === -1 ? Math.PI * 1.32 : -Math.PI * 0.32;
      ctx.arc(cx, mapY + 8, 184, startA, endA, side === 1);
      ctx.stroke();

      // Olive leaves along each branch
      for (let k = 0; k < 11; k++) {
        const t = k / 10;
        const a = startA + (endA - startA) * t;
        const bx = cx + Math.cos(a) * 184;
        const by = mapY + 8 + Math.sin(a) * 184;
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(a + (side === -1 ? -0.45 : 0.45));
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.ellipse(10 * side, -6, 14, 5.5, 0.35 * side, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(-6 * side, 7, 13, 5, -0.35 * side, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    });

    // Crossed stems at bottom
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx - 26, mapY + 190);
    ctx.lineTo(cx + 26, mapY + 204);
    ctx.moveTo(cx + 26, mapY + 190);
    ctx.lineTo(cx - 26, mapY + 204);
    ctx.stroke();
  });
}

/** Official ASEAN Emblem (10 golden rice stalks bound in red disc, white ring, deep blue outer ring) */
function createASEANEmblemTexture(): THREE.CanvasTexture {
  return makeCanvasTex(512, 512, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;

    // Deep ASEAN Blue background
    ctx.fillStyle = '#003399';
    ctx.fillRect(0, 0, w, h);

    // Outer white ring
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(cx, cy, 224, 0, Math.PI * 2);
    ctx.fill();

    // Inner blue ring
    ctx.fillStyle = '#003399';
    ctx.beginPath();
    ctx.arc(cx, cy, 206, 0, Math.PI * 2);
    ctx.fill();

    // White separator ring
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(cx, cy, 186, 0, Math.PI * 2);
    ctx.fill();

    // Central ASEAN Red circle
    ctx.fillStyle = '#DA291C';
    ctx.beginPath();
    ctx.arc(cx, cy, 174, 0, Math.PI * 2);
    ctx.fill();

    // 10 Bound Golden-Yellow Rice Stalks (symmetrical fan)
    const stalkCount = 10;
    ctx.strokeStyle = '#FFCC00';
    ctx.fillStyle = '#FFCC00';
    ctx.lineCap = 'round';
    for (let i = 0; i < stalkCount; i++) {
      const norm = (i - (stalkCount - 1) / 2) / ((stalkCount - 1) / 2); // -1 to 1
      const topX = cx + norm * 88;
      const topY = cy - 118 + Math.abs(norm) * 26;
      const waistX = cx + norm * 24;
      const waistY = cy + 28;
      const botX = cx + norm * 52;
      const botY = cy + 122 - Math.abs(norm) * 14;

      ctx.lineWidth = 7.5;
      ctx.beginPath();
      ctx.moveTo(botX, botY);
      ctx.quadraticCurveTo(waistX, waistY, topX, topY);
      ctx.stroke();

      // Golden rice grain ear at top of each stalk
      ctx.beginPath();
      ctx.ellipse(topX, topY - 4, 5.5, 11, norm * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }

    // Horizontal binding band across the 10 stalks (solidarity & friendship)
    ctx.fillStyle = '#DA291C';
    ctx.fillRect(cx - 40, cy + 16, 80, 26);
    ctx.fillStyle = '#FFCC00';
    ctx.fillRect(cx - 38, cy + 21, 76, 16);
    ctx.strokeStyle = '#B45309';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - 38, cy + 21, 76, 16);
  });
}

/** Crisp Museum Infographic / Charter / Timeline Texture */
function createInfoPanelTexture(
  headerBg: string,
  title: string,
  subtitle: string,
  bullets: string[],
  footerNote?: string,
): THREE.CanvasTexture {
  return makeCanvasTex(640, 440, (ctx, w, h) => {
    ctx.fillStyle = '#FAF8F4';
    ctx.fillRect(0, 0, w, h);

    // Header band
    ctx.fillStyle = headerBg;
    ctx.fillRect(0, 0, w, 96);

    ctx.fillStyle = '#E5C57B';
    ctx.fillRect(0, 96, w, 5);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 28px ${APP_FONT_FAMILY}`;
    ctx.fillText(normalizeVietnameseText(title), 28, 46);

    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.font = `600 18px ${APP_FONT_FAMILY}`;
    ctx.fillText(normalizeVietnameseText(subtitle), 28, 78);

    // Body bullets
    let y = 144;
    ctx.font = `600 20px ${APP_FONT_FAMILY}`;
    bullets.forEach((b) => {
      ctx.fillStyle = headerBg;
      ctx.beginPath();
      ctx.arc(34, y - 6, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#1E293B';
      // Simple line wrap at 46 chars
      const words = normalizeVietnameseText(b).split(' ');
      let line = '';
      words.forEach((word) => {
        const test = line ? `${line} ${word}` : word;
        if (test.length > 44) {
          ctx.fillText(line, 52, y);
          y += 28;
          line = word;
        } else {
          line = test;
        }
      });
      if (line) {
        ctx.fillText(line, 52, y);
        y += 36;
      }
    });

    if (footerNote) {
      ctx.fillStyle = '#E7E2D8';
      ctx.fillRect(0, h - 46, w, 46);
      ctx.fillStyle = '#475569';
      ctx.font = `italic 16px ${APP_FONT_FAMILY}`;
      ctx.fillText(normalizeVietnameseText(footerNote), 24, h - 17);
    }

    ctx.strokeStyle = '#C9B99B';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);
  });
}

/** Southeast Asia Illuminated Museum Map Texture */
function createSeaMapTexture(): THREE.CanvasTexture {
  return makeCanvasTex(640, 440, (ctx, w, h) => {
    // Ocean backdrop
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#0F3D6E');
    grad.addColorStop(1, '#1A5A8A');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle latitude/longitude grid
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    for (let x = 40; x < w; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 40; y < h; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    const drawRegion = (pts: [number, number][], fill: string, label: string, lx: number, ly: number) => {
      ctx.fillStyle = fill;
      ctx.strokeStyle = '#FFFBEB';
      ctx.lineWidth = 2;
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 15px ${APP_FONT_FAMILY}`;
      ctx.fillText(normalizeVietnameseText(label), lx, ly);
    };

    // Mainland Southeast Asia
    drawRegion([[110, 56], [168, 56], [174, 168], [136, 184], [108, 126]], '#4D8B6F', 'Myanmar', 110, 118);
    drawRegion([[174, 96], [234, 108], [230, 198], [186, 224], [172, 162]], '#5BA37E', 'Thái Lan', 176, 156);
    drawRegion([[206, 62], [250, 72], [268, 146], [234, 142]], '#67AE8B', 'Lào', 218, 106);
    drawRegion([[234, 154], [274, 158], [268, 206], [228, 200]], '#569D7A', 'Cam-pu-chia', 214, 184);
    // Vietnam highlighted in warm gold-crimson
    drawRegion([[242, 48], [286, 56], [282, 118], [306, 166], [292, 218], [266, 216], [278, 162], [258, 104]], '#DC2626', 'VIỆT NAM', 292, 134);

    // Maritime Southeast Asia
    drawRegion([[204, 240], [238, 250], [252, 296], [224, 304]], '#4F9A76', 'Malaysia', 194, 280);
    drawRegion([[248, 306], [266, 306], [266, 320], [248, 320]], '#F59E0B', 'Singapore', 270, 318);
    drawRegion([[314, 248], [388, 248], [394, 310], [322, 316]], '#4F9A76', 'Brunei / Borneo', 316, 286);
    drawRegion([[172, 304], [274, 356], [428, 368], [462, 344], [380, 392], [238, 384], [156, 336]], '#3F8666', 'Indonesia', 284, 382);
    drawRegion([[428, 118], [468, 128], [486, 218], [444, 226], [430, 174]], '#5BA37E', 'Philippines', 474, 176);

    // Map Header
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.fillRect(14, 12, 420, 36);
    ctx.fillStyle = '#FDE68A';
    ctx.font = `700 16px ${APP_FONT_FAMILY}`;
    ctx.fillText('BẢN ĐỒ KHU VỰC ĐÔNG NAM Á – 10 NƯỚC ASEAN', 24, 35);
  });
}

/** Crisp National Flag Textures for ASEAN 10 & Vietnam Showcase */
type FlagCode = 'VN' | 'ID' | 'MY' | 'PH' | 'SG' | 'TH' | 'BN' | 'LA' | 'MM' | 'KH';
function createFlagTexture(code: FlagCode): THREE.CanvasTexture {
  return makeCanvasTex(192, 128, (ctx, w, h) => {
    const drawStar = (cx: number, cy: number, r: number, color: string) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const aOuter = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
        const aInner = aOuter + Math.PI / 5;
        const ox = cx + Math.cos(aOuter) * r;
        const oy = cy + Math.sin(aOuter) * r;
        const ix = cx + Math.cos(aInner) * (r * 0.4);
        const iy = cy + Math.sin(aInner) * (r * 0.4);
        if (i === 0) ctx.moveTo(ox, oy);
        else ctx.lineTo(ox, oy);
        ctx.lineTo(ix, iy);
      }
      ctx.closePath();
      ctx.fill();
    };

    switch (code) {
      case 'VN':
        ctx.fillStyle = '#DA251D';
        ctx.fillRect(0, 0, w, h);
        drawStar(w / 2, h / 2, 34, '#FFFF00');
        break;
      case 'ID':
        ctx.fillStyle = '#CE1126';
        ctx.fillRect(0, 0, w, h / 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, h / 2, w, h / 2);
        break;
      case 'SG':
        ctx.fillStyle = '#EF3340';
        ctx.fillRect(0, 0, w, h / 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, h / 2, w, h / 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(42, 32, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#EF3340';
        ctx.beginPath();
        ctx.arc(48, 32, 16, 0, Math.PI * 2);
        ctx.fill();
        drawStar(64, 24, 5, '#FFFFFF');
        drawStar(72, 36, 5, '#FFFFFF');
        drawStar(56, 36, 5, '#FFFFFF');
        break;
      case 'TH':
        ctx.fillStyle = '#A51931';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#F4F5F8';
        ctx.fillRect(0, h / 6, w, (4 * h) / 6);
        ctx.fillStyle = '#2D2A4A';
        ctx.fillRect(0, h / 3, w, h / 3);
        break;
      case 'MY':
        for (let i = 0; i < 14; i++) {
          ctx.fillStyle = i % 2 === 0 ? '#CC0001' : '#FFFFFF';
          ctx.fillRect(0, (i * h) / 14, w, h / 14 + 1);
        }
        ctx.fillStyle = '#010066';
        ctx.fillRect(0, 0, w * 0.5, h * 0.55);
        ctx.fillStyle = '#FFCC00';
        ctx.beginPath();
        ctx.arc(36, 34, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#010066';
        ctx.beginPath();
        ctx.arc(43, 34, 15, 0, Math.PI * 2);
        ctx.fill();
        drawStar(64, 34, 10, '#FFCC00');
        break;
      case 'PH':
        ctx.fillStyle = '#0038A8';
        ctx.fillRect(0, 0, w, h / 2);
        ctx.fillStyle = '#CE1126';
        ctx.fillRect(0, h / 2, w, h / 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(w * 0.45, h / 2);
        ctx.lineTo(0, h);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#FCD116';
        ctx.beginPath();
        ctx.arc(32, h / 2, 13, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'BN':
        ctx.fillStyle = '#F7E017';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 22;
        ctx.beginPath();
        ctx.moveTo(0, 26);
        ctx.lineTo(w, h - 42);
        ctx.stroke();
        ctx.strokeStyle = '#111827';
        ctx.lineWidth = 22;
        ctx.beginPath();
        ctx.moveTo(0, 50);
        ctx.lineTo(w, h - 18);
        ctx.stroke();
        ctx.fillStyle = '#CF1126';
        ctx.beginPath();
        ctx.arc(w / 2, h / 2, 16, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'LA':
        ctx.fillStyle = '#CE1126';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#002868';
        ctx.fillRect(0, h * 0.25, w, h * 0.5);
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(w / 2, h / 2, 22, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'MM':
        ctx.fillStyle = '#FECB00';
        ctx.fillRect(0, 0, w, h / 3);
        ctx.fillStyle = '#34B233';
        ctx.fillRect(0, h / 3, w, h / 3);
        ctx.fillStyle = '#EA2839';
        ctx.fillRect(0, (2 * h) / 3, w, h / 3);
        drawStar(w / 2, h / 2, 26, '#FFFFFF');
        break;
      case 'KH':
        ctx.fillStyle = '#032EA1';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#E00025';
        ctx.fillRect(0, h * 0.25, w, h * 0.5);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(w / 2 - 22, h / 2 - 6, 44, 18);
        ctx.fillRect(w / 2 - 14, h / 2 - 16, 8, 12);
        ctx.fillRect(w / 2 - 4, h / 2 - 22, 8, 18);
        ctx.fillRect(w / 2 + 6, h / 2 - 16, 8, 12);
        break;
    }
  });
}

/**
 * Modern 3-Zone Diplomatic History Museum Exhibition:
 * - Zone 1 (x = -5.2): United Nations (Official UN Emblem, UN HQ Scale Model, UN Charter Vitrine)
 * - Zone 2 (x =  0.0): ASEAN Community (Official 10-Stalk Emblem, SEA Map Table, 10 Flags, 3 Color-Coded Pillars)
 * - Zone 3 (x = +5.2): Vietnam & International Integration (Flag, Timeline Wall, UN Peacekeeping Blue Beret Vitrine)
 */
export function buildUnAseanMuseum3DScene(mats: MaterialLibrary): BuiltHistoricalScene {
  const root = new THREE.Group();

  // Shared modern museum materials (polished light travertine, matte ivory plaster, warm walnut, satin steel, brass)
  const travertineFloor = mats.getSimplePBR('museum_travertine', '#E6DFD3', 0.32, 0.06);
  const slateWalkway = mats.getSimplePBR('museum_walkway', '#CBD2DA', 0.42, 0.08);
  const ivoryWall = mats.getSimplePBR('museum_ivory_wall', '#F5F2EB', 0.85, 0.02);
  const darkWalnut = mats.getTimber('dark_lim');
  const warmTeak = mats.getTimber('warm_teak');
  const brass = mats.getMetal('brass');
  const brushedSteel = mats.getMetal('steel');
  const unBlueMat = mats.getSimplePBR('un_blue_accent', '#009EDB', 0.34, 0.16);
  const aseanBlueMat = mats.getSimplePBR('asean_blue_accent', '#1E3A8A', 0.36, 0.18);
  const vnCrimsonMat = mats.getSimplePBR('vn_crimson_accent', '#B91C1C', 0.38, 0.14);
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#E0F2FE',
    roughness: 0.08,
    metalness: 0.05,
    transmission: 0.62,
    transparent: true,
    opacity: 0.34,
  });

  // ── 1. ARCHITECTURAL MUSEUM SHELL (Modern Bright Gallery Hall) ──────────────
  const floorBase = new THREE.Mesh(new THREE.BoxGeometry(19.2, 0.28, 12.8), travertineFloor);
  floorBase.position.set(0, -0.14, 0.2);
  floorBase.receiveShadow = true;
  root.add(floorBase);

  // Subtle architectural stone border & inlaid brass zone strips on floor
  const borderStrip = new THREE.Mesh(new THREE.BoxGeometry(18.6, 0.02, 1.4), slateWalkway);
  borderStrip.position.set(0, 0.01, 4.9);
  borderStrip.receiveShadow = true;
  root.add(borderStrip);

  [-2.65, 2.65].forEach((divX) => {
    const brassLine = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.018, 9.6), brass);
    brassLine.position.set(divX, 0.012, -0.6);
    root.add(brassLine);
  });

  // Main rear museum exhibition wall + flanking side wing walls
  const rearWall = new THREE.Mesh(new THREE.BoxGeometry(18.8, 5.2, 0.35), ivoryWall);
  rearWall.position.set(0, 2.6, -5.2);
  rearWall.receiveShadow = true;
  root.add(rearWall);

  // Top & bottom architectural walnut dado molding along rear wall
  const rearBaseboard = new THREE.Mesh(new THREE.BoxGeometry(18.8, 0.22, 0.42), darkWalnut);
  rearBaseboard.position.set(0, 0.11, -5.18);
  const rearCrown = new THREE.Mesh(new THREE.BoxGeometry(18.9, 0.2, 0.46), darkWalnut);
  rearCrown.position.set(0, 5.12, -5.16);
  root.add(rearBaseboard, rearCrown);

  // Subtle low architectural zone partition fins (frames the 3 zones cleanly without blocking sightlines!)
  [-2.65, 2.65].forEach((px) => {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.22, 4.4, 2.5), ivoryWall);
    fin.position.set(px, 2.2, -3.9);
    fin.castShadow = true;
    fin.receiveShadow = true;
    const finTrim = new THREE.Mesh(new THREE.BoxGeometry(0.26, 4.42, 0.08), brass);
    finTrim.position.set(px, 2.2, -2.65);
    root.add(fin, finTrim);
  });

  // Overhead modern museum gallery lighting track & 9 directional spotlight housings
  const trackRail = new THREE.Mesh(new THREE.BoxGeometry(16.8, 0.08, 0.14), brushedSteel);
  trackRail.position.set(0, 5.05, -2.4);
  root.add(trackRail);

  const zoneCoveLights: THREE.MeshStandardMaterial[] = [];
  [-5.3, 0, 5.3].forEach((zx, idx) => {
    const accentHex = idx === 0 ? '#38BDF8' : idx === 1 ? '#F59E0B' : '#EF4444';
    const coveMat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      emissive: accentHex,
      emissiveIntensity: idx === 0 ? 1.15 : 0.35,
      roughness: 0.2,
    });
    zoneCoveLights.push(coveMat);

    const lightBar = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.07, 0.14), coveMat);
    lightBar.position.set(zx, 4.92, -4.85);
    root.add(lightBar);

    [-1.4, 0, 1.4].forEach((ox) => {
      const spotBody = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.24, 12), brushedSteel);
      spotBody.position.set(zx + ox, 4.86, -2.4);
      spotBody.rotation.x = 0.55;
      root.add(spotBody);
    });
  });

  // ── 2. ZONE 1 (x = -5.3): LIÊN HỢP QUỐC (UNITED NATIONS) ────────────────────
  const zone1 = new THREE.Group();
  zone1.position.set(-5.3, 0, 0);
  root.add(zone1);

  // Back wall accent alcove (UN Blue) + Official UN Emblem Medallion
  const unBacking = new THREE.Mesh(new THREE.BoxGeometry(4.6, 4.2, 0.12), unBlueMat);
  unBacking.position.set(0, 2.35, -4.96);
  zone1.add(unBacking);

  const unEmblemTex = createUNEmblemTexture();
  const unEmblemDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(1.12, 1.12, 0.08, 40),
    [
      brass,
      new THREE.MeshStandardMaterial({ map: unEmblemTex, roughness: 0.32, metalness: 0.06 }),
      brass,
    ],
  );
  unEmblemDisc.rotation.x = Math.PI / 2;
  unEmblemDisc.position.set(0, 3.05, -4.84);
  unEmblemDisc.castShadow = true;
  zone1.add(unEmblemDisc);

  // UN Charter & 6 Principal Organs museum board under UN emblem
  const unInfoTex = createInfoPanelTexture(
    '#006494',
    'LIÊN HỢP QUỐC (24/10/1945)',
    'Hiến chương LHQ · 4 Mục tiêu · 5 Nguyên tắc · 6 Cơ quan',
    [
      'Duy trì hòa bình, an ninh quốc tế & giải quyết tranh chấp hòa bình.',
      '6 cơ quan chính: ĐHĐ, HĐBA, ECOSOC, Tòa án Quốc tế, Ban Thư ký, HĐ Quản thác.',
      'Việt Nam chính thức gia nhập ngày 20/09/1977 (thành viên thứ 149).',
    ],
    'Nguồn: Hiến chương LHQ (1945) · SGK Lịch sử 12 (GDPT 2018)',
  );
  const unBoard = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 1.45, 0.08),
    new THREE.MeshStandardMaterial({ map: unInfoTex, roughness: 0.45 }),
  );
  unBoard.position.set(0, 1.15, -4.84);
  zone1.add(unBoard);

  // UN Headquarters Architectural Scale Model on travertine museum plinth (Secretariat Tower + General Assembly Hall)
  const unHqGroup = new THREE.Group();
  unHqGroup.position.set(-0.55, 0, -1.0);
  const hqPlinth = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.72, 2.15), travertineFloor);
  hqPlinth.position.y = 0.36;
  hqPlinth.castShadow = true;
  hqPlinth.receiveShadow = true;
  const hqTrim = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.07, 2.2), darkWalnut);
  hqTrim.position.y = 0.74;
  unHqGroup.add(hqPlinth, hqTrim);

  // Plaza lawn & walkway base
  const hqPlaza = new THREE.Mesh(
    new THREE.BoxGeometry(2.55, 0.06, 1.85),
    mats.getSimplePBR('un_plaza', '#D5DCE2', 0.65),
  );
  hqPlaza.position.y = 0.8;
  unHqGroup.add(hqPlaza);

  // Secretariat Glass Curtain-Wall Tower (iconic tall slim rectangle)
  const glassFacadeTex = makeCanvasTex(256, 512, (ctx, w, h) => {
    ctx.fillStyle = '#4E8098';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(224,242,254,0.45)';
    ctx.lineWidth = 2;
    for (let y = 12; y < h; y += 16) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    for (let x = 14; x < w; x += 18) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
  });
  const secretariatTower = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 2.25, 0.32),
    [
      ivoryWall, // marble narrow ends
      ivoryWall,
      brushedSteel,
      brushedSteel,
      new THREE.MeshStandardMaterial({ map: glassFacadeTex, roughness: 0.18, metalness: 0.45 }),
      new THREE.MeshStandardMaterial({ map: glassFacadeTex, roughness: 0.18, metalness: 0.45 }),
    ],
  );
  secretariatTower.position.set(-0.62, 1.95, -0.18);
  secretariatTower.castShadow = true;
  unHqGroup.add(secretariatTower);

  // General Assembly Building (sloped sweeping hall + iconic central low dome)
  const gaHall = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.56, 0.88), ivoryWall);
  gaHall.position.set(0.55, 1.11, 0.12);
  gaHall.castShadow = true;
  const gaDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    mats.getSimplePBR('ga_dome', '#D1D5DB', 0.35, 0.3),
  );
  gaDome.position.set(0.55, 1.38, 0.12);
  const confWing = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.44, 0.52), brushedSteel);
  confWing.position.set(-0.08, 1.05, -0.34);
  unHqGroup.add(gaHall, gaDome, confWing);
  zone1.add(unHqGroup);

  // UN Charter Illuminated Glass Display Vitrine (front-right of Zone 1)
  const charterVitrine = new THREE.Group();
  charterVitrine.position.set(1.25, 0, 1.35);
  const vitBase = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.88, 0.92), darkWalnut);
  vitBase.position.y = 0.44;
  vitBase.castShadow = true;
  const charterTex = createInfoPanelTexture(
    '#0C4A6E',
    'HIẾN CHƯƠNG LHQ',
    'Ký ngày 26/06/1945 · Hiệu lực 24/10/1945',
    ['Bình đẳng chủ quyền các quốc gia.', 'Giải quyết tranh chấp bằng biện pháp hòa bình.', 'Không can thiệp công việc nội bộ.'],
  );
  const charterBook = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.06, 0.54),
    new THREE.MeshStandardMaterial({ map: charterTex, roughness: 0.5 }),
  );
  charterBook.position.set(0, 1.02, 0);
  charterBook.rotation.x = 0.32;
  const vitGlass = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.72, 0.84), glassMat);
  vitGlass.position.y = 1.24;
  const vitCap = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.04, 0.88), brass);
  vitCap.position.y = 1.62;
  charterVitrine.add(vitBase, charterBook, vitGlass, vitCap);
  zone1.add(charterVitrine);

  // ── 3. ZONE 2 (x = 0): ASEAN & 3 TRỤ CỘT CỘNG ĐỒNG ──────────────────────────
  const zone2 = new THREE.Group();
  zone2.position.set(0, 0, 0);
  root.add(zone2);

  // Official ASEAN Emblem Medallion on Central Exhibition Wall
  const aseanBacking = new THREE.Mesh(new THREE.BoxGeometry(4.7, 4.2, 0.12), aseanBlueMat);
  aseanBacking.position.set(0, 2.35, -4.96);
  zone2.add(aseanBacking);

  const aseanEmblemTex = createASEANEmblemTexture();
  const aseanEmblemDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(1.12, 1.12, 0.08, 40),
    [
      brass,
      new THREE.MeshStandardMaterial({ map: aseanEmblemTex, roughness: 0.3, metalness: 0.06 }),
      brass,
    ],
  );
  aseanEmblemDisc.rotation.x = Math.PI / 2;
  aseanEmblemDisc.position.set(0, 3.05, -4.84);
  aseanEmblemDisc.castShadow = true;
  zone2.add(aseanEmblemDisc);

  // 10 ASEAN Member National Flags arrayed cleanly by historical accession milestones!
  const aseanFlags: Array<{ code: FlagCode; year: string }> = [
    { code: 'ID', year: '1967' },
    { code: 'MY', year: '1967' },
    { code: 'PH', year: '1967' },
    { code: 'SG', year: '1967' },
    { code: 'TH', year: '1967' },
    { code: 'BN', year: '1984' },
    { code: 'VN', year: '1995' },
    { code: 'LA', year: '1997' },
    { code: 'MM', year: '1997' },
    { code: 'KH', year: '1999' },
  ];
  const flagStandBase = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.14, 0.45), darkWalnut);
  flagStandBase.position.set(0, 0.07, -4.35);
  zone2.add(flagStandBase);

  aseanFlags.forEach((f, idx) => {
    const fx = -1.8 + idx * 0.4;
    const isVN = f.code === 'VN';
    const fz = isVN ? -4.22 : -4.35;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 1.55, 8), brushedSteel);
    pole.position.set(fx, 0.85, fz);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), brass);
    finial.position.set(fx, 1.64, fz);

    const flagTex = createFlagTexture(f.code);
    const flagCloth = new THREE.Mesh(
      new THREE.PlaneGeometry(0.32, 0.21),
      new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide, roughness: 0.65 }),
    );
    flagCloth.position.set(fx + 0.16, 1.48, fz);
    zone2.add(pole, finial, flagCloth);
  });

  // Illuminated Southeast Asia Map Table (center of Zone 2)
  const mapTable = new THREE.Group();
  mapTable.position.set(0, 0, -1.65);
  const mtPedestal = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.72, 1.75), darkWalnut);
  mtPedestal.position.y = 0.36;
  mtPedestal.castShadow = true;
  mtPedestal.receiveShadow = true;
  const seaMapTex = createSeaMapTexture();
  const mapSurface = new THREE.Mesh(
    new THREE.PlaneGeometry(2.42, 1.6),
    new THREE.MeshStandardMaterial({ map: seaMapTex, roughness: 0.25, metalness: 0.08 }),
  );
  mapSurface.rotation.x = -Math.PI / 2;
  mapSurface.position.y = 0.74;
  const mapFrame = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.06, 1.84), brass);
  mapFrame.position.y = 0.71;
  mapTable.add(mtPedestal, mapFrame, mapSurface);
  zone2.add(mapTable);

  // 3 Distinct ASEAN Community Pillar Exhibition Totems (with interactive layer visibility & highlighting!)
  const pillarConfigs = [
    {
      layerId: 'asean-pillar-apsc',
      x: -1.45,
      z: 1.55,
      color: '#2563EB',
      title: 'TRỤ CỘT APSC',
      subtitle: 'Cộng đồng Chính trị – An ninh',
      bullets: ['Môi trường hòa bình, ổn định, hữu nghị.', 'Tôn trọng luật pháp quốc tế & Hiến chương ASEAN.', 'Giải quyết tranh chấp bằng biện pháp hòa bình.'],
    },
    {
      layerId: 'asean-pillar-aec',
      x: 0,
      z: 1.95,
      color: '#B4883E',
      title: 'TRỤ CỘT AEC',
      subtitle: 'Cộng đồng Kinh tế ASEAN',
      bullets: ['Thị trường chung & cơ sở sản xuất thống nhất.', 'Tự do lưu chuyển hàng hóa, dịch vụ, đầu tư.', 'Khu vực kinh tế năng động & cạnh tranh cao.'],
    },
    {
      layerId: 'asean-pillar-ascc',
      x: 1.45,
      z: 1.55,
      color: '#16A34A',
      title: 'TRỤ CỘT ASCC',
      subtitle: 'Cộng đồng Văn hóa – Xã hội',
      bullets: ['Lấy con người làm trung tâm, gắn kết cộng đồng.', 'Phát triển giáo dục, y tế, bảo tồn bản sắc.', 'Ứng phó thiên tai & phát triển bền vững.'],
    },
  ];

  const pillarGroups = new Map<string, { group: THREE.Group; glowMat: THREE.MeshStandardMaterial }>();
  pillarConfigs.forEach((p) => {
    const pg = new THREE.Group();
    pg.position.set(p.x, 0, p.z);

    const pBase = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.24, 0.76), travertineFloor);
    pBase.position.y = 0.12;
    pBase.castShadow = true;

    const pBody = new THREE.Mesh(
      new THREE.BoxGeometry(1.06, 1.88, 0.26),
      mats.getSimplePBR(`pillar_body_${p.layerId}`, p.color, 0.36, 0.18),
    );
    pBody.position.y = 1.18;
    pBody.castShadow = true;

    const pTex = createInfoPanelTexture(
      p.color,
      p.title,
      p.subtitle,
      p.bullets,
      'Màu sắc phân biệt giáo dục trên giao diện học tập',
    );
    const pScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.96, 1.38),
      new THREE.MeshStandardMaterial({ map: pTex, roughness: 0.38 }),
    );
    pScreen.position.set(0, 1.24, 0.14);

    const glowMat = new THREE.MeshStandardMaterial({
      color: p.color,
      emissive: p.color,
      emissiveIntensity: 0.35,
      roughness: 0.25,
    });
    const topBand = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.1, 0.32), glowMat);
    topBand.position.y = 2.16;

    pg.add(pBase, pBody, pScreen, topBand);
    zone2.add(pg);
    pillarGroups.set(p.layerId, { group: pg, glowMat });
  });

  // ── 4. ZONE 3 (x = +5.3): VIỆT NAM & HỘI NHẬP QUỐC TẾ ───────────────────────
  const zone3 = new THREE.Group();
  zone3.position.set(5.3, 0, 0);
  root.add(zone3);

  // Rear gallery wall accent (Vietnam Crimson) + Flag + Integration Timeline Wall
  const vnBacking = new THREE.Mesh(new THREE.BoxGeometry(4.6, 4.2, 0.12), vnCrimsonMat);
  vnBacking.position.set(0, 2.35, -4.96);
  zone3.add(vnBacking);

  const vnFlagTex = createFlagTexture('VN');
  const vnFlagFrame = new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.38, 0.08), brass);
  vnFlagFrame.position.set(0, 3.25, -4.86);
  const vnFlagFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9, 1.24),
    new THREE.MeshStandardMaterial({ map: vnFlagTex, roughness: 0.45 }),
  );
  vnFlagFace.position.set(0, 3.25, -4.81);
  zone3.add(vnFlagFrame, vnFlagFace);

  const vnTimelineTex = createInfoPanelTexture(
    '#991B1B',
    'VIỆT NAM & HỘI NHẬP QUỐC TẾ',
    'Độc lập · Tự chủ · Hòa bình · Hợp tác & Phát triển',
    [
      '20/09/1977: Gia nhập Liên hợp quốc (thành viên thứ 149).',
      '28/07/1995: Gia nhập ASEAN – thúc đẩy hòa bình Đông Nam Á.',
      '2007: Gia nhập WTO · 2014–nay: Tham gia Gìn giữ hòa bình LHQ.',
      '2 lần Ủy viên không thường trực HĐBA LHQ (2008–2009; 2020–2021).',
    ],
    'Nội dung bám sát Chương trình GDPT 2018 & SGK Lịch sử 12',
  );
  const vnTimelineBoard = new THREE.Mesh(
    new THREE.BoxGeometry(3.85, 1.72, 0.08),
    new THREE.MeshStandardMaterial({ map: vnTimelineTex, roughness: 0.4 }),
  );
  vnTimelineBoard.position.set(0, 1.25, -4.84);
  zone3.add(vnTimelineBoard);

  // UN Peacekeeping (Lực lượng Gìn giữ hòa bình – Mũ nồi xanh & Bệnh viện dã chiến) Glass Vitrine
  const pkVitrine = new THREE.Group();
  pkVitrine.position.set(0.3, 0, -0.8);
  const pkPlinth = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.78, 1.85), travertineFloor);
  pkPlinth.position.y = 0.39;
  pkPlinth.castShadow = true;
  pkPlinth.receiveShadow = true;

  // Sculpted UN Blue Beret on brass stand inside showcase
  const beretStand = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.14, 0.38, 14), brass);
  beretStand.position.set(-0.62, 0.98, 0.12);
  const blueBeret = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
    mats.getSimplePBR('blue_beret', '#009EDB', 0.72, 0.05),
  );
  blueBeret.scale.set(1.15, 0.68, 1.08);
  blueBeret.rotation.z = -0.18;
  blueBeret.position.set(-0.6, 1.18, 0.12);
  blueBeret.castShadow = true;

  // Field Hospital Relief Module (Bệnh viện dã chiến cấp 2 Việt Nam tại Nam Sudan)
  const tentBody = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.44, 0.62), ivoryWall);
  tentBody.position.set(0.55, 1.0, 0.06);
  const tentRoof = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.96, 12, 1, false, 0, Math.PI), ivoryWall);
  tentRoof.rotation.z = Math.PI / 2;
  tentRoof.position.set(0.55, 1.22, 0.06);
  // Red medical cross emblem on tent roof
  const crossMat = mats.getSimplePBR('med_cross', '#DC2626', 0.4);
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.02, 0.07), crossMat);
  crossH.position.set(0.55, 1.56, 0.06);
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.02, 0.24), crossMat);
  crossV.position.set(0.55, 1.56, 0.06);

  // Protective museum vitrine glass enclosure
  const pkGlass = new THREE.Mesh(new THREE.BoxGeometry(2.38, 1.05, 1.68), glassMat);
  pkGlass.position.y = 1.32;
  const pkTopRim = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.05, 1.74), brass);
  pkTopRim.position.y = 1.86;
  pkVitrine.add(pkPlinth, beretStand, blueBeret, tentBody, tentRoof, crossH, crossV, pkGlass, pkTopRim);
  zone3.add(pkVitrine);

  // Cooperation & Diplomacy Milestone Pedestal (front-left of Zone 3)
  const coopStand = new THREE.Group();
  coopStand.position.set(-0.85, 0, 1.55);
  const cBase = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.85, 0.72), darkWalnut);
  cBase.position.y = 0.425;
  cBase.castShadow = true;
  const coopTex = createInfoPanelTexture(
    '#15294B',
    'ĐÓNG GÓP QUỐC TẾ',
    'Bạn · Đối tác tin cậy · Thành viên có trách nhiệm',
    ['Chủ tịch ASEAN (1998, 2010, 2020).', 'Tham gia Hội đồng Nhân quyền LHQ.', 'Mạng lưới Đối tác Chiến lược Toàn diện.'],
  );
  const cPanel = new THREE.Mesh(
    new THREE.BoxGeometry(1.38, 0.88, 0.08),
    new THREE.MeshStandardMaterial({ map: coopTex, roughness: 0.35 }),
  );
  cPanel.position.set(0, 1.24, 0);
  cPanel.rotation.x = -0.22;
  coopStand.add(cBase, cPanel);
  zone3.add(coopStand);

  // ── 5. DYNAMIC ZONE FLOOR RING & HOTSPOT FOCUS RING ─────────────────────────
  const zoneFocusRingMat = new THREE.MeshBasicMaterial({
    color: '#009EDB',
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.72,
  });
  const zoneFocusRing = new THREE.Mesh(new THREE.RingGeometry(2.05, 2.24, 48), zoneFocusRingMat);
  zoneFocusRing.rotation.x = -Math.PI / 2;
  zoneFocusRing.position.set(-5.3, 0.04, -1.0);
  root.add(zoneFocusRing);

  const hotspotRingMat = new THREE.MeshBasicMaterial({
    color: '#F59E0B',
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.9,
  });
  const hotspotRing = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.02, 36), hotspotRingMat);
  hotspotRing.rotation.x = -Math.PI / 2;
  hotspotRing.visible = false;
  root.add(hotspotRing);

  const hotspotFocusCoords: Record<string, [number, number]> = {
    'hs-un-emblem': [-5.3, -4.4],
    'hs-un-hq': [-5.85, -1.0],
    'hs-un-charter': [-4.05, 1.35],
    'hs-asean-emblem': [0, -4.3],
    'hs-asean-map': [0, -1.65],
    'hs-asean-pillars': [0, 1.75],
    'hs-vn-timeline': [5.3, -4.3],
    'hs-vn-peacekeeping': [5.6, -0.8],
    'hs-vn-cooperation': [4.45, 1.55],
  };

  let activeStage = 0;
  let highlightedLayerId: string | null = null;

  const applyZoneState = (stageIndex: number) => {
    activeStage = Math.max(0, Math.min(2, stageIndex));
    const zoneXs = [-5.3, 0, 5.3];
    const zoneColors = ['#009EDB', '#F59E0B', '#DC2626'];
    zoneFocusRing.position.set(zoneXs[activeStage], 0.04, -1.0);
    zoneFocusRingMat.color.set(zoneColors[activeStage]);

    zoneCoveLights.forEach((mat, idx) => {
      mat.emissiveIntensity = idx === activeStage ? 1.45 : 0.22;
    });
  };

  applyZoneState(0);

  return {
    root,
    environmentPreset: 'modern_museum',
    onStageChange: (stageIndex) => {
      applyZoneState(stageIndex);
    },
    setHistoricalLayerVisible: (layerId, visible) => {
      const p = pillarGroups.get(layerId);
      if (p) p.group.visible = visible;
    },
    setHighlightedLayer: (layerId) => {
      highlightedLayerId = layerId;
      pillarGroups.forEach((entry, id) => {
        const isHit = layerId !== null && id === layerId;
        entry.glowMat.emissiveIntensity = isHit ? 1.85 : layerId ? 0.15 : 0.45;
        entry.group.scale.setScalar(isHit ? 1.08 : 1.0);
      });
    },
    setSelectedHotspot: (hotspotId) => {
      if (hotspotId && hotspotFocusCoords[hotspotId]) {
        const [hx, hz] = hotspotFocusCoords[hotspotId];
        hotspotRing.position.set(hx, 0.06, hz);
        hotspotRing.visible = true;
      } else {
        hotspotRing.visible = false;
      }
    },
    update: (elapsed, stageIndex, isPlaying, speed) => {
      if (stageIndex !== activeStage) {
        applyZoneState(stageIndex);
      }
      const pulse = 1 + Math.sin(elapsed * 2.6 * (isPlaying ? speed : 0.5)) * 0.035;
      zoneFocusRing.scale.setScalar(pulse);
      if (hotspotRing.visible) {
        hotspotRing.scale.setScalar(1 + Math.sin(elapsed * 4.2) * 0.07);
      }
      if (highlightedLayerId) {
        const hit = pillarGroups.get(highlightedLayerId);
        if (hit) {
          hit.glowMat.emissiveIntensity = 1.45 + Math.sin(elapsed * 4.5) * 0.45;
        }
      }
    },
  };
}
