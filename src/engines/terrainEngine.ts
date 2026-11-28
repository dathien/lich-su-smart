import * as THREE from 'three';

export type TerrainPreset =
  | 'chi_lang_valley'
  | 'bach_dang_estuary'
  | 'dien_bien_phu_basin'
  | 'ngoc_hoi_plain'
  | 'vietnam_spring_1975'
  | 'great_wall_ridge'
  | 'giza_desert'
  | 'acropolis_rock'
  | 'my_son_valley'
  | 'co_loa_delta'
  | 'heritage_courtyard'
  | 'museum_studio';

export interface TerrainResult {
  group: THREE.Group;
  terrainMesh: THREE.Mesh;
  contourLines: THREE.LineSegments;
  heightAt: (x: number, z: number) => number;
  width: number;
  depth: number;
  scatterVegetation: (opts: {
    count: number;
    minY: number;
    maxY: number;
    maxSlope?: number;
    style: 'tropical' | 'pine' | 'shrub';
    avoid?: (x: number, z: number) => boolean;
    seed?: number;
  }) => THREE.Group;
  scatterRocks: (opts: {
    count: number;
    minY: number;
    maxY: number;
    color?: string;
    avoid?: (x: number, z: number) => boolean;
    seed?: number;
  }) => THREE.InstancedMesh;
}

// Deterministic hash-based 2D value noise + FBM
function hash2(ix: number, iz: number, seed: number): number {
  const n = Math.sin(ix * 127.1 + iz * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothNoise(x: number, z: number, seed: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz, seed);
  const b = hash2(ix + 1, iz, seed);
  const c = hash2(ix, iz + 1, seed);
  const d = hash2(ix + 1, iz + 1, seed);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

export function fbm(x: number, z: number, seed = 1, octaves = 4): number {
  let val = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    val += amp * smoothNoise(x * freq, z * freq, seed + i * 19);
    norm += amp;
    freq *= 2.04;
    amp *= 0.48;
  }
  return val / norm;
}

export function ridgeNoise(x: number, z: number, seed = 7, octaves = 4): number {
  let val = 0;
  let amp = 0.55;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    const n = smoothNoise(x * freq, z * freq, seed + i * 23);
    const r = 1 - Math.abs(n * 2 - 1);
    val += amp * r * r;
    norm += amp;
    freq *= 2.05;
    amp *= 0.5;
  }
  return val / norm;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/** Creates the height function + color ramp for each historical landscape */
function getTerrainSpec(preset: TerrainPreset): {
  width: number;
  depth: number;
  contourInterval: number;
  heightAt: (x: number, z: number) => number;
  colorAt: (x: number, z: number, y: number, slope: number) => THREE.Color;
} {
  const c = new THREE.Color();

  switch (preset) {
    case 'chi_lang_valley': {
      // Cai Kinh vertical karst cliffs on West (x < -1.8), Bao Dai forested ridge on East (x > 2.2),
      // narrow fertile oval valley with winding Thuong River down the middle
      const heightAt = (x: number, z: number) => {
        const riverCenter = Math.sin(z * 0.36) * 0.85 + 0.25;
        const distRiver = Math.abs(x - riverCenter);
        const valleyPinch = 1.0 - 0.28 * Math.exp(-((z + 3.2) * (z + 3.2)) / 3.5) - 0.22 * Math.exp(-((z - 3.6) * (z - 3.6)) / 4.2);

        // West Cai Kinh steep karst limestone wall
        const westMask = smoothstep(-1.1 * valleyPinch, -3.5 * valleyPinch, x);
        const westKarst = westMask * (2.6 + ridgeNoise(x * 0.55, z * 0.52, 11) * 2.4);

        // East Bao Dai layered mountain ridge
        const eastMask = smoothstep(1.3 * valleyPinch, 4.4 * valleyPinch, x);
        const eastRidge = eastMask * (1.7 + fbm(x * 0.45, z * 0.45, 29) * 1.9);

        // Subtle Ma Yen hillock inside valley
        const maYen = 0.42 * Math.exp(-((x - 0.9) * (x - 0.9) + (z - 0.4) * (z - 0.4)) / 1.1);

        // Gentle valley undulation + carved Thuong river channel
        const floor = (fbm(x * 0.6, z * 0.6, 5) - 0.45) * 0.25;
        const riverCarve = -0.45 * Math.exp(-(distRiver * distRiver) / 0.38);

        return floor + maYen + westKarst + eastRidge + riverCarve;
      };
      return {
        width: 15,
        depth: 15,
        contourInterval: 0.45,
        heightAt,
        colorAt: (_x, _z, y, slope) => {
          if (y < -0.15) return c.set('#8f8367'); // riverbed silt
          if (slope > 0.58 && y > 0.85) return c.set('#7a7d79'); // exposed Cai Kinh limestone karst cliff
          if (y > 2.3) return c.set('#4c6b45'); // highland karst forest
          if (y > 0.65) return c.set('#5c7c48'); // mountain slope forest
          return c.set('#80965a'); // fertile Chi Lang valley meadow
        },
      };
    }

    case 'great_wall_ridge': {
      // Dramatic winding mountain crest where the Great Wall follows zRidge(x)
      const heightAt = (x: number, z: number) => {
        const ridgeZ = Math.sin(x * 0.42) * 2.15 + Math.cos(x * 0.22) * 0.55;
        const distFromRidge = Math.abs(z - ridgeZ);
        const spineHeight = 2.0 + Math.sin(x * 0.55 + 0.6) * 0.85 + Math.cos(x * 0.28) * 0.45;
        const ridgeProfile = spineHeight * Math.exp(-(distFromRidge * distFromRidge) / 10.5);
        // Secondary distant mountain ranges
        const backMountain =
          smoothstep(2.4, 6.2, Math.abs(z - ridgeZ)) * (1.25 + ridgeNoise(x * 0.4, z * 0.4, 41) * 1.65);
        const detail = (fbm(x * 0.65, z * 0.65, 17) - 0.5) * 0.55;
        return ridgeProfile + backMountain + detail - 0.5;
      };
      return {
        width: 16,
        depth: 14,
        contourInterval: 0.42,
        heightAt,
        colorAt: (_x, _z, y, slope) => {
          if (slope > 0.52) return c.set('#857f73'); // rocky mountain outcrop
          if (y > 1.8) return c.set('#737d53'); // high ridge grass/scrub
          if (y > 0.7) return c.set('#566c42'); // green-autumn slope
          return c.set('#445b39'); // deep mountain valley
        },
      };
    }

    case 'giza_desert': {
      // Flat limestone plateau center for pyramids + gently rolling Sahara dunes around perimeter
      const heightAt = (x: number, z: number) => {
        const distCenter = Math.hypot(x * 0.85, z);
        const plateauMask = smoothstep(3.8, 7.2, distCenter);
        const duneWaves =
          Math.sin(x * 0.55 + z * 0.35) * 0.38 +
          Math.cos(x * 0.28 - z * 0.52) * 0.28 +
          (fbm(x * 0.5, z * 0.5, 9) - 0.5) * 0.45;
        const subtlePlateau = (fbm(x * 0.7, z * 0.7, 3) - 0.5) * 0.08;
        return subtlePlateau + plateauMask * (0.28 + duneWaves);
      };
      return {
        width: 17,
        depth: 17,
        contourInterval: 0.25,
        heightAt,
        colorAt: (_x, _z, y, slope) => {
          if (slope > 0.28) return c.set('#c4a06c');
          if (y > 0.35) return c.set('#dfbe86');
          return c.set('#d5b179');
        },
      };
    }

    case 'bach_dang_estuary': {
      // Wide tidal river channel with karst hills/mangrove banks on both sides
      const heightAt = (x: number, z: number) => {
        const channelCenter = Math.sin(z * 0.34) * 0.9;
        const distChannel = Math.abs(x - channelCenter);
        const bankMask = smoothstep(2.3, 4.4, distChannel);
        const karstHills = bankMask * (1.15 + ridgeNoise(x * 0.55, z * 0.52, 61) * 2.15);
        const riverBed = -0.65 * (1 - smoothstep(1.8, 3.0, distChannel));
        const micro = (fbm(x * 0.7, z * 0.7, 15) - 0.5) * 0.16;
        return riverBed + karstHills + micro;
      };
      return {
        width: 15,
        depth: 15,
        contourInterval: 0.4,
        heightAt,
        colorAt: (_x, _z, y, slope) => {
          if (y < -0.1) return c.set('#6d624c'); // tidal mudflat
          if (y < 0.28) return c.set('#968868'); // sandy tidal bank
          if (slope > 0.55) return c.set('#7c7d78'); // Ha Long / Bach Dang karst rock
          return c.set('#557546'); // coastal lush foliage
        },
      };
    }

    case 'dien_bien_phu_basin': {
      // Broad oval Muong Thanh valley ringed by steep Northwest mountains + sculpted A1/Him Lam/Doc Lap hills
      const heightAt = (x: number, z: number) => {
        const ovalR = Math.hypot(x * 1.15, z * 0.78);
        const rimMask = smoothstep(3.3, 6.2, ovalR);
        const mountains = rimMask * (1.85 + ridgeNoise(x * 0.52, z * 0.48, 73) * 2.15);

        // Eastern inner hills (Đồi A1, Him Lam, Độc Lập)
        const a1 = 0.85 * Math.exp(-((x - 1.9) * (x - 1.9) + (z - 0.5) * (z - 0.5)) / 0.85);
        const himLam = 0.92 * Math.exp(-((x - 2.3) * (x - 2.3) + (z + 2.1) * (z + 2.1)) / 0.95);
        const docLap = 0.82 * Math.exp(-((x + 0.4) * (x + 0.4) + (z + 3.1) * (z + 3.1)) / 0.88);

        // Nam Rom river channel running N-S slightly west of center
        const riverX = -0.35 + Math.sin(z * 0.45) * 0.35;
        const riverCarve = -0.26 * Math.exp(-((x - riverX) * (x - riverX)) / 0.18) * (1 - rimMask);

        const micro = (fbm(x * 0.6, z * 0.6, 33) - 0.5) * 0.14;
        return mountains + a1 + himLam + docLap + riverCarve + micro;
      };
      return {
        width: 15,
        depth: 15,
        contourInterval: 0.42,
        heightAt,
        colorAt: (_x, _z, y, slope) => {
          if (y < -0.08) return c.set('#7d755c');
          if (slope > 0.55) return c.set('#7d725b');
          if (y > 1.7) return c.set('#45653d');
          if (y > 0.45) return c.set('#5e7d47');
          return c.set('#8ca260'); // Muong Thanh valley floor
        },
      };
    }

    case 'ngoc_hoi_plain': {
      // Red River alluvial plain with Go Dong Da mound & gentle riverside levees
      const heightAt = (x: number, z: number) => {
        const dongDa = 0.72 * Math.exp(-((x + 2.1) * (x + 2.1) + (z + 0.6) * (z + 0.6)) / 1.45);
        const levee = 0.26 * Math.exp(-((x - 3.6) * (x - 3.6)) / 1.4);
        const riverCarve = -0.45 * smoothstep(3.9, 5.4, x);
        const micro = (fbm(x * 0.55, z * 0.55, 21) - 0.5) * 0.16;
        return dongDa + levee + riverCarve + micro;
      };
      return {
        width: 15,
        depth: 14,
        contourInterval: 0.22,
        heightAt,
        colorAt: (_x, _z, y) => {
          if (y < -0.15) return c.set('#8c7a5c');
          if (y > 0.35) return c.set('#5e7c48');
          return c.set('#7d9458');
        },
      };
    }

    case 'vietnam_spring_1975': {
      // Sculpted relief of Central Highlands (Tây Nguyên) -> Central Coast (Huế/Đà Nẵng) -> Mekong/Sài Gòn South
      const heightAt = (x: number, z: number) => {
        // S-curve landmass spine
        const coastEast = 1.65 + Math.sin(z * 0.35) * 0.9;
        const landMask = 1 - smoothstep(coastEast - 0.5, coastEast + 1.1, x);
        const seaDepth = -0.42 * (1 - landMask);
        // Truong Son & Central Highlands plateau in the West/Center
        const highlandMask = smoothstep(-0.2, -2.8, x) * (1 - smoothstep(2.5, 5.0, z));
        const mountains = highlandMask * (1.25 + ridgeNoise(x * 0.55, z * 0.5, 88) * 1.35);
        // Southern alluvial plain around z > 2.4
        const plainBase = landMask * (0.2 + (fbm(x * 0.5, z * 0.5, 44) - 0.4) * 0.18);
        return seaDepth + plainBase + mountains;
      };
      return {
        width: 14,
        depth: 16,
        contourInterval: 0.35,
        heightAt,
        colorAt: (_x, _z, y, slope) => {
          if (y < -0.05) return c.set('#5d808c'); // sea shelf
          if (y < 0.14) return c.set('#c4b28a'); // sandy coastline
          if (slope > 0.45) return c.set('#7a7463');
          if (y > 1.15) return c.set('#4c6b41'); // Truong Son highlands
          return c.set('#749154'); // coastal & southern plains
        },
      };
    }

    case 'my_son_valley': {
      // Sacred lush mountain valley bowl surrounding Champa sanctuary
      const heightAt = (x: number, z: number) => {
        const r = Math.hypot(x, z);
        const bowl = smoothstep(3.6, 6.8, r) * (1.6 + ridgeNoise(x * 0.5, z * 0.5, 51) * 1.9);
        const micro = (fbm(x * 0.65, z * 0.65, 19) - 0.5) * 0.14;
        return bowl + micro;
      };
      return {
        width: 15,
        depth: 15,
        contourInterval: 0.4,
        heightAt,
        colorAt: (_x, _z, y, slope) => {
          if (slope > 0.52) return c.set('#75746b');
          if (y > 1.1) return c.set('#44643b');
          return c.set('#6b854d');
        },
      };
    }

    case 'acropolis_rock': {
      // Elevated flat-topped limestone Acropolis rock outcrop
      const heightAt = (x: number, z: number) => {
        const rx = x / 4.4;
        const rz = z / 3.1;
        const dist = Math.hypot(rx, rz);
        const plateau = (1 - smoothstep(0.85, 1.35, dist)) * 1.45;
        const crag = (ridgeNoise(x * 0.8, z * 0.8, 37) - 0.4) * 0.38 * smoothstep(0.65, 1.2, dist);
        return plateau + crag - 0.25;
      };
      return {
        width: 15,
        depth: 13,
        contourInterval: 0.35,
        heightAt,
        colorAt: (_x, _z, y, slope) => {
          if (slope > 0.35) return c.set('#9b9180'); // exposed Acropolis limestone
          if (y > 1.0) return c.set('#bfb39c'); // summit rock terrace
          return c.set('#7c8257'); // Mediterranean olive scrub
        },
      };
    }

    case 'co_loa_delta': {
      // Flat alluvial delta with subtle river channel on south edge
      const heightAt = (x: number, z: number) => {
        const riverZ = 5.4 + Math.sin(x * 0.4) * 0.55;
        const riverCarve = -0.45 * Math.exp(-((z - riverZ) * (z - riverZ)) / 0.9);
        const micro = (fbm(x * 0.5, z * 0.5, 13) - 0.5) * 0.1;
        return micro + riverCarve;
      };
      return {
        width: 15,
        depth: 15,
        contourInterval: 0.25,
        heightAt,
        colorAt: (_x, _z, y) => {
          if (y < -0.1) return c.set('#80765c');
          return c.set('#7b9358');
        },
      };
    }

    case 'heritage_courtyard': {
      const heightAt = (x: number, z: number) => (fbm(x * 0.45, z * 0.45, 7) - 0.5) * 0.06;
      return {
        width: 15,
        depth: 15,
        contourInterval: 0.3,
        heightAt,
        colorAt: () => c.set('#758a54'),
      };
    }

    case 'museum_studio':
    default: {
      const heightAt = () => 0;
      return {
        width: 12,
        depth: 12,
        contourInterval: 0.5,
        heightAt,
        colorAt: () => c.set('#d7d2c8'),
      };
    }
  }
}

/** Marching-squares topographic contour line generator directly from heightAt(x,z) */
function buildContourLines(
  width: number,
  depth: number,
  heightAt: (x: number, z: number) => number,
  interval: number,
  resolution = 54,
): THREE.LineSegments {
  const positions: number[] = [];
  const dx = width / resolution;
  const dz = depth / resolution;
  const grid: number[][] = [];
  let minY = Infinity;
  let maxY = -Infinity;

  for (let iz = 0; iz <= resolution; iz++) {
    const row: number[] = [];
    const z = -depth / 2 + iz * dz;
    for (let ix = 0; ix <= resolution; ix++) {
      const x = -width / 2 + ix * dx;
      const y = heightAt(x, z);
      row.push(y);
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    grid.push(row);
  }

  const startLevel = Math.ceil(Math.max(0.05, minY) / interval) * interval;
  for (let level = startLevel; level < maxY - 0.04; level += interval) {
    for (let iz = 0; iz < resolution; iz++) {
      const z0 = -depth / 2 + iz * dz;
      const z1 = z0 + dz;
      for (let ix = 0; ix < resolution; ix++) {
        const x0 = -width / 2 + ix * dx;
        const x1 = x0 + dx;
        const v00 = grid[iz][ix];
        const v10 = grid[iz][ix + 1];
        const v11 = grid[iz + 1][ix + 1];
        const v01 = grid[iz + 1][ix];

        const pts: [number, number][] = [];
        const interp = (a: number, b: number) => (level - a) / (b - a);

        if ((v00 < level) !== (v10 < level)) pts.push([x0 + interp(v00, v10) * dx, z0]);
        if ((v10 < level) !== (v11 < level)) pts.push([x1, z0 + interp(v10, v11) * dz]);
        if ((v11 < level) !== (v01 < level)) pts.push([x1 - interp(v11, v01) * dx, z1]);
        if ((v01 < level) !== (v00 < level)) pts.push([x0, z1 - interp(v01, v00) * dz]);

        if (pts.length >= 2) {
          positions.push(pts[0][0], level + 0.032, pts[0][1], pts[1][0], level + 0.032, pts[1][1]);
        }
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  const mat = new THREE.LineBasicMaterial({
    color: '#e8d7ad',
    transparent: true,
    opacity: 0.62,
  });
  const lines = new THREE.LineSegments(geo, mat);
  lines.visible = false;
  return lines;
}

export function createNaturalTerrain(preset: TerrainPreset, segments = 84): TerrainResult {
  const spec = getTerrainSpec(preset);
  const group = new THREE.Group();
  const geo = new THREE.PlaneGeometry(spec.width, spec.depth, segments, segments);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const eps = 0.18;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = spec.heightAt(x, z);
    pos.setY(i, y);

    const hx = (spec.heightAt(x + eps, z) - spec.heightAt(x - eps, z)) / (2 * eps);
    const hz = (spec.heightAt(x, z + eps) - spec.heightAt(x, z - eps)) / (2 * eps);
    const slope = Math.hypot(hx, hz);
    const col = spec.colorAt(x, z, y, slope);
    // Subtle micro color variation to break flatness
    const jitter = (hash2(Math.round(x * 7), Math.round(z * 7), 91) - 0.5) * 0.06;
    colors[i * 3] = clamp01(col.r + jitter);
    colors[i * 3 + 1] = clamp01(col.g + jitter);
    colors[i * 3 + 2] = clamp01(col.b + jitter * 0.8);
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: preset === 'giza_desert' ? 0.92 : 0.88,
    metalness: 0.02,
  });
  const terrainMesh = new THREE.Mesh(geo, mat);
  terrainMesh.receiveShadow = true;
  terrainMesh.castShadow = preset !== 'museum_studio';
  group.add(terrainMesh);

  // Clean sculpted wooden-frame / stone plinth skirt around terrain perimeter so edges never look paper-thin
  if (preset !== 'museum_studio') {
    const skirtHeight = 0.95;
    const skirtGeo = new THREE.BoxGeometry(spec.width + 0.16, skirtHeight, spec.depth + 0.16);
    const skirtMat = new THREE.MeshStandardMaterial({
      color: preset === 'giza_desert' ? '#9c7e54' : '#4a4339',
      roughness: 0.88,
      metalness: 0.04,
    });
    const skirt = new THREE.Mesh(skirtGeo, skirtMat);
    skirt.position.y = -skirtHeight / 2 - 0.35;
    skirt.receiveShadow = true;
    group.add(skirt);
  }

  const contourLines = buildContourLines(
    spec.width,
    spec.depth,
    spec.heightAt,
    spec.contourInterval,
    Math.min(54, Math.floor(segments * 0.65)),
  );
  group.add(contourLines);

  const scatterVegetation: TerrainResult['scatterVegetation'] = ({
    count,
    minY,
    maxY,
    maxSlope = 0.72,
    style,
    avoid,
    seed = 101,
  }) => {
    const vegGroup = new THREE.Group();
    const valid: Array<{ x: number; y: number; z: number; scale: number; rotY: number }> = [];
    for (let i = 0; i < count * 4 && valid.length < count; i++) {
      const rx = hash2(i, 1, seed) - 0.5;
      const rz = hash2(i, 2, seed) - 0.5;
      const x = rx * (spec.width - 1.1);
      const z = rz * (spec.depth - 1.1);
      if (avoid && avoid(x, z)) continue;
      const y = spec.heightAt(x, z);
      if (y < minY || y > maxY) continue;
      const hx = (spec.heightAt(x + 0.2, z) - spec.heightAt(x - 0.2, z)) / 0.4;
      const hz = (spec.heightAt(x, z + 0.2) - spec.heightAt(x, z - 0.2)) / 0.4;
      if (Math.hypot(hx, hz) > maxSlope) continue;
      valid.push({
        x,
        y,
        z,
        scale: 0.65 + hash2(i, 3, seed) * 0.68,
        rotY: hash2(i, 4, seed) * Math.PI * 2,
      });
    }
    if (valid.length === 0) return vegGroup;

    const dummy = new THREE.Object3D();
    const trunkGeo = new THREE.CylinderGeometry(0.035, 0.055, 0.26, 6);
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#5c432d', roughness: 0.92 });
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, valid.length);

    const crownGeo =
      style === 'pine'
        ? new THREE.ConeGeometry(0.22, 0.52, 7)
        : style === 'shrub'
        ? new THREE.DodecahedronGeometry(0.18, 0)
        : new THREE.IcosahedronGeometry(0.24, 1);
    const crownColor =
      style === 'pine' ? '#355736' : style === 'shrub' ? '#587240' : '#3d6b3b';
    const crownMat = new THREE.MeshStandardMaterial({ color: crownColor, roughness: 0.88 });
    const crowns = new THREE.InstancedMesh(crownGeo, crownMat, valid.length);

    const col = new THREE.Color();
    valid.forEach((p, idx) => {
      // Trunk
      dummy.position.set(p.x, p.y + 0.11 * p.scale, p.z);
      dummy.rotation.set(0, p.rotY, 0);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      trunks.setMatrixAt(idx, dummy.matrix);

      // Crown seated firmly on top of trunk
      const crownYOffset = style === 'pine' ? 0.36 : style === 'shrub' ? 0.14 : 0.3;
      dummy.position.set(p.x, p.y + crownYOffset * p.scale, p.z);
      dummy.scale.set(p.scale * 1.05, p.scale * (style === 'shrub' ? 0.72 : 0.95), p.scale * 1.05);
      dummy.updateMatrix();
      crowns.setMatrixAt(idx, dummy.matrix);

      col.set(crownColor).offsetHSL((hash2(idx, 9, seed) - 0.5) * 0.04, 0, (hash2(idx, 10, seed) - 0.5) * 0.09);
      crowns.setColorAt(idx, col);
    });

    trunks.instanceMatrix.needsUpdate = true;
    crowns.instanceMatrix.needsUpdate = true;
    if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
    trunks.castShadow = true;
    crowns.castShadow = true;
    crowns.receiveShadow = true;

    if (style !== 'shrub') vegGroup.add(trunks);
    vegGroup.add(crowns);
    group.add(vegGroup);
    return vegGroup;
  };

  const scatterRocks: TerrainResult['scatterRocks'] = ({
    count,
    minY,
    maxY,
    color = '#87837b',
    avoid,
    seed = 202,
  }) => {
    const pts: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number; ry: number }> = [];
    for (let i = 0; i < count * 4 && pts.length < count; i++) {
      const x = (hash2(i, 11, seed) - 0.5) * (spec.width - 1.2);
      const z = (hash2(i, 12, seed) - 0.5) * (spec.depth - 1.2);
      if (avoid && avoid(x, z)) continue;
      const y = spec.heightAt(x, z);
      if (y < minY || y > maxY) continue;
      const base = 0.14 + hash2(i, 13, seed) * 0.24;
      pts.push({
        x,
        y,
        z,
        sx: base * (0.85 + hash2(i, 14, seed) * 0.5),
        sy: base * (0.55 + hash2(i, 15, seed) * 0.45),
        sz: base * (0.85 + hash2(i, 16, seed) * 0.5),
        ry: hash2(i, 17, seed) * Math.PI * 2,
      });
    }
    const geoRock = new THREE.DodecahedronGeometry(1, 0);
    const matRock = new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0.04 });
    const inst = new THREE.InstancedMesh(geoRock, matRock, Math.max(1, pts.length));
    const dummy = new THREE.Object3D();
    pts.forEach((p, idx) => {
      dummy.position.set(p.x, p.y + p.sy * 0.35, p.z);
      dummy.rotation.set(0.2, p.ry, 0.15);
      dummy.scale.set(p.sx, p.sy, p.sz);
      dummy.updateMatrix();
      inst.setMatrixAt(idx, dummy.matrix);
    });
    if (pts.length === 0) {
      dummy.scale.setScalar(0.0001);
      dummy.updateMatrix();
      inst.setMatrixAt(0, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.castShadow = true;
    inst.receiveShadow = true;
    group.add(inst);
    return inst;
  };

  return {
    group,
    terrainMesh,
    contourLines,
    heightAt: spec.heightAt,
    width: spec.width,
    depth: spec.depth,
    scatterVegetation,
    scatterRocks,
  };
}
