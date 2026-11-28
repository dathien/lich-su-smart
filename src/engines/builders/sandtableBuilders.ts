import * as THREE from 'three';
import type { MaterialLibrary } from '../materialLibrary';
import { createNaturalTerrain } from '../terrainEngine';
import type { BuiltHistoricalScene } from '../history3DBuilders';

interface AnimatedVectorLayer {
  id: string;
  stageIndex?: number; // If set, active only on this stage (or <= stage when cumulative)
  group: THREE.Group;
  curve: THREE.CatmullRomCurve3;
  tubeMat: THREE.MeshStandardMaterial;
  bead: THREE.Mesh;
  arrowHead: THREE.Mesh;
  baseColor: THREE.Color;
  userVisible: boolean;
}

function createVectorLayer(
  id: string,
  points: [number, number][],
  heightAt: (x: number, z: number) => number,
  hexColor: string,
  yOffset = 0.14,
  radius = 0.068,
  stageIndex?: number,
): AnimatedVectorLayer {
  const group = new THREE.Group();
  const vecs = points.map(([x, z]) => new THREE.Vector3(x, heightAt(x, z) + yOffset, z));
  const curve = new THREE.CatmullRomCurve3(vecs);
  const baseColor = new THREE.Color(hexColor);

  const tubeMat = new THREE.MeshStandardMaterial({
    color: baseColor.clone(),
    emissive: baseColor.clone(),
    emissiveIntensity: 0.28,
    roughness: 0.4,
    metalness: 0.18,
    transparent: true,
    opacity: 0.92,
  });
  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 44, radius, 8, false), tubeMat);
  tube.castShadow = false;
  group.add(tube);

  // Subtle directional arrowhead at the destination tip
  const tipPos = curve.getPoint(0.98);
  const prevPos = curve.getPoint(0.88);
  const dir = new THREE.Vector3().subVectors(tipPos, prevPos).normalize();
  const arrowHead = new THREE.Mesh(
    new THREE.ConeGeometry(radius * 2.25, radius * 4.8, 10),
    tubeMat,
  );
  arrowHead.position.copy(tipPos);
  arrowHead.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  group.add(arrowHead);

  // Animated progress bead flowing along the directional historical vector
  const bead = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 1.9, 14, 12),
    new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: baseColor.clone(),
      emissiveIntensity: 0.85,
      roughness: 0.25,
    }),
  );
  bead.position.copy(curve.getPoint(0.2));
  group.add(bead);

  return {
    id,
    stageIndex,
    group,
    curve,
    tubeMat,
    bead,
    arrowHead,
    baseColor,
    userVisible: true,
  };
}

function createStageBeacon(color: string, radius = 0.45): THREE.Mesh {
  const geo = new THREE.RingGeometry(radius * 0.72, radius, 32);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    color,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.82,
  });
  return new THREE.Mesh(geo, mat);
}

function updateVectorLayers(
  layers: AnimatedVectorLayer[],
  elapsed: number,
  stageIndex: number,
  isPlaying: boolean,
  speed: number,
  showRoutes: boolean,
  highlightedId: string | null,
) {
  layers.forEach((layer, idx) => {
    const stageMatch = layer.stageIndex === undefined || layer.stageIndex === stageIndex;
    layer.group.visible = showRoutes && layer.userVisible && stageMatch;
    if (!layer.group.visible) return;

    const isHighlighted = highlightedId === layer.id;
    const isDimmed = highlightedId !== null && !isHighlighted;
    layer.tubeMat.opacity = isDimmed ? 0.22 : isHighlighted ? 1.0 : 0.9;
    layer.tubeMat.emissiveIntensity = isHighlighted ? 0.65 : isDimmed ? 0.08 : 0.28;

    const t = isPlaying ? ((elapsed * 0.24 * speed + idx * 0.17) % 1) : 0.55;
    layer.bead.position.copy(layer.curve.getPoint(t));
    const s = isHighlighted ? 1.35 + Math.sin(elapsed * 5) * 0.18 : 1.0;
    layer.bead.scale.setScalar(s);
    layer.bead.visible = !isDimmed;
  });
}

/** Sa bàn Địa hình Lịch sử Ải Chi Lăng (1427) — Stage-reactive Natural Karst Cliffs, Valley Floor & Thương River */
export function buildChiLangSandtable(mats: MaterialLibrary, segs: number): BuiltHistoricalScene {
  const root = new THREE.Group();
  const terrain = createNaturalTerrain('chi_lang_valley', segs);
  root.add(terrain.group);

  const waterMat = mats.getWater('river');
  const roadMat = mats.getSimplePBR('historic_road', '#b79f78', 0.94);
  const stoneGate = mats.getStoneMasonry('great_wall', [2, 1]);

  // Winding Thương River ribbon
  const riverPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 28; i++) {
    const z = -6.8 + (i / 28) * 13.6;
    const x = Math.sin(z * 0.36) * 0.85 + 0.25;
    riverPts.push(new THREE.Vector3(x, -0.14, z));
  }
  const riverMesh = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(riverPts), 56, 0.34, 6, false),
    waterMat,
  );
  riverMesh.scale.set(1, 0.14, 1);
  root.add(riverMesh);

  // Historic northern road
  const roadPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 28; i++) {
    const z = -6.6 + (i / 28) * 13.2;
    const x = Math.sin(z * 0.36) * 0.85 - 0.52;
    roadPts.push(new THREE.Vector3(x, terrain.heightAt(x, z) + 0.03, z));
  }
  const roadMesh = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(roadPts), 52, 0.14, 6, false),
    roadMat,
  );
  roadMesh.scale.set(1, 0.18, 1);
  roadMesh.receiveShadow = true;
  root.add(roadMesh);

  // Quỷ Môn Quan historic stone pass marker
  const qx = -0.35;
  const qz = -3.3;
  const gateGroup = new THREE.Group();
  gateGroup.position.set(qx, terrain.heightAt(qx, qz), qz);
  [-0.42, 0.42].forEach((px) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.58, 0.28), stoneGate);
    pillar.position.set(px, 0.28, 0);
    pillar.castShadow = true;
    gateGroup.add(pillar);
  });
  const archBeam = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.16, 0.3), stoneGate);
  archBeam.position.set(0, 0.58, 0);
  archBeam.castShadow = true;
  gateGroup.add(archBeam);
  root.add(gateGroup);

  // Stage-synced color-coded layers
  const layers: AnimatedVectorLayer[] = [
    createVectorLayer(
      'cl-layer-corridor',
      [
        [-0.5, -5.8],
        [-0.45, -3.2],
        [-0.35, -0.6],
        [0.4, 0.5],
      ],
      terrain.heightAt,
      '#0D9488',
      0.13,
      0.06,
      0,
    ),
    createVectorLayer(
      'cl-layer-ambush',
      [
        [-2.2, -1.2],
        [-0.5, -0.4],
        [0.85, 0.4],
      ],
      terrain.heightAt,
      '#D97706',
      0.16,
      0.068,
      1,
    ),
    createVectorLayer(
      'cl-layer-east',
      [
        [2.6, -1.0],
        [1.5, -0.1],
        [0.95, 0.45],
      ],
      terrain.heightAt,
      '#2563EB',
      0.16,
      0.062,
      1,
    ),
  ];
  layers.forEach((l) => root.add(l.group));

  const maYenBeacon = createStageBeacon('#D97706', 0.65);
  maYenBeacon.position.set(0.9, terrain.heightAt(0.9, 0.4) + 0.12, 0.4);
  root.add(maYenBeacon);

  terrain.scatterVegetation({
    count: 145,
    minY: 0.18,
    maxY: 3.4,
    maxSlope: 0.68,
    style: 'tropical',
    avoid: (x, z) => {
      const riverX = Math.sin(z * 0.36) * 0.85 + 0.25;
      return Math.abs(x - riverX) < 1.2;
    },
    seed: 1427,
  });
  terrain.scatterRocks({
    count: 42,
    minY: 0.5,
    maxY: 3.6,
    color: '#7f817c',
    avoid: (x, z) => Math.abs(x) < 1.35,
    seed: 1428,
  });

  terrain.contourLines.visible = true;
  let showRoutes = true;
  let highlightedLayer: string | null = null;

  return {
    root,
    environmentPreset: 'sandtable',
    heightAt: terrain.heightAt,
    contourLines: terrain.contourLines,
    setLayerVisible: (layer, visible) => {
      if (layer === 'contours') terrain.contourLines.visible = visible;
      if (layer === 'routes') showRoutes = visible;
    },
    setHistoricalLayerVisible: (id, visible) => {
      const found = layers.find((l) => l.id === id);
      if (found) found.userVisible = visible;
    },
    setHighlightedLayer: (id) => {
      highlightedLayer = id;
    },
    update: (elapsed, stageIndex, isPlaying, speed) => {
      updateVectorLayers(layers, elapsed, stageIndex, isPlaying, speed, showRoutes, highlightedLayer);
      maYenBeacon.visible = stageIndex >= 1;
      if (maYenBeacon.visible) {
        const s = 1 + Math.sin(elapsed * 3.2) * 0.15;
        maYenBeacon.scale.setScalar(s);
      }
    },
  };
}

/** Sa bàn Trận Bạch Đằng (938 & 1288) — Animated Tidal River, Lim Stakes, Color Layers & Wooden Vessels */
export function buildBachDangSandtable(mats: MaterialLibrary, segs: number): BuiltHistoricalScene {
  const root = new THREE.Group();
  const terrain = createNaturalTerrain('bach_dang_estuary', segs);
  root.add(terrain.group);

  const waterMat = mats.getWater('river');
  const timber = mats.getTimber('dark_lim');
  const ironTip = mats.getMetal('cast_iron');
  const sailMat = mats.getSimplePBR('junk_sail', '#d8c59e', 0.85);

  const waterPlane = new THREE.Mesh(new THREE.PlaneGeometry(14.6, 14.6), waterMat);
  waterPlane.rotation.x = -Math.PI / 2;
  waterPlane.position.y = 0.24;
  waterPlane.receiveShadow = true;
  root.add(waterPlane);

  // Instanced iron-tipped wooden lim stakes
  const stakesGroup = new THREE.Group();
  const stakePositions: [number, number][] = [];
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 7; c++) {
      const z = -1.9 + r * 0.85 + (c % 2) * 0.22;
      const riverCenter = Math.sin(z * 0.34) * 0.9;
      const x = riverCenter - 1.55 + c * 0.52;
      stakePositions.push([x, z]);
    }
  }
  const stakeGeo = new THREE.CylinderGeometry(0.036, 0.052, 0.72, 6);
  const tipGeo = new THREE.ConeGeometry(0.038, 0.16, 6);
  const stakes = new THREE.InstancedMesh(stakeGeo, timber, stakePositions.length);
  const tips = new THREE.InstancedMesh(tipGeo, ironTip, stakePositions.length);
  const dummy = new THREE.Object3D();
  stakePositions.forEach(([sx, sz], i) => {
    const sy = terrain.heightAt(sx, sz);
    dummy.position.set(sx, sy + 0.32, sz);
    dummy.rotation.set((i % 3 - 1) * 0.06, 0, ((i + 1) % 3 - 1) * 0.06);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    stakes.setMatrixAt(i, dummy.matrix);

    dummy.position.set(sx, sy + 0.74, sz);
    dummy.updateMatrix();
    tips.setMatrixAt(i, dummy.matrix);
  });
  stakes.instanceMatrix.needsUpdate = true;
  tips.instanceMatrix.needsUpdate = true;
  stakes.castShadow = true;
  stakesGroup.add(stakes, tips);
  root.add(stakesGroup);

  // Wooden vessels
  const makeWoodenShip = (scale = 1, sailTint = '#d8c59e') => {
    const ship = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(0.32 * scale, 0.16 * scale, 0.95 * scale), timber);
    hull.castShadow = true;
    const bow = new THREE.Mesh(new THREE.ConeGeometry(0.22 * scale, 0.38 * scale, 4), timber);
    bow.rotation.x = Math.PI / 2;
    bow.rotation.y = Math.PI / 4;
    bow.position.z = 0.62 * scale;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.018 * scale, 0.024 * scale, 0.78 * scale, 6), timber);
    mast.position.y = 0.42 * scale;
    const sMat = sailTint === '#d8c59e' ? sailMat : mats.getSimplePBR('ship_sail_alt', sailTint, 0.85);
    const sail = new THREE.Mesh(new THREE.BoxGeometry(0.42 * scale, 0.52 * scale, 0.03 * scale), sMat);
    sail.position.set(0, 0.46 * scale, 0.05 * scale);
    sail.rotation.y = 0.15;
    sail.castShadow = true;
    ship.add(hull, bow, mast, sail);
    return ship;
  };

  const ships: Array<{ mesh: THREE.Group; baseZ: number; offsetX: number }> = [
    { mesh: makeWoodenShip(1.05, '#c7b089'), baseZ: -3.8, offsetX: -0.55 },
    { mesh: makeWoodenShip(1.12, '#c7b089'), baseZ: -2.4, offsetX: 0.48 },
    { mesh: makeWoodenShip(0.98, '#c7b089'), baseZ: -0.9, offsetX: -0.25 },
    { mesh: makeWoodenShip(0.85, '#dfcfa8'), baseZ: 3.1, offsetX: -0.7 },
    { mesh: makeWoodenShip(0.85, '#dfcfa8'), baseZ: 3.6, offsetX: 0.65 },
  ];
  ships.forEach((s) => root.add(s.mesh));

  // Color-coded historical layers for tide flow & ambush stakes
  const layers: AnimatedVectorLayer[] = [
    createVectorLayer(
      'bd-layer-tide-in',
      [
        [0.1, -5.0],
        [0.45, -2.5],
        [0.1, 0.1],
        [-0.25, 2.6],
      ],
      () => 0.28,
      '#2563EB',
      0.06,
      0.065,
      0,
    ),
    createVectorLayer(
      'bd-layer-ebb-trap',
      [
        [-0.2, 2.8],
        [0.1, 0.4],
        [0.35, -1.6],
      ],
      () => 0.12,
      '#DC2626',
      0.09,
      0.07,
      1,
    ),
  ];
  layers.forEach((l) => root.add(l.group));

  terrain.scatterVegetation({ count: 115, minY: 0.3, maxY: 3.2, style: 'tropical', seed: 1288 });
  terrain.scatterRocks({ count: 30, minY: 0.25, maxY: 3.2, color: '#7d7f7a', seed: 938 });

  terrain.contourLines.visible = true;
  let showRoutes = true;
  let highlightedLayer: string | null = null;

  return {
    root,
    environmentPreset: 'sandtable',
    heightAt: terrain.heightAt,
    contourLines: terrain.contourLines,
    setLayerVisible: (layer, visible) => {
      if (layer === 'contours') terrain.contourLines.visible = visible;
      if (layer === 'routes') showRoutes = visible;
    },
    setHistoricalLayerVisible: (id, visible) => {
      const found = layers.find((l) => l.id === id);
      if (found) found.userVisible = visible;
      if (id === 'bd-layer-stakes') stakesGroup.visible = visible;
    },
    setHighlightedLayer: (id) => {
      highlightedLayer = id;
    },
    update: (elapsed, stageIndex, isPlaying, speed) => {
      const targetWaterY = stageIndex === 0 ? 0.28 : -0.13;
      waterPlane.position.y += (targetWaterY - waterPlane.position.y) * 0.08;
      const wave = isPlaying ? Math.sin(elapsed * 1.8 * speed) * 0.015 : 0;
      ships.forEach((s, idx) => {
        const advance = stageIndex === 0 ? 0.2 : 1.75;
        const z = idx < 3 ? s.baseZ + advance : s.baseZ - advance * 0.45;
        const riverX = Math.sin(z * 0.34) * 0.9 + s.offsetX;
        s.mesh.position.set(riverX, Math.max(-0.08, waterPlane.position.y + 0.05) + wave, z);
        s.mesh.rotation.z = isPlaying ? Math.sin(elapsed * 2.1 * speed + idx) * 0.04 : 0;
      });
      updateVectorLayers(layers, elapsed, stageIndex, isPlaying, speed, showRoutes, highlightedLayer);
    },
  };
}

/** Sa bàn Ngọc Hồi – Đống Đa (1789) — Stage-reactive Multi-column Advance toward Thăng Long */
export function buildNgocHoiDongDaSandtable(mats: MaterialLibrary, segs: number): BuiltHistoricalScene {
  const root = new THREE.Group();
  const terrain = createNaturalTerrain('ngoc_hoi_plain', segs);
  root.add(terrain.group);

  const rampart = mats.getSimplePBR('earthen_fort', '#8a6f4b', 0.92);
  const timber = mats.getTimber('dark_lim');
  const roofMat = mats.getGlazedRoof('terracotta', [3, 2]);
  const stone = mats.getStoneMasonry('sandstone', [2, 1]);
  const water = mats.getWater('river');

  const river = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 13.8), water);
  river.position.set(5.4, -0.22, 0);
  root.add(river);

  // Đồn Ngọc Hồi
  const ngocHoi = new THREE.Group();
  ngocHoi.position.set(0.7, terrain.heightAt(0.7, 2.5), 2.5);
  [
    [0, -1.05, 2.6, 0.3],
    [0, 1.05, 2.6, 0.3],
    [-1.3, 0, 0.3, 2.1],
    [1.3, 0, 0.3, 2.1],
  ].forEach(([wx, wz, ww, wd]) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(ww, 0.45, wd), rampart);
    wall.position.set(wx, 0.22, wz);
    wall.castShadow = true;
    ngocHoi.add(wall);
  });
  const barrack = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.32, 0.65), timber);
  barrack.position.set(0, 0.18, 0);
  const bRoof = new THREE.Mesh(new THREE.ConeGeometry(0.8, 0.34, 4), roofMat);
  bRoof.rotation.y = Math.PI / 4;
  bRoof.scale.set(1.2, 1, 0.85);
  bRoof.position.set(0, 0.48, 0);
  ngocHoi.add(barrack, bRoof);
  root.add(ngocHoi);

  // Thăng Long Citadel Southern Gate landmark
  const gate = new THREE.Group();
  gate.position.set(0.2, terrain.heightAt(0.2, -3.5), -3.5);
  const gWall = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.82, 0.68), stone);
  gWall.position.y = 0.41;
  gWall.castShadow = true;
  const gRoof = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.45, 4), mats.getGlazedRoof('yellow', [3, 2]));
  gRoof.rotation.y = Math.PI / 4;
  gRoof.position.y = 1.04;
  gRoof.castShadow = true;
  gate.add(gWall, gRoof);
  root.add(gate);

  const layers: AnimatedVectorLayer[] = [
    createVectorLayer(
      'nh-main-column',
      [
        [0.85, 5.2],
        [0.7, 2.5],
        [0.45, -0.4],
        [0.2, -3.1],
      ],
      terrain.heightAt,
      '#DC2626',
      0.14,
      0.072,
    ),
    createVectorLayer(
      'nh-dongda-column',
      [
        [-3.4, 3.6],
        [-2.2, 0.2],
        [-1.3, -1.6],
        [-0.35, -3.1],
      ],
      terrain.heightAt,
      '#2563EB',
      0.14,
      0.068,
    ),
    createVectorLayer(
      'nh-east-flank',
      [
        [3.1, 4.4],
        [3.3, 1.2],
        [2.6, -2.5],
      ],
      terrain.heightAt,
      '#16A34A',
      0.14,
      0.06,
      1,
    ),
  ];
  layers.forEach((l) => root.add(l.group));

  const gateBeacon = createStageBeacon('#E5C57B', 0.85);
  gateBeacon.position.set(0.2, terrain.heightAt(0.2, -3.5) + 0.14, -3.5);
  root.add(gateBeacon);

  terrain.scatterVegetation({
    count: 85,
    minY: -0.02,
    maxY: 0.9,
    style: 'tropical',
    avoid: (x, z) => (Math.abs(x - 0.7) < 1.8 && Math.abs(z - 2.5) < 1.6) || (Math.abs(x - 0.2) < 2.5 && Math.abs(z + 3.5) < 1.2) || x > 3.6,
    seed: 1789,
  });

  terrain.contourLines.visible = true;
  let showRoutes = true;
  let highlightedLayer: string | null = null;

  return {
    root,
    environmentPreset: 'sandtable',
    heightAt: terrain.heightAt,
    contourLines: terrain.contourLines,
    setLayerVisible: (layer, visible) => {
      if (layer === 'contours') terrain.contourLines.visible = visible;
      if (layer === 'routes') showRoutes = visible;
    },
    setHistoricalLayerVisible: (id, visible) => {
      const found = layers.find((l) => l.id === id);
      if (found) found.userVisible = visible;
    },
    setHighlightedLayer: (id) => {
      highlightedLayer = id;
    },
    update: (elapsed, stageIndex, isPlaying, speed) => {
      updateVectorLayers(layers, elapsed, stageIndex, isPlaying, speed, showRoutes, highlightedLayer);
      gateBeacon.visible = stageIndex >= 1;
      if (gateBeacon.visible) {
        gateBeacon.scale.setScalar(1 + Math.sin(elapsed * 3.4) * 0.16);
      }
    },
  };
}

/** Sa bàn Điện Biên Phủ (1954) — 3 Distinct Stage-Reactive Phases, Encirclement & Victory Flag */
export function buildDienBienPhuSandtable(mats: MaterialLibrary, segs: number): BuiltHistoricalScene {
  const root = new THREE.Group();
  const terrain = createNaturalTerrain('dien_bien_phu_basin', segs);
  root.add(terrain.group);

  const waterMat = mats.getWater('river');
  const airstripMat = mats.getSimplePBR('airstrip_mat', '#6f736e', 0.85, 0.22);
  const bunkerMat = mats.getSimplePBR('earth_bunker', '#7c694c', 0.92);

  // Winding Nậm Rốm River
  const riverPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 24; i++) {
    const z = -4.2 + (i / 24) * 8.4;
    const x = -0.35 + Math.sin(z * 0.45) * 0.35;
    riverPts.push(new THREE.Vector3(x, -0.05, z));
  }
  const river = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(riverPts), 48, 0.2, 6, false),
    waterMat,
  );
  river.scale.set(1, 0.14, 1);
  root.add(river);

  // Sân bay Mường Thanh
  const airstrip = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.04, 3.65), airstripMat);
  airstrip.position.set(-1.35, terrain.heightAt(-1.35, -0.2) + 0.04, -0.2);
  airstrip.rotation.y = 0.08;
  airstrip.receiveShadow = true;
  root.add(airstrip);

  // Stronghold domes (Hầm chỉ huy, Đồi A1, Him Lam, Độc Lập)
  const sites: Array<[number, number, number]> = [
    [-0.85, 0.55, 0.42],
    [1.9, 0.5, 0.34],
    [2.3, -2.1, 0.32],
    [-0.4, -3.1, 0.32],
  ];
  sites.forEach(([sx, sz, size]) => {
    const y = terrain.heightAt(sx, sz);
    const dome = new THREE.Mesh(new THREE.CylinderGeometry(size * 0.8, size, 0.22, 10), bunkerMat);
    dome.position.set(sx, y + 0.08, sz);
    dome.castShadow = true;
    root.add(dome);
  });

  // Animated Victory Flag on Mường Thanh Command Bunker (rises in Stage 2: 07/05/1954)
  const flagGroup = new THREE.Group();
  const by = terrain.heightAt(-0.85, 0.55);
  flagGroup.position.set(-0.85, by + 0.22, 0.55);
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, 0.95, 8),
    mats.getGoldApex(),
  );
  pole.position.y = 0.48;
  const flagCloth = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.26, 0.025),
    new THREE.MeshStandardMaterial({ color: '#cc1f1a', emissive: '#7f110d', emissiveIntensity: 0.35 }),
  );
  flagCloth.position.set(0.22, 0.82, 0);
  flagGroup.add(pole, flagCloth);
  flagGroup.scale.setScalar(0.01);
  root.add(flagGroup);

  // Stage-specific beacons & color-coded advance layers
  const phaseBeacons = [
    { pos: [-0.4, -3.1], mesh: createStageBeacon('#DC2626', 0.82) },
    { pos: [1.9, 0.5], mesh: createStageBeacon('#EA580C', 0.85) },
    { pos: [-0.85, 0.55], mesh: createStageBeacon('#16A34A', 0.95) },
  ];
  phaseBeacons.forEach(({ pos: [x, z], mesh }) => {
    mesh.position.set(x, terrain.heightAt(x, z) + 0.14, z);
    root.add(mesh);
  });

  const layers: AnimatedVectorLayer[] = [
    createVectorLayer(
      'dbp-phase-1',
      [
        [3.8, -3.4],
        [2.3, -2.1],
        [0.9, -2.8],
        [-0.4, -3.1],
      ],
      terrain.heightAt,
      '#DC2626',
      0.16,
      0.07,
      0,
    ),
    createVectorLayer(
      'dbp-phase-2',
      [
        [3.8, 0.4],
        [2.7, 0.5],
        [1.9, 0.5],
        [0.3, 0.35],
      ],
      terrain.heightAt,
      '#EA580C',
      0.16,
      0.072,
      1,
    ),
    createVectorLayer(
      'dbp-phase-3',
      [
        [1.9, 0.5],
        [0.6, 0.55],
        [-0.85, 0.55],
      ],
      terrain.heightAt,
      '#16A34A',
      0.18,
      0.078,
      2,
    ),
  ];
  layers.forEach((l) => root.add(l.group));

  terrain.scatterVegetation({
    count: 145,
    minY: 0.45,
    maxY: 3.4,
    style: 'tropical',
    avoid: (x, z) => Math.hypot(x * 1.1, z * 0.8) < 2.6,
    seed: 1954,
  });

  terrain.contourLines.visible = true;
  let showRoutes = true;
  let highlightedLayer: string | null = null;

  return {
    root,
    environmentPreset: 'sandtable',
    heightAt: terrain.heightAt,
    contourLines: terrain.contourLines,
    setLayerVisible: (layer, visible) => {
      if (layer === 'contours') terrain.contourLines.visible = visible;
      if (layer === 'routes') showRoutes = visible;
    },
    setHistoricalLayerVisible: (id, visible) => {
      const found = layers.find((l) => l.id === id);
      if (found) found.userVisible = visible;
    },
    setHighlightedLayer: (id) => {
      highlightedLayer = id;
    },
    update: (elapsed, stageIndex, isPlaying, speed) => {
      updateVectorLayers(layers, elapsed, stageIndex, isPlaying, speed, showRoutes, highlightedLayer);
      phaseBeacons.forEach(({ mesh }, idx) => {
        mesh.visible = idx === stageIndex;
        if (mesh.visible) {
          mesh.scale.setScalar(1 + Math.sin(elapsed * 3.5) * 0.16);
        }
      });
      const targetScale = stageIndex >= 2 ? 1.0 : 0.01;
      const cur = flagGroup.scale.x + (targetScale - flagGroup.scale.x) * 0.1;
      flagGroup.scale.setScalar(cur);
      flagGroup.visible = cur > 0.04;
      if (flagGroup.visible && isPlaying) {
        flagCloth.rotation.y = Math.sin(elapsed * 5.0 * speed) * 0.22;
      }
    },
  };
}

/**
 * Sa bàn Đại thắng mùa Xuân 1975 — FULL 3-Stage Synchronized Sandtable:
 * - Stage 0: Chiến dịch Tây Nguyên (Buôn Ma Thuột 04–24/03/1975)
 * - Stage 1: Chiến dịch Huế – Đà Nẵng (21–29/03/1975)
 * - Stage 2: Chiến dịch Hồ Chí Minh (26–30/04/1975) with 5 color-coded independent wings!
 */
export function buildSpring1975Sandtable(mats: MaterialLibrary, segs: number): BuiltHistoricalScene {
  const root = new THREE.Group();
  const terrain = createNaturalTerrain('vietnam_spring_1975', segs);
  root.add(terrain.group);

  const seaMat = mats.getWater('river');
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(13.8, 15.8), seaMat);
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = -0.06;
  root.add(sea);

  const stone = mats.getMarbleDoric();
  const timber = mats.getTimber('dark_lim');
  const yellowRoof = mats.getGlazedRoof('yellow', [2, 2]);
  const gold = mats.getGoldApex();

  // Landmark 1: Tây Nguyên (Buôn Ma Thuột Nhà Rông)
  const bmt = new THREE.Group();
  bmt.position.set(-1.3, terrain.heightAt(-1.3, -0.35), -0.35);
  const nrBase = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.28, 0.34), timber);
  nrBase.position.y = 0.14;
  const nrRoof = new THREE.Mesh(
    new THREE.ConeGeometry(0.42, 0.68, 4),
    mats.getSimplePBR('nharong', '#8d6e46', 0.88),
  );
  nrRoof.rotation.y = Math.PI / 4;
  nrRoof.scale.set(1.25, 1, 0.6);
  nrRoof.position.y = 0.62;
  nrRoof.castShadow = true;
  bmt.add(nrBase, nrRoof);
  root.add(bmt);

  // Landmark 2: Huế – Đà Nẵng
  const hue = new THREE.Group();
  hue.position.set(1.1, terrain.heightAt(1.1, -3.55), -3.55);
  const hBase = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.25, 0.45), stone);
  hBase.position.y = 0.12;
  const hRoof = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.32, 4), yellowRoof);
  hRoof.rotation.y = Math.PI / 4;
  hRoof.position.y = 0.42;
  hRoof.castShadow = true;
  hue.add(hBase, hRoof);
  root.add(hue);

  // Landmark 3: Sài Gòn – Dinh Độc Lập with animated liberation flag (rises in Stage 2)
  const dinh = new THREE.Group();
  dinh.position.set(-0.2, terrain.heightAt(-0.2, 4.15), 4.15);
  const dBase = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.45, 0.85), stone);
  dBase.position.y = 0.22;
  dBase.castShadow = true;
  const dFacade = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.32, 0.64), stone);
  dFacade.position.y = 0.58;
  dFacade.castShadow = true;
  const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.82, 6), gold);
  flagPole.position.y = 1.08;
  const flagTop = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.13, 0.02),
    new THREE.MeshStandardMaterial({ color: '#dc2626', emissive: '#991b1b', emissiveIntensity: 0.35 }),
  );
  flagTop.position.set(0.2, 1.38, 0);
  const flagBot = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.13, 0.02),
    new THREE.MeshStandardMaterial({ color: '#2563eb', emissive: '#1e3a8a', emissiveIntensity: 0.35 }),
  );
  flagBot.position.set(0.2, 1.25, 0);
  const dinhFlag = new THREE.Group();
  dinhFlag.add(flagTop, flagBot);
  dinhFlag.scale.setScalar(0.01);
  dinh.add(dBase, dFacade, flagPole, dinhFlag);
  root.add(dinh);

  // Stage beacons for the 3 distinct geographic regions
  const stageBeacons = [
    { pos: [-1.3, -0.35], mesh: createStageBeacon('#DC2626', 0.9) }, // Stage 0: Tây Nguyên
    { pos: [1.1, -3.55], mesh: createStageBeacon('#2563EB', 0.9) }, // Stage 1: Huế – Đà Nẵng
    { pos: [-0.2, 4.15], mesh: createStageBeacon('#16A34A', 1.05) }, // Stage 2: Sài Gòn – Dinh Độc Lập
  ];
  stageBeacons.forEach(({ pos: [x, z], mesh }) => {
    mesh.position.set(x, terrain.heightAt(x, z) + 0.15, z);
    root.add(mesh);
  });

  // STAGE-SYNCED & 5 COLOR-CODED HISTORICAL LAYERS
  const layers: AnimatedVectorLayer[] = [
    // Stage 0: Chiến dịch Tây Nguyên
    createVectorLayer(
      'layer-75-tay-nguyen',
      [
        [-2.8, -1.9],
        [-2.1, -1.1],
        [-1.3, -0.35],
        [0.4, 0.45],
      ],
      terrain.heightAt,
      '#DC2626',
      0.16,
      0.075,
      0,
    ),
    // Stage 1: Chiến dịch Huế – Đà Nẵng
    createVectorLayer(
      'layer-75-hue-danang',
      [
        [-0.3, -4.6],
        [0.65, -4.1],
        [1.1, -3.55],
        [1.45, -2.4],
      ],
      terrain.heightAt,
      '#2563EB',
      0.16,
      0.075,
      1,
    ),
    // Stage 2: 5 COLOR-CODED WINGS OF CHIẾN DỊCH HỒ CHÍ MINH (26–30/04/1975)
    // Nhóm 1 (Đỏ #DC2626): Hướng Tây Bắc (Quân đoàn 3)
    createVectorLayer(
      'wing-1-nw',
      [
        [-2.85, 1.55],
        [-1.75, 2.7],
        [-0.65, 3.75],
      ],
      terrain.heightAt,
      '#DC2626',
      0.2,
      0.075,
      2,
    ),
    // Nhóm 2 (Xanh dương #2563EB): Hướng Bắc (Quân đoàn 1)
    createVectorLayer(
      'wing-2-n',
      [
        [-0.35, 1.1],
        [-0.28, 2.55],
        [-0.22, 3.65],
      ],
      terrain.heightAt,
      '#2563EB',
      0.2,
      0.075,
      2,
    ),
    // Nhóm 3 (Xanh lá #16A34A): Hướng Đông – Đông Nam (Quân đoàn 2 & 4)
    createVectorLayer(
      'wing-3-e',
      [
        [2.65, 2.65],
        [1.5, 3.45],
        [0.45, 4.05],
      ],
      terrain.heightAt,
      '#16A34A',
      0.2,
      0.078,
      2,
    ),
    // Nhóm 4 (Cam #EA580C): Hướng Tây – Tây Nam (Đoàn 232)
    createVectorLayer(
      'wing-4-sw',
      [
        [-3.05, 4.7],
        [-1.9, 4.45],
        [-0.85, 4.2],
      ],
      terrain.heightAt,
      '#EA580C',
      0.2,
      0.075,
      2,
    ),
    // Nhóm 5 (Tím #7C3AED): Lực lượng biệt động & nổi dậy tại chỗ nội đô
    createVectorLayer(
      'wing-5-local',
      [
        [0.75, 5.45],
        [0.25, 4.9],
        [-0.18, 4.45],
      ],
      terrain.heightAt,
      '#7C3AED',
      0.22,
      0.072,
      2,
    ),
  ];
  layers.forEach((l) => root.add(l.group));

  terrain.scatterVegetation({
    count: 95,
    minY: 0.28,
    maxY: 2.6,
    style: 'tropical',
    avoid: (x, z) =>
      Math.hypot(x + 1.3, z + 0.35) < 0.95 ||
      Math.hypot(x - 1.1, z + 3.55) < 0.95 ||
      Math.hypot(x + 0.2, z - 4.15) < 1.35,
    seed: 1975,
  });

  terrain.contourLines.visible = true;
  let showRoutes = true;
  let highlightedLayer: string | null = null;

  return {
    root,
    environmentPreset: 'sandtable',
    heightAt: terrain.heightAt,
    contourLines: terrain.contourLines,
    setLayerVisible: (layer, visible) => {
      if (layer === 'contours') terrain.contourLines.visible = visible;
      if (layer === 'routes') showRoutes = visible;
    },
    setHistoricalLayerVisible: (id, visible) => {
      const found = layers.find((l) => l.id === id);
      if (found) found.userVisible = visible;
    },
    setHighlightedLayer: (id) => {
      highlightedLayer = id;
    },
    update: (elapsed, stageIndex, isPlaying, speed) => {
      updateVectorLayers(layers, elapsed, stageIndex, isPlaying, speed, showRoutes, highlightedLayer);

      // Pulse active stage landmark & geographic beacon
      stageBeacons.forEach(({ mesh }, idx) => {
        mesh.visible = idx === stageIndex;
        if (mesh.visible) {
          mesh.scale.setScalar(1 + Math.sin(elapsed * 3.6) * 0.16);
        }
      });

      // Gentle scale emphasis on active stage architectural landmark
      bmt.scale.setScalar(stageIndex === 0 ? 1.18 : 0.95);
      hue.scale.setScalar(stageIndex === 1 ? 1.18 : 0.95);
      dinh.scale.setScalar(stageIndex === 2 ? 1.14 : 0.95);

      // Liberation flag rises cleanly on Dinh Độc Lập in Stage 2
      const targetFlag = stageIndex === 2 ? 1.0 : 0.01;
      const cur = dinhFlag.scale.x + (targetFlag - dinhFlag.scale.x) * 0.1;
      dinhFlag.scale.setScalar(cur);
      dinhFlag.visible = cur > 0.04;
      if (dinhFlag.visible && isPlaying) {
        dinhFlag.rotation.y = Math.sin(elapsed * 4.5 * speed) * 0.2;
      }
    },
  };
}
