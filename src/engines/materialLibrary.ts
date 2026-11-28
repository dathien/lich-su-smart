import * as THREE from 'three';

type CanvasPainter = (ctx: CanvasRenderingContext2D, w: number, h: number) => void;

export class MaterialLibrary {
  private materials = new Map<string, THREE.Material>();
  private textures: THREE.Texture[] = [];
  private maxAnisotropy: number;

  constructor(renderer?: THREE.WebGLRenderer) {
    this.maxAnisotropy = renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 4;
  }

  private makeCanvasTexture(
    size: number,
    painter: CanvasPainter,
    options: { srgb?: boolean; repeat?: [number, number] } = {},
  ): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    painter(ctx, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = options.srgb === false ? THREE.NoColorSpace : THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    if (options.repeat) {
      tex.repeat.set(options.repeat[0], options.repeat[1]);
    }
    tex.anisotropy = this.maxAnisotropy;
    tex.needsUpdate = true;
    this.textures.push(tex);
    return tex;
  }

  private cached<T extends THREE.Material>(key: string, factory: () => T): T {
    const existing = this.materials.get(key);
    if (existing) return existing as T;
    const created = factory();
    this.materials.set(key, created);
    return created;
  }

  /** High-resolution museum-verified Ngọc Lũ Đông Sơn bronze drum face (1024px) */
  getDongSonFace(): THREE.MeshStandardMaterial {
    return this.cached('dongSonFace', () => {
      const albedo = this.makeCanvasTexture(1024, (ctx, w, h) => {
        const cx = w / 2;
        const cy = h / 2;
        const R = w * 0.485;

        // Aged bronze base radial gradient with warm patina
        const bg = ctx.createRadialGradient(cx, cy, R * 0.04, cx, cy, R);
        bg.addColorStop(0, '#8d6c3d');
        bg.addColorStop(0.28, '#6e5430');
        bg.addColorStop(0.62, '#5c4627');
        bg.addColorStop(0.86, '#4c3e26');
        bg.addColorStop(1, '#3b3322');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // Subtle verdigris mineral patina speckles
        for (let i = 0; i < 420; i++) {
          const ang = (i * 2.39996) % (Math.PI * 2);
          const rad = Math.sqrt((i + 1) / 420) * R * 0.98;
          ctx.fillStyle = i % 3 === 0 ? 'rgba(72, 114, 92, 0.14)' : 'rgba(182, 144, 78, 0.10)';
          ctx.beginPath();
          ctx.arc(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad, 4 + (i % 9), 0, Math.PI * 2);
          ctx.fill();
        }

        // Helper for concentric ring lines
        const drawRing = (r: number, lw = 2.5, color = '#d6b26d') => {
          ctx.strokeStyle = color;
          ctx.lineWidth = lw;
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.stroke();
        };

        // 1. Center raised 14-ray sun star (Ngọc Lũ signature)
        const rays = 14;
        const outerStar = R * 0.24;
        const innerStar = R * 0.095;
        ctx.fillStyle = '#d8b56c';
        ctx.strokeStyle = '#332512';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (let i = 0; i < rays * 2; i++) {
          const r = i % 2 === 0 ? outerStar : innerStar;
          const a = (i * Math.PI) / rays - Math.PI / 2;
          const x = cx + Math.cos(a) * r;
          const y = cy + Math.sin(a) * r;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Central sun boss highlight
        const bossGrad = ctx.createRadialGradient(cx - 8, cy - 8, 4, cx, cy, innerStar);
        bossGrad.addColorStop(0, '#efd28f');
        bossGrad.addColorStop(0.7, '#b58d47');
        bossGrad.addColorStop(1, '#5e4621');
        ctx.fillStyle = bossGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, innerStar * 0.92, 0, Math.PI * 2);
        ctx.fill();

        // Alternating feathered-peacock V-motifs between sun rays
        ctx.strokeStyle = '#cca75e';
        ctx.lineWidth = 2;
        for (let i = 0; i < rays; i++) {
          const aMid = ((i + 0.5) * 2 * Math.PI) / rays - Math.PI / 2;
          for (let k = 0; k < 3; k++) {
            const rk = innerStar * 1.18 + k * 14;
            const spread = 0.14 - k * 0.025;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(aMid - spread) * (rk + 12), cy + Math.sin(aMid - spread) * (rk + 12));
            ctx.lineTo(cx + Math.cos(aMid) * rk, cy + Math.sin(aMid) * rk);
            ctx.lineTo(cx + Math.cos(aMid + spread) * (rk + 12), cy + Math.sin(aMid + spread) * (rk + 12));
            ctx.stroke();
          }
        }

        // Band 2-4: Concentric dotted, sawtooth, and tangent-circle rings
        const ringRadii = [0.255, 0.295, 0.34, 0.38, 0.54, 0.58, 0.75, 0.80, 0.86, 0.92, 0.97];
        ringRadii.forEach((f, idx) => drawRing(R * f, idx % 2 === 0 ? 3 : 2, '#c8a15a'));

        // Dotted / comb-tooth band (r = 0.255..0.295)
        ctx.strokeStyle = '#d4b169';
        ctx.lineWidth = 2;
        for (let i = 0; i < 96; i++) {
          const a = (i / 96) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a) * R * 0.26, cy + Math.sin(a) * R * 0.26);
          ctx.lineTo(cx + Math.cos(a) * R * 0.29, cy + Math.sin(a) * R * 0.29);
          ctx.stroke();
        }

        // Tangent dotted circles band (r = 0.30..0.34 & 0.80..0.86)
        const drawCircleBand = (radiusFrac: number, count: number, dotR: number) => {
          ctx.strokeStyle = '#d7b570';
          ctx.fillStyle = '#e7c985';
          ctx.lineWidth = 1.8;
          for (let i = 0; i < count; i++) {
            const a = (i / count) * Math.PI * 2;
            const px = cx + Math.cos(a) * R * radiusFrac;
            const py = cy + Math.sin(a) * R * radiusFrac;
            ctx.beginPath();
            ctx.arc(px, py, dotR, 0, Math.PI * 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(px, py, dotR * 0.3, 0, Math.PI * 2);
            ctx.fill();
          }
        };
        drawCircleBand(0.318, 42, 6.5);
        drawCircleBand(0.83, 68, 8);

        // Narrative cultural band (r = 0.39..0.53): Stilt houses, pounding rice, festival dancers
        ctx.strokeStyle = '#dfbe78';
        ctx.fillStyle = '#c8a258';
        ctx.lineWidth = 2.4;
        const scenes = 8;
        for (let i = 0; i < scenes; i++) {
          const a = (i / scenes) * Math.PI * 2;
          ctx.save();
          ctx.translate(cx + Math.cos(a) * R * 0.46, cy + Math.sin(a) * R * 0.46);
          ctx.rotate(a + Math.PI / 2);
          if (i % 2 === 0) {
            // Curved boat-roofed Dong Son stilt house (nhà sàn mái cong)
            ctx.beginPath();
            ctx.moveTo(-34, -12);
            ctx.quadraticCurveTo(0, 2, 34, -12);
            ctx.lineTo(24, 6);
            ctx.lineTo(-24, 6);
            ctx.closePath();
            ctx.stroke();
            // Stilts
            [-18, -6, 6, 18].forEach((sx) => {
              ctx.beginPath();
              ctx.moveTo(sx, 6);
              ctx.lineTo(sx, 24);
              ctx.stroke();
            });
          } else {
            // Feathered festival figures / dancers with plumed headdresses
            [-22, 0, 22].forEach((fx) => {
              ctx.beginPath();
              ctx.arc(fx, -10, 4.5, 0, Math.PI * 2);
              ctx.fill();
              ctx.beginPath();
              ctx.moveTo(fx, -5);
              ctx.lineTo(fx, 14);
              ctx.moveTo(fx - 9, 2);
              ctx.lineTo(fx + 9, -2);
              ctx.moveTo(fx, 14);
              ctx.lineTo(fx - 6, 24);
              ctx.moveTo(fx, 14);
              ctx.lineTo(fx + 6, 24);
              // Feather plume
              ctx.moveTo(fx, -14);
              ctx.quadraticCurveTo(fx + 8, -24, fx + 14, -20);
              ctx.stroke();
            });
          }
          ctx.restore();
        }

        // Signature band: 18 counter-clockwise flying Lạc birds (Chim Lạc) (r = 0.59..0.74)
        const birds = 18;
        ctx.strokeStyle = '#e4c57e';
        ctx.fillStyle = '#cfa85d';
        ctx.lineWidth = 2.4;
        for (let i = 0; i < birds; i++) {
          const a = (i / birds) * Math.PI * 2;
          ctx.save();
          ctx.translate(cx + Math.cos(a) * R * 0.665, cy + Math.sin(a) * R * 0.665);
          // Flying counter-clockwise
          ctx.rotate(a - Math.PI / 2);
          // Elongated stylized bird body + long beak + trailing tail + swept wings
          ctx.beginPath();
          ctx.moveTo(26, -2); // long beak tip
          ctx.lineTo(8, -4); // head
          ctx.quadraticCurveTo(0, -16, -8, -22); // upper wing
          ctx.quadraticCurveTo(-2, -6, -18, 0); // back to tail
          ctx.lineTo(-26, 6); // forked tail
          ctx.lineTo(-14, 4);
          ctx.quadraticCurveTo(-4, 15, -10, 22); // lower wing
          ctx.quadraticCurveTo(4, 8, 12, 2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // Eye dot
          ctx.fillStyle = '#362712';
          ctx.beginPath();
          ctx.arc(11, -2, 1.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#cfa85d';
          ctx.restore();
        }

        // Outer comb teeth & sawtooth border (r = 0.86..0.97)
        ctx.strokeStyle = '#cfa960';
        ctx.lineWidth = 2;
        for (let i = 0; i < 160; i++) {
          const a = (i / 160) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a) * R * 0.87, cy + Math.sin(a) * R * 0.87);
          ctx.lineTo(cx + Math.cos(a) * R * 0.915, cy + Math.sin(a) * R * 0.915);
          ctx.stroke();
        }
        for (let i = 0; i < 90; i++) {
          const a1 = (i / 90) * Math.PI * 2;
          const a2 = ((i + 0.5) / 90) * Math.PI * 2;
          const a3 = ((i + 1) / 90) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a1) * R * 0.925, cy + Math.sin(a1) * R * 0.925);
          ctx.lineTo(cx + Math.cos(a2) * R * 0.965, cy + Math.sin(a2) * R * 0.965);
          ctx.lineTo(cx + Math.cos(a3) * R * 0.925, cy + Math.sin(a3) * R * 0.925);
          ctx.stroke();
        }
      });

      // Matching bump map for engraved bronze relief
      const bump = this.makeCanvasTexture(
        512,
        (ctx, w, h) => {
          const cx = w / 2;
          const cy = h / 2;
          const R = w * 0.485;
          ctx.fillStyle = '#606060';
          ctx.fillRect(0, 0, w, h);
          // Raised center star
          ctx.fillStyle = '#e0e0e0';
          ctx.beginPath();
          for (let i = 0; i < 28; i++) {
            const r = i % 2 === 0 ? R * 0.24 : R * 0.095;
            const a = (i * Math.PI) / 14 - Math.PI / 2;
            const x = cx + Math.cos(a) * r;
            const y = cy + Math.sin(a) * r;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#d4d4d4';
          ctx.lineWidth = 3;
          [0.255, 0.295, 0.34, 0.38, 0.54, 0.58, 0.75, 0.80, 0.86, 0.92].forEach((f) => {
            ctx.beginPath();
            ctx.arc(cx, cy, R * f, 0, Math.PI * 2);
            ctx.stroke();
          });
        },
        { srgb: false },
      );

      return new THREE.MeshStandardMaterial({
        map: albedo,
        bumpMap: bump,
        bumpScale: 0.045,
        metalness: 0.74,
        roughness: 0.34,
      });
    });
  }

  getDongSonBody(): THREE.MeshStandardMaterial {
    return this.cached('dongSonBody', () => {
      const albedo = this.makeCanvasTexture(
        512,
        (ctx, w, h) => {
          const g = ctx.createLinearGradient(0, 0, 0, h);
          g.addColorStop(0, '#5a4526');
          g.addColorStop(0.25, '#6d5531');
          g.addColorStop(0.55, '#524127');
          g.addColorStop(0.85, '#463a25');
          g.addColorStop(1, '#393121');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);

          // Horizontal cast relief bands (boats on tang, geometric lines on body)
          const bandYs = [0.12, 0.2, 0.36, 0.44, 0.62, 0.7, 0.86];
          ctx.strokeStyle = '#caa259';
          ctx.lineWidth = 3;
          bandYs.forEach((fy) => {
            ctx.beginPath();
            ctx.moveTo(0, h * fy);
            ctx.lineTo(w, h * fy);
            ctx.stroke();
          });

          // Stylized Dong Son boats along upper tang band
          ctx.strokeStyle = '#d9b56c';
          ctx.lineWidth = 2.5;
          for (let i = 0; i < 4; i++) {
            const bx = (i + 0.5) * (w / 4);
            const by = h * 0.28;
            ctx.beginPath();
            ctx.moveTo(bx - 48, by - 10);
            ctx.quadraticCurveTo(bx, by + 16, bx + 48, by - 12);
            ctx.stroke();
            for (let p = -28; p <= 28; p += 14) {
              ctx.beginPath();
              ctx.moveTo(bx + p, by - 2);
              ctx.lineTo(bx + p, by - 18);
              ctx.stroke();
            }
          }

          // Vertical warrior panels on waist
          for (let i = 0; i < 8; i++) {
            const px = (i / 8) * w + 12;
            ctx.strokeRect(px, h * 0.46, w / 8 - 24, h * 0.14);
          }

          // Subtle patina oxidation patches
          for (let i = 0; i < 160; i++) {
            ctx.fillStyle = i % 2 === 0 ? 'rgba(67, 112, 90, 0.16)' : 'rgba(176, 138, 72, 0.1)';
            ctx.beginPath();
            ctx.arc((i * 73) % w, (i * 137) % h, 5 + (i % 10), 0, Math.PI * 2);
            ctx.fill();
          }
        },
        { repeat: [2, 1] },
      );

      const bump = this.makeCanvasTexture(
        256,
        (ctx, w, h) => {
          ctx.fillStyle = '#757575';
          ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = '#dcdcdc';
          ctx.lineWidth = 3;
          [0.12, 0.2, 0.36, 0.44, 0.62, 0.7, 0.86].forEach((fy) => {
            ctx.beginPath();
            ctx.moveTo(0, h * fy);
            ctx.lineTo(w, h * fy);
            ctx.stroke();
          });
        },
        { srgb: false, repeat: [2, 1] },
      );

      return new THREE.MeshStandardMaterial({
        map: albedo,
        bumpMap: bump,
        bumpScale: 0.035,
        metalness: 0.72,
        roughness: 0.38,
      });
    });
  }

  getStoneMasonry(
    variant: 'giza' | 'great_wall' | 'great_wall_brick' | 'champa_brick' | 'sandstone' | 'industrial_brick',
    repeat: [number, number] = [3, 2],
  ): THREE.MeshStandardMaterial {
    const key = `masonry_${variant}_${repeat[0]}_${repeat[1]}`;
    return this.cached(key, () => {
      const palettes: Record<
        typeof variant,
        { base: string; mortar: string; tones: string[]; rows: number; cols: number; rough: number }
      > = {
        giza: {
          base: '#d4b483',
          mortar: '#8d744d',
          tones: ['#d9bc8c', '#c9a672', '#dfC599', '#bfa06e'],
          rows: 14,
          cols: 7,
          rough: 0.88,
        },
        great_wall: {
          base: '#9b9589',
          mortar: '#5c5850',
          tones: ['#a8a194', '#8e887c', '#b4ac9d', '#7f7a6f'],
          rows: 12,
          cols: 6,
          rough: 0.86,
        },
        great_wall_brick: {
          base: '#75736e',
          mortar: '#4a4844',
          tones: ['#7f7d77', '#6c6a65', '#87847d', '#62605b'],
          rows: 16,
          cols: 8,
          rough: 0.84,
        },
        champa_brick: {
          base: '#9f4a32',
          mortar: '#6d2f1e',
          tones: ['#a95238', '#8f3f29', '#b55d40', '#7e3623'],
          rows: 20,
          cols: 8,
          rough: 0.82,
        },
        sandstone: {
          base: '#b8a991',
          mortar: '#7e725e',
          tones: ['#c3b49b', '#a99a82', '#cbbca4', '#9c8d76'],
          rows: 10,
          cols: 5,
          rough: 0.8,
        },
        industrial_brick: {
          base: '#8a4332',
          mortar: '#584e48',
          tones: ['#944b39', '#7d3a2b', '#6d392d', '#9e5440'],
          rows: 18,
          cols: 8,
          rough: 0.84,
        },
      };

      const p = palettes[variant];
      const albedo = this.makeCanvasTexture(
        512,
        (ctx, w, h) => {
          ctx.fillStyle = p.mortar;
          ctx.fillRect(0, 0, w, h);
          const bh = h / p.rows;
          const bw = w / p.cols;
          for (let r = 0; r < p.rows; r++) {
            const offset = (r % 2) * (bw * 0.5);
            for (let c = -1; c <= p.cols; c++) {
              const seed = (r * 31 + c * 17 + 99) & 255;
              ctx.fillStyle = p.tones[seed % p.tones.length];
              const pad = variant === 'champa_brick' ? 1.2 : 2.2;
              ctx.fillRect(c * bw + offset + pad, r * bh + pad, bw - pad * 2, bh - pad * 2);
              // Subtle weathering grain inside each stone block
              ctx.fillStyle = seed % 2 === 0 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.05)';
              ctx.fillRect(c * bw + offset + pad, r * bh + pad, bw - pad * 2, (bh - pad * 2) * 0.45);
            }
          }
        },
        { repeat },
      );

      const bump = this.makeCanvasTexture(
        256,
        (ctx, w, h) => {
          ctx.fillStyle = '#252525';
          ctx.fillRect(0, 0, w, h);
          const bh = h / p.rows;
          const bw = w / p.cols;
          for (let r = 0; r < p.rows; r++) {
            const offset = (r % 2) * (bw * 0.5);
            for (let c = -1; c <= p.cols; c++) {
              const shade = 185 + ((r * 19 + c * 29) % 45);
              ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
              ctx.fillRect(c * bw + offset + 1.5, r * bh + 1.5, bw - 3, bh - 3);
            }
          }
        },
        { srgb: false, repeat },
      );

      return new THREE.MeshStandardMaterial({
        map: albedo,
        bumpMap: bump,
        bumpScale: 0.045,
        roughness: p.rough,
        metalness: 0.04,
      });
    });
  }

  getGizaWhiteCasing(): THREE.MeshPhysicalMaterial {
    return this.cached('gizaWhiteCasing', () => {
      const tex = this.makeCanvasTexture(
        256,
        (ctx, w, h) => {
          ctx.fillStyle = '#efe7d6';
          ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = 'rgba(182, 166, 138, 0.35)';
          ctx.lineWidth = 1.5;
          for (let y = 0; y < h; y += 32) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(w, y);
            ctx.stroke();
          }
        },
        { repeat: [4, 4] },
      );
      return new THREE.MeshPhysicalMaterial({
        map: tex,
        color: '#f5efe2',
        roughness: 0.38,
        metalness: 0.02,
        clearcoat: 0.18,
        clearcoatRoughness: 0.4,
      });
    });
  }

  getGoldApex(): THREE.MeshStandardMaterial {
    return this.cached(
      'goldApex',
      () =>
        new THREE.MeshStandardMaterial({
          color: '#e5be60',
          metalness: 0.88,
          roughness: 0.22,
        }),
    );
  }

  getMarbleDoric(): THREE.MeshStandardMaterial {
    return this.cached('marbleDoric', () => {
      const tex = this.makeCanvasTexture(256, (ctx, w, h) => {
        ctx.fillStyle = '#e7dfd1';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = 'rgba(176, 162, 142, 0.26)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 16; i++) {
          ctx.beginPath();
          ctx.moveTo(0, (i / 16) * h);
          ctx.bezierCurveTo(w * 0.3, (i / 16) * h + 12, w * 0.7, (i / 16) * h - 10, w, (i / 16) * h + 4);
          ctx.stroke();
        }
      });
      return new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.56,
        metalness: 0.03,
      });
    });
  }

  getGlazedRoof(variant: 'yellow' | 'green' | 'terracotta', repeat: [number, number] = [4, 2]): THREE.MeshPhysicalMaterial {
    const key = `roof_${variant}_${repeat[0]}_${repeat[1]}`;
    return this.cached(key, () => {
      const colors = {
        yellow: { main: '#c99326', ridge: '#e3b247', groove: '#875c12', clearcoat: 0.65, rough: 0.28 },
        green: { main: '#2e6f56', ridge: '#458f72', groove: '#1b4736', clearcoat: 0.62, rough: 0.3 },
        terracotta: { main: '#9b442d', ridge: '#b5563c', groove: '#672919', clearcoat: 0.14, rough: 0.72 },
      }[variant];

      const tex = this.makeCanvasTexture(
        256,
        (ctx, w, h) => {
          ctx.fillStyle = colors.main;
          ctx.fillRect(0, 0, w, h);
          const cols = 12;
          const cw = w / cols;
          for (let c = 0; c < cols; c++) {
            const gx = ctx.createLinearGradient(c * cw, 0, (c + 1) * cw, 0);
            gx.addColorStop(0, colors.groove);
            gx.addColorStop(0.5, colors.ridge);
            gx.addColorStop(1, colors.groove);
            ctx.fillStyle = gx;
            ctx.fillRect(c * cw, 0, cw, h);
          }
          ctx.strokeStyle = 'rgba(0,0,0,0.22)';
          ctx.lineWidth = 2;
          for (let y = 0; y < h; y += 24) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(w, y);
            ctx.stroke();
          }
        },
        { repeat },
      );

      const bump = this.makeCanvasTexture(
        128,
        (ctx, w, h) => {
          const cols = 12;
          const cw = w / cols;
          for (let c = 0; c < cols; c++) {
            const gx = ctx.createLinearGradient(c * cw, 0, (c + 1) * cw, 0);
            gx.addColorStop(0, '#303030');
            gx.addColorStop(0.5, '#f0f0f0');
            gx.addColorStop(1, '#303030');
            ctx.fillStyle = gx;
            ctx.fillRect(c * cw, 0, cw, h);
          }
        },
        { srgb: false, repeat },
      );

      return new THREE.MeshPhysicalMaterial({
        map: tex,
        bumpMap: bump,
        bumpScale: 0.04,
        roughness: colors.rough,
        metalness: 0.08,
        clearcoat: colors.clearcoat,
        clearcoatRoughness: 0.25,
      });
    });
  }

  getTimber(variant: 'dark_lim' | 'lacquer_red' | 'warm_teak' = 'dark_lim'): THREE.MeshStandardMaterial {
    return this.cached(`timber_${variant}`, () => {
      const pal = {
        dark_lim: { bg: '#4e3524', grain: '#372316', rough: 0.72 },
        lacquer_red: { bg: '#7d241c', grain: '#5e1812', rough: 0.42 },
        warm_teak: { bg: '#8a5d38', grain: '#6a4324', rough: 0.65 },
      }[variant];

      const tex = this.makeCanvasTexture(256, (ctx, w, h) => {
        ctx.fillStyle = pal.bg;
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = pal.grain;
        ctx.lineWidth = 2;
        for (let i = 0; i < 48; i++) {
          const x = (i / 48) * w;
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.bezierCurveTo(x + 4, h * 0.35, x - 4, h * 0.65, x, h);
          ctx.stroke();
        }
      });

      return new THREE.MeshStandardMaterial({
        map: tex,
        roughness: pal.rough,
        metalness: 0.05,
      });
    });
  }

  getMetal(variant: 'cast_iron' | 'copper' | 'brass' | 'steel'): THREE.MeshStandardMaterial {
    return this.cached(`metal_${variant}`, () => {
      const cfg = {
        cast_iron: { color: '#3a3f46', metalness: 0.82, roughness: 0.42 },
        copper: { color: '#b8683b', metalness: 0.86, roughness: 0.28 },
        brass: { color: '#cca24c', metalness: 0.88, roughness: 0.25 },
        steel: { color: '#9ca5b0', metalness: 0.85, roughness: 0.3 },
      }[variant];
      return new THREE.MeshStandardMaterial(cfg);
    });
  }

  getWater(variant: 'river' | 'lotus' | 'moat' = 'river'): THREE.MeshPhysicalMaterial {
    return this.cached(`water_${variant}`, () => {
      const bump = this.makeCanvasTexture(
        256,
        (ctx, w, h) => {
          ctx.fillStyle = '#808080';
          ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = '#bcbcbc';
          ctx.lineWidth = 2;
          for (let y = 0; y < h; y += 16) {
            ctx.beginPath();
            for (let x = 0; x <= w; x += 16) {
              const dy = Math.sin((x / w) * Math.PI * 4 + y * 0.2) * 4;
              if (x === 0) ctx.moveTo(x, y + dy);
              else ctx.lineTo(x, y + dy);
            }
            ctx.stroke();
          }
        },
        { srgb: false, repeat: [4, 4] },
      );

      const colors = {
        river: '#2c6d7d',
        lotus: '#2a625c',
        moat: '#356a74',
      };
      return new THREE.MeshPhysicalMaterial({
        color: colors[variant],
        bumpMap: bump,
        bumpScale: 0.025,
        roughness: 0.14,
        metalness: 0.08,
        clearcoat: 0.85,
        clearcoatRoughness: 0.12,
        transparent: true,
        opacity: 0.86,
      });
    });
  }

  getSimplePBR(
    key: string,
    color: string,
    roughness = 0.82,
    metalness = 0.05,
    extra?: Partial<THREE.MeshStandardMaterialParameters>,
  ): THREE.MeshStandardMaterial {
    return this.cached(`simple_${key}`, () =>
      new THREE.MeshStandardMaterial({
        color,
        roughness,
        metalness,
        ...extra,
      }),
    );
  }

  dispose() {
    this.materials.forEach((m) => m.dispose());
    this.materials.clear();
    this.textures.forEach((t) => t.dispose());
    this.textures = [];
  }
}
