import * as THREE from 'three';

function createCanvas(size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return { canvas, ctx };
}

function finalizeTexture(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

export function createDongSonFaceTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = createCanvas(512);
  const cx = 256;
  const cy = 256;

  // Patina bronze base
  const grad = ctx.createRadialGradient(cx, cy, 12, cx, cy, 256);
  grad.addColorStop(0, '#c69f59');
  grad.addColorStop(0.45, '#8c6e3b');
  grad.addColorStop(0.8, '#53624b');
  grad.addColorStop(1, '#39473a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Concentric geometric rings
  const rings = [78, 98, 128, 162, 198, 224, 244];
  ctx.strokeStyle = '#dfbe7a';
  rings.forEach((r, idx) => {
    ctx.lineWidth = idx % 2 === 0 ? 3 : 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  // 14-ray Sun star in center
  ctx.fillStyle = '#e6c57a';
  ctx.beginPath();
  const rays = 14;
  for (let i = 0; i < rays * 2; i++) {
    const r = i % 2 === 0 ? 74 : 26;
    const angle = (i * Math.PI) / rays - Math.PI / 2;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();

  // Stylized Lac birds flying counter-clockwise in outer ring
  ctx.fillStyle = '#e7cc88';
  const birds = 16;
  for (let i = 0; i < birds; i++) {
    const angle = (i / birds) * Math.PI * 2;
    ctx.save();
    ctx.translate(cx + Math.cos(angle) * 180, cy + Math.sin(angle) * 180);
    ctx.rotate(angle - Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.lineTo(6, -5);
    ctx.lineTo(14, 0);
    ctx.lineTo(4, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Geometric sawtooth dashes
  ctx.strokeStyle = '#d3b26a';
  ctx.lineWidth = 2;
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 102, cy + Math.sin(a) * 102);
    ctx.lineTo(cx + Math.cos(a + 0.05) * 124, cy + Math.sin(a + 0.05) * 124);
    ctx.stroke();
  }

  return finalizeTexture(canvas, 1, 1, true);
}

export function createStoneTexture(baseColor = '#cfc6b4', mortarColor = '#9b9180', repeat = 3): THREE.CanvasTexture {
  const { canvas, ctx } = createCanvas(256);
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle mineral speckles
  for (let i = 0; i < 1200; i++) {
    const x = (i * 53) % 256;
    const y = (i * 97) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.08)';
    ctx.fillRect(x, y, 3, 3);
  }

  // Masonry courses
  ctx.strokeStyle = mortarColor;
  ctx.lineWidth = 2;
  const rows = 8;
  const rowH = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
    const offset = r % 2 === 0 ? 0 : 32;
    for (let x = offset; x < 256; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + rowH);
      ctx.stroke();
    }
  }
  return finalizeTexture(canvas, repeat, repeat, true);
}

export function createBrickTexture(baseColor = '#a84b36', mortarColor = '#703020', repeat = 4): THREE.CanvasTexture {
  return createStoneTexture(baseColor, mortarColor, repeat);
}

export function createRoofTileTexture(baseColor = '#b98b2c', lineColor = '#7d5a16', repeat = 4): THREE.CanvasTexture {
  const { canvas, ctx } = createCanvas(256);
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = lineColor;
  ctx.lineWidth = 3;
  for (let x = 0; x < 256; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }
  ctx.lineWidth = 2;
  for (let y = 0; y < 256; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
  return finalizeTexture(canvas, repeat, repeat, true);
}

export function createWoodTexture(baseColor = '#6b4226', grainColor = '#4a2b17'): THREE.CanvasTexture {
  const { canvas, ctx } = createCanvas(256);
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = grainColor;
  ctx.lineWidth = 2;
  for (let y = 4; y < 256; y += 10) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(85, y + 3, 170, y - 3, 256, y);
    ctx.stroke();
  }
  return finalizeTexture(canvas, 2, 2, true);
}

export function createTerrainTexture(lowColor = '#6e8c57', highColor = '#9b8d6a'): THREE.CanvasTexture {
  const { canvas, ctx } = createCanvas(512);
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, lowColor);
  grad.addColorStop(0.55, '#7c9361');
  grad.addColorStop(1, highColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle topographic contour lines
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1.5;
  for (let i = 1; i <= 10; i++) {
    ctx.beginPath();
    ctx.ellipse(256, 256, i * 24, i * 19, 0.3, 0, Math.PI * 2);
    ctx.stroke();
  }
  return finalizeTexture(canvas, 1, 1, true);
}

export function createWaterTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = createCanvas(256);
  ctx.fillStyle = '#2d6d8e';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  for (let y = 12; y < 256; y += 22) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.quadraticCurveTo(64, y - 5, 128, y);
    ctx.quadraticCurveTo(192, y + 5, 256, y);
    ctx.stroke();
  }
  return finalizeTexture(canvas, 3, 3, true);
}
