import * as THREE from 'three';
import type { MaterialLibrary } from '../materialLibrary';
import { createNaturalTerrain } from '../terrainEngine';
import type { BuiltHistoricalScene } from '../history3DBuilders';

/** Nhà máy Dệt & Động cơ hơi nước James Watt (Cách mạng công nghiệp lần 1) */
export function buildSteamFactoryScene(mats: MaterialLibrary): BuiltHistoricalScene {
  const root = new THREE.Group();

  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(11.5, 0.22, 8.6),
    mats.getStoneMasonry('great_wall', [5, 4]),
  );
  floor.position.y = -0.11;
  floor.receiveShadow = true;
  root.add(floor);

  const brick = mats.getStoneMasonry('industrial_brick', [4, 2]);
  const castIron = mats.getMetal('cast_iron');
  const copper = mats.getMetal('copper');
  const brass = mats.getMetal('brass');
  const steel = mats.getMetal('steel');
  const timber = mats.getTimber('dark_lim');

  // Factory rear & side brick workshop walls with arched clerestory windows
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(11.2, 4.4, 0.38), brick);
  backWall.position.set(0, 2.2, -3.8);
  backWall.receiveShadow = true;
  backWall.castShadow = true;
  root.add(backWall);

  const glassWindow = mats.getSimplePBR('factory_glass', '#9ec0d8', 0.22, 0.1, {
    emissive: '#7aa5c4',
    emissiveIntensity: 0.3,
  });
  [-3.4, -1.2, 1.2, 3.4].forEach((wx) => {
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.85, 0.42), glassWindow);
    win.position.set(wx, 2.4, -3.8);
    root.add(win);
  });

  // Tall Industrial Brick Chimney Stack
  const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.56, 5.2, 14), brick);
  chimney.position.set(-4.35, 2.6, -2.55);
  chimney.castShadow = true;
  root.add(chimney);

  // 1. Brick Furnace & Riveted Copper Cylindrical Steam Boiler
  const furnace = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.15, 1.55), brick);
  furnace.position.set(-3.1, 0.58, 0.45);
  furnace.castShadow = true;
  furnace.receiveShadow = true;
  root.add(furnace);

  const ember = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.42, 0.08),
    new THREE.MeshStandardMaterial({ color: '#ff8a2a', emissive: '#ff5200', emissiveIntensity: 1.4 }),
  );
  ember.position.set(-3.1, 0.42, 1.23);
  root.add(ember);

  const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 2.35, 24), copper);
  boiler.rotation.z = Math.PI / 2;
  boiler.position.set(-3.05, 1.58, 0.45);
  boiler.castShadow = true;
  root.add(boiler);

  // Brass boiler rivets & pressure gauge dome
  const steamDome = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.48, 16), brass);
  steamDome.position.set(-2.65, 2.36, 0.45);
  root.add(steamDome);

  // Steam pipe linking boiler to vertical steam cylinder
  const pipeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.65, 2.55, 0.45),
    new THREE.Vector3(-1.4, 2.62, 0.45),
    new THREE.Vector3(-0.9, 1.85, 0.45),
  ]);
  const steamPipe = new THREE.Mesh(new THREE.TubeGeometry(pipeCurve, 18, 0.085, 10, false), copper);
  steamPipe.castShadow = true;
  root.add(steamPipe);

  // 2. Vertical Steam Cylinder + Reciprocating Piston Rod
  const cylinder = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 1.65, 20), castIron);
  cylinder.position.set(-0.9, 1.02, 0.45);
  cylinder.castShadow = true;
  root.add(cylinder);

  const pistonRod = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1.6, 10), steel);
  pistonRod.position.set(-0.9, 2.35, 0.45);
  root.add(pistonRod);

  // 3. Cast-Iron A-Frame Pillar + Oscillating James Watt Overhead Walking Beam
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 3.0, 12), castIron);
  pillar.position.set(0.4, 1.5, 0.45);
  pillar.castShadow = true;
  root.add(pillar);

  const beamPivot = new THREE.Group();
  beamPivot.position.set(0.4, 3.05, 0.45);
  const beamBar = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.24, 0.28), castIron);
  beamBar.castShadow = true;
  const pivotHub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.36, 14), brass);
  pivotHub.rotation.x = Math.PI / 2;
  beamPivot.add(beamBar, pivotHub);
  root.add(beamPivot);

  // 4. Spoked Cast-Iron Flywheel + Connecting Rod
  const flywheelGroup = new THREE.Group();
  flywheelGroup.position.set(1.85, 1.48, 0.45);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.11, 14, 42), castIron);
  rim.castShadow = true;
  flywheelGroup.add(rim);
  for (let i = 0; i < 6; i++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.09, 0.08), castIron);
    spoke.rotation.z = (i * Math.PI) / 6;
    spoke.castShadow = true;
    flywheelGroup.add(spoke);
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.34, 16), brass);
  hub.rotation.x = Math.PI / 2;
  flywheelGroup.add(hub);
  root.add(flywheelGroup);

  const connectRod = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.95, 10), steel);
  connectRod.position.set(1.85, 2.25, 0.58);
  root.add(connectRod);

  // 5. Mechanical Textile Loom driven via power shaft on right side
  const loomGroup = new THREE.Group();
  loomGroup.position.set(3.85, 0, 0.45);
  const loomFrame = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.35, 1.55), timber);
  loomFrame.position.y = 0.68;
  loomFrame.castShadow = true;
  const clothRoll = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.2, 1.35, 16),
    mats.getSimplePBR('cotton_roll', '#e9e2d2', 0.9),
  );
  clothRoll.rotation.x = Math.PI / 2;
  clothRoll.position.set(0, 1.15, 0);
  const pulleyWheel = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.05, 10, 24), brass);
  pulleyWheel.position.set(-0.85, 0.95, 0);
  pulleyWheel.rotation.y = Math.PI / 2;
  loomGroup.add(loomFrame, clothRoll, pulleyWheel);
  root.add(loomGroup);

  // Overhead electric factory lamp strip illuminated in Stage 1 (CMCN lần thứ hai — Điện khí hóa)
  const lampMat = new THREE.MeshStandardMaterial({
    color: '#fef08a',
    emissive: '#f59e0b',
    emissiveIntensity: 0.1,
    roughness: 0.2,
  });
  const electricLamps = new THREE.Group();
  [-2.5, 0, 2.5].forEach((lx) => {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), lampMat);
    bulb.position.set(lx, 3.85, 0.45);
    electricLamps.add(bulb);
  });
  root.add(electricLamps);

  return {
    root,
    environmentPreset: 'industrial',
    update: (elapsed, stageIndex, isPlaying, speed) => {
      const stageBoost = stageIndex >= 1 ? 1.85 : 1.0;
      lampMat.emissiveIntensity = stageIndex >= 1 ? 1.65 : 0.08;
      if (!isPlaying) return;
      const omega = elapsed * 2.4 * speed * stageBoost;
      flywheelGroup.rotation.z = -omega;
      pulleyWheel.rotation.x = omega * 2.1;
      const rock = Math.sin(omega) * 0.22;
      beamPivot.rotation.z = rock;
      pistonRod.position.y = 2.25 - Math.sin(omega) * 0.26;
      connectRod.position.y = 2.18 + Math.sin(omega) * 0.26;
    },
  };
}

/** Không gian Triển lãm Liên hợp quốc & 3 Trụ cột Cộng đồng ASEAN */
export function buildUnAseanExhibitionScene(mats: MaterialLibrary): BuiltHistoricalScene {
  const root = new THREE.Group();

  const floor = new THREE.Mesh(
    new THREE.CylinderGeometry(6.8, 7.1, 0.28, 48),
    mats.getSimplePBR('gallery_slate', '#333b48', 0.45, 0.14),
  );
  floor.position.y = -0.14;
  floor.receiveShadow = true;
  root.add(floor);

  const brass = mats.getMetal('brass');
  const marble = mats.getMarbleDoric();
  const navyAccent = mats.getSimplePBR('un_navy', '#1d4d7c', 0.35, 0.25);

  // Central United Nations Peace & Diplomacy Globe on circular marble podium
  const podium = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.8, 0.56, 36), marble);
  podium.position.y = 0.28;
  podium.receiveShadow = true;
  podium.castShadow = true;
  root.add(podium);

  const globeGroup = new THREE.Group();
  globeGroup.position.set(0, 2.05, 0);
  const globeSphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.98, 32, 24),
    new THREE.MeshPhysicalMaterial({
      color: '#255c8f',
      roughness: 0.25,
      metalness: 0.15,
      clearcoat: 0.7,
    }),
  );
  globeSphere.castShadow = true;
  globeGroup.add(globeSphere);

  // Brass meridian & equator rings
  [0, Math.PI / 3, (2 * Math.PI) / 3].forEach((ry) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.04, 0.024, 10, 48), brass);
    ring.rotation.y = ry;
    globeGroup.add(ring);
  });
  const eqRing = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.032, 12, 48), brass);
  eqRing.rotation.x = Math.PI / 2 - 0.35;
  globeGroup.add(eqRing);
  root.add(globeGroup);

  // 3 Sculpted ASEAN Community Pillar Pavilions arranged in balanced crescent
  const pillarColors = ['#1d4d7c', '#b6893a', '#2e7054'];
  const pillarPos: [number, number][] = [
    [-3.45, 1.35],
    [0, -3.25],
    [3.45, 1.35],
  ];
  pillarPos.forEach(([px, pz], idx) => {
    const pGroup = new THREE.Group();
    pGroup.position.set(px, 0, pz);
    pGroup.lookAt(0, 0, 0);

    const base = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.32, 1.15), marble);
    base.position.y = 0.16;
    base.castShadow = true;
    const colL = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 2.15, 12), marble);
    colL.position.set(-0.68, 1.25, 0);
    colL.castShadow = true;
    const colR = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 2.15, 12), marble);
    colR.position.set(0.68, 1.25, 0);
    colR.castShadow = true;
    const plaque = new THREE.Mesh(
      new THREE.BoxGeometry(1.16, 1.48, 0.12),
      mats.getSimplePBR(`asean_panel_${idx}`, pillarColors[idx], 0.42, 0.18),
    );
    plaque.position.set(0, 1.28, 0);
    plaque.castShadow = true;
    const crown = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.18, 0.65), brass);
    crown.position.set(0, 2.38, 0);
    pGroup.add(base, colL, colR, plaque, crown);
    root.add(pGroup);
  });

  // 10 Subtle golden ASEAN member-state emblems on floor ring
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.55, 8), navyAccent);
    post.position.set(Math.cos(a) * 2.55, 0.275, Math.sin(a) * 2.55);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), brass);
    orb.position.set(Math.cos(a) * 2.55, 0.6, Math.sin(a) * 2.55);
    root.add(post, orb);
  }

  const stageRing = new THREE.Mesh(
    new THREE.RingGeometry(1.75, 2.0, 42),
    new THREE.MeshBasicMaterial({ color: '#38BDF8', side: THREE.DoubleSide, transparent: true, opacity: 0.8 }),
  );
  stageRing.rotation.x = -Math.PI / 2;
  stageRing.position.set(0, 0.05, 0);
  root.add(stageRing);

  return {
    root,
    environmentPreset: 'museum',
    update: (elapsed, stageIndex, isPlaying, speed) => {
      if (isPlaying) {
        globeGroup.rotation.y = elapsed * 0.35 * speed;
      }
      if (stageIndex === 0) {
        stageRing.position.set(0, 0.06, 0);
        stageRing.scale.setScalar(1.0 + Math.sin(elapsed * 2.8) * 0.06);
        (stageRing.material as THREE.MeshBasicMaterial).color.set('#38BDF8');
      } else {
        stageRing.position.set(0, 0.06, 0);
        stageRing.scale.setScalar(2.1 + Math.sin(elapsed * 2.8) * 0.06);
        (stageRing.material as THREE.MeshBasicMaterial).color.set('#E5C57B');
      }
    },
  };
}

/** Không gian Di sản Hồ Chí Minh — Nhà sàn Bác Hồ, Ao cá & Vườn xoài Phủ Chủ tịch */
export function buildHoChiMinhGalleryScene(mats: MaterialLibrary, segs: number): BuiltHistoricalScene {
  const root = new THREE.Group();
  const terrain = createNaturalTerrain('heritage_courtyard', segs);
  root.add(terrain.group);

  const teak = mats.getTimber('warm_teak');
  const darkWood = mats.getTimber('dark_lim');
  const roofTile = mats.getGlazedRoof('terracotta', [4, 2]);
  const gravel = mats.getSimplePBR('gravel_path', '#cfc4ae', 0.92);
  const water = mats.getWater('lotus');

  // Gravel walkway around Nhà sàn & Ao cá
  const path = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.06, 2.2), gravel);
  path.position.set(0, 0.03, 1.5);
  path.receiveShadow = true;
  root.add(path);

  // Ao cá Bác Hồ (Koi & Lotus Pond in front)
  const pondBorder = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.14, 3.1), mats.getStoneMasonry('sandstone', [3, 1]));
  pondBorder.position.set(0, 0.06, 3.55);
  const pondWater = new THREE.Mesh(new THREE.BoxGeometry(6.3, 0.12, 2.65), water);
  pondWater.position.set(0, 0.1, 3.55);
  root.add(pondBorder, pondWater);

  // Floating lotus pads on pond
  const padMat = mats.getSimplePBR('lotus_pad', '#3d7344', 0.78);
  [
    [-1.8, 3.3],
    [-1.2, 3.9],
    [0.8, 3.2],
    [1.7, 3.8],
    [2.1, 3.2],
  ].forEach(([lx, lz]) => {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.02, 12), padMat);
    pad.position.set(lx, 0.18, lz);
    root.add(pad);
  });

  // Nhà sàn Bác Hồ (Authentic 2-level wooden stilt house)
  const house = new THREE.Group();
  house.position.set(0, 0.04, -1.15);

  // Tiled ground terrace under stilts
  const terrace = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.14, 3.3), mats.getStoneMasonry('champa_brick', [4, 3]));
  terrace.position.y = 0.07;
  terrace.receiveShadow = true;
  house.add(terrace);

  // 8 Wooden Stilt Columns (Cột gỗ lim)
  [-2.1, -0.7, 0.7, 2.1].forEach((cx) => {
    [-1.25, 1.25].forEach((cz) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 1.55, 10), darkWood);
      col.position.set(cx, 0.88, cz);
      col.castShadow = true;
      house.add(col);
    });
  });

  // Ground-floor Politburo open-air wooden meeting table
  const table = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.08, 0.85), teak);
  table.position.set(0, 0.56, 0);
  table.castShadow = true;
  house.add(table);

  // Upper wooden floor & veranda balcony railing
  const upperDeck = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.14, 3.25), darkWood);
  upperDeck.position.y = 1.66;
  upperDeck.castShadow = true;
  house.add(upperDeck);

  // Upper timber rooms (Study room & Bedroom with warm wooden louvered shutters)
  const upperRoom = new THREE.Mesh(new THREE.BoxGeometry(4.35, 1.28, 2.25), teak);
  upperRoom.position.set(0, 2.36, -0.22);
  upperRoom.castShadow = true;
  upperRoom.receiveShadow = true;
  house.add(upperRoom);

  // Balcony railing along front veranda
  const railTop = new THREE.Mesh(new THREE.BoxGeometry(4.95, 0.07, 0.07), darkWood);
  railTop.position.set(0, 2.18, 1.48);
  house.add(railTop);
  for (let i = -8; i <= 8; i++) {
    const bal = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.45, 0.05), darkWood);
    bal.position.set(i * 0.29, 1.94, 1.48);
    house.add(bal);
  }

  // Wooden exterior staircase on right side
  const stair = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.12, 2.05), darkWood);
  stair.position.set(2.45, 0.9, 1.25);
  stair.rotation.x = 0.65;
  stair.castShadow = true;
  house.add(stair);

  // Sweeping traditional Vietnamese pitched terracotta tile roof
  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.15, 1.18, 4), roofTile);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.22, 1, 0.82);
  roof.position.set(0, 3.56, -0.05);
  roof.castShadow = true;
  house.add(roof);

  root.add(house);

  // Lush Mango & Banyan Presidential Garden
  terrain.scatterVegetation({
    count: 68,
    minY: -0.05,
    maxY: 0.4,
    style: 'tropical',
    avoid: (x, z) => Math.abs(x) < 3.9 && z > -3.4 && z < 5.3,
    seed: 1969,
  });

  const hcmRing = new THREE.Mesh(
    new THREE.RingGeometry(1.85, 2.1, 36),
    new THREE.MeshBasicMaterial({ color: '#E5C57B', side: THREE.DoubleSide, transparent: true, opacity: 0.78 }),
  );
  hcmRing.rotation.x = -Math.PI / 2;
  hcmRing.position.set(0, 0.12, -1.15);
  root.add(hcmRing);

  return {
    root,
    environmentPreset: 'daylight_heritage',
    heightAt: terrain.heightAt,
    contourLines: terrain.contourLines,
    update: (elapsed, stageIndex) => {
      hcmRing.position.set(0, 0.14, stageIndex === 0 ? -1.15 : 3.55);
      hcmRing.scale.setScalar(1.1 + Math.sin(elapsed * 2.8) * 0.07);
    },
  };
}
