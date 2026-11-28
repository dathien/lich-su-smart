import * as THREE from 'three';
import type { MaterialLibrary } from '../materialLibrary';
import { createNaturalTerrain } from '../terrainEngine';
import type { BuiltHistoricalScene } from '../history3DBuilders';

function makeSteppedPyramid(
  baseSize: number,
  height: number,
  steps: number,
  steppedMat: THREE.Material,
  smoothMat: THREE.Material,
  goldMat: THREE.Material,
  hasModernApexCap = false,
): { group: THREE.Group; modernPart: THREE.Group; ancientPart: THREE.Group } {
  const group = new THREE.Group();
  const modernPart = new THREE.Group();
  const ancientPart = new THREE.Group();

  // Modern weathered stepped limestone courses
  const layerH = height / steps;
  for (let i = 0; i < steps; i++) {
    const frac = i / steps;
    const size = baseSize * (1 - frac * 0.94);
    if (hasModernApexCap && i >= steps - 3) continue;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(size, layerH * 1.02, size), steppedMat);
    mesh.position.y = layerH * (i + 0.5);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    modernPart.add(mesh);
  }

  // Khafre's signature preserved smooth limestone cap at apex
  if (hasModernApexCap) {
    const capH = layerH * 3.1;
    const capBase = baseSize * (3.1 / steps) * 0.72;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(capBase, capH, 4), smoothMat);
    cap.rotation.y = Math.PI / 4;
    cap.position.y = height - capH / 2;
    cap.castShadow = true;
    cap.receiveShadow = true;
    modernPart.add(cap);
  }

  // Ancient reconstruction: gleaming smooth white Tura limestone casing + golden pyramidion cap
  const bodyH = height * 0.91;
  const radius = (baseSize * Math.SQRT2) / 2;
  const smoothBody = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.09, radius, bodyH, 4),
    smoothMat,
  );
  smoothBody.rotation.y = Math.PI / 4;
  smoothBody.position.y = bodyH / 2;
  smoothBody.castShadow = true;
  smoothBody.receiveShadow = true;
  ancientPart.add(smoothBody);

  const capH = height * 0.1;
  const goldCap = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.095, capH, 4), goldMat);
  goldCap.rotation.y = Math.PI / 4;
  goldCap.position.y = bodyH + capH / 2;
  goldCap.castShadow = true;
  ancientPart.add(goldCap);

  ancientPart.visible = false;
  group.add(modernPart, ancientPart);
  return { group, modernPart, ancientPart };
}

export function buildEgyptGizaScene(mats: MaterialLibrary, segs: number): BuiltHistoricalScene {
  const root = new THREE.Group();
  const terrain = createNaturalTerrain('giza_desert', segs);
  root.add(terrain.group);

  const limestone = mats.getStoneMasonry('giza', [4, 2]);
  const whiteCasing = mats.getGizaWhiteCasing();
  const goldApex = mats.getGoldApex();
  const sandstone = mats.getStoneMasonry('sandstone', [2, 2]);

  const modernParts: THREE.Object3D[] = [];
  const ancientParts: THREE.Object3D[] = [];

  // 1. Khufu (Great Pyramid — 146.6m scale)
  const khufu = makeSteppedPyramid(4.2, 3.15, 16, limestone, whiteCasing, goldApex, false);
  const ky = terrain.heightAt(-1.8, -1.8) - 0.06;
  khufu.group.position.set(-1.8, ky, -1.8);
  root.add(khufu.group);
  modernParts.push(khufu.modernPart);
  ancientParts.push(khufu.ancientPart);

  // 2. Khafre (136.4m scale, preserved smooth apex cap)
  const khafre = makeSteppedPyramid(3.75, 2.95, 15, limestone, whiteCasing, goldApex, true);
  const kfy = terrain.heightAt(1.85, 0.35) - 0.06;
  khafre.group.position.set(1.85, kfy, 0.35);
  root.add(khafre.group);
  modernParts.push(khafre.modernPart);
  ancientParts.push(khafre.ancientPart);

  // 3. Menkaure (65m scale)
  const menkaure = makeSteppedPyramid(2.15, 1.55, 9, limestone, whiteCasing, goldApex, false);
  const my = terrain.heightAt(4.1, 2.95) - 0.06;
  menkaure.group.position.set(4.1, my, 2.95);
  root.add(menkaure.group);
  modernParts.push(menkaure.modernPart);
  ancientParts.push(menkaure.ancientPart);

  // 3 Queens' subsidiary pyramids near Menkaure / Khufu
  [
    [-4.35, -2.5],
    [-4.35, -1.55],
    [-4.35, -0.6],
  ].forEach(([qx, qz]) => {
    const q = makeSteppedPyramid(0.75, 0.56, 5, limestone, whiteCasing, goldApex, false);
    q.group.position.set(qx, terrain.heightAt(qx, qz) - 0.05, qz);
    root.add(q.group);
    modernParts.push(q.modernPart);
    ancientParts.push(q.ancientPart);
  });

  // Causeway & Valley Temple linking Khafre to the Sphinx precinct
  const causeway = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 4.1), sandstone);
  causeway.position.set(0.15, terrain.heightAt(0.15, 2.1) + 0.06, 2.1);
  causeway.rotation.y = -0.62;
  causeway.castShadow = true;
  causeway.receiveShadow = true;
  root.add(causeway);

  // Mortuary & Valley Temple ruins (pillared limestone court)
  const templeGroup = new THREE.Group();
  const tx = -1.6;
  const tz = 3.55;
  templeGroup.position.set(tx, terrain.heightAt(tx, tz), tz);
  const templeBase = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.22, 1.35), sandstone);
  templeBase.position.y = 0.11;
  templeBase.receiveShadow = true;
  templeGroup.add(templeBase);
  for (let i = -2; i <= 2; i++) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.68, 0.16), limestone);
    col.position.set(i * 0.36, 0.52, -0.45);
    col.castShadow = true;
    templeGroup.add(col);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.14, 0.24), sandstone);
  lintel.position.set(0, 0.9, -0.45);
  lintel.castShadow = true;
  templeGroup.add(lintel);
  root.add(templeGroup);

  // Great Sphinx of Giza (sculpted multi-part recumbent lion + royal nemes head)
  const sphinx = new THREE.Group();
  const sx = -2.2;
  const sz = 2.05;
  sphinx.position.set(sx, terrain.heightAt(sx, sz), sz);
  sphinx.rotation.y = 0.42;

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.18, 2.2), sandstone);
  plinth.position.y = 0.09;
  plinth.receiveShadow = true;
  sphinx.add(plinth);

  const lionBody = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.52, 1.35), limestone);
  lionBody.position.set(0, 0.42, -0.18);
  lionBody.castShadow = true;
  sphinx.add(lionBody);

  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.58, 0.44), limestone);
  chest.position.set(0, 0.52, 0.46);
  chest.castShadow = true;
  sphinx.add(chest);

  // Outstretched front paws
  [-0.19, 0.19].forEach((px) => {
    const paw = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.85), limestone);
    paw.position.set(px, 0.24, 0.72);
    paw.castShadow = true;
    sphinx.add(paw);
  });

  // Nemes royal headdress + carved head
  const nemes = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.34, 0.46, 6), sandstone);
  nemes.position.set(0, 0.92, 0.42);
  nemes.castShadow = true;
  sphinx.add(nemes);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 12), limestone);
  head.position.set(0, 0.94, 0.52);
  head.scale.set(0.9, 1.05, 0.95);
  head.castShadow = true;
  sphinx.add(head);
  root.add(sphinx);

  // Desert limestone boulders around perimeter
  terrain.scatterRocks({
    count: 26,
    minY: -0.1,
    maxY: 1.5,
    color: '#c29f6d',
    avoid: (x, z) => Math.hypot(x, z) < 5.1,
    seed: 303,
  });

  // Stage focus rings (Khufu vs Khafre/Sphinx)
  const stageRingGeo = new THREE.RingGeometry(1.15, 1.38, 32);
  stageRingGeo.rotateX(-Math.PI / 2);
  const khufuRing = new THREE.Mesh(
    stageRingGeo,
    new THREE.MeshBasicMaterial({ color: '#E5C57B', side: THREE.DoubleSide, transparent: true, opacity: 0.75 }),
  );
  khufuRing.position.set(-1.8, terrain.heightAt(-1.8, -1.8) + 0.08, -1.8);
  const sphinxRing = new THREE.Mesh(
    stageRingGeo,
    new THREE.MeshBasicMaterial({ color: '#38BDF8', side: THREE.DoubleSide, transparent: true, opacity: 0.75 }),
  );
  sphinxRing.position.set(-2.0, terrain.heightAt(-2.0, 2.3) + 0.08, 2.3);
  sphinxRing.visible = false;
  root.add(khufuRing, sphinxRing);

  let manualOverride: 'modern' | 'ancient' | null = null;
  const applyAncientMode = (isAncient: boolean) => {
    modernParts.forEach((p) => {
      p.visible = !isAncient;
    });
    ancientParts.forEach((p) => {
      p.visible = isAncient;
    });
  };

  return {
    root,
    environmentPreset: 'desert',
    heightAt: terrain.heightAt,
    contourLines: terrain.contourLines,
    supportsPeriodToggle: true,
    periodLabels: {
      modern: 'Hiện trạng ngày nay (Đá vôi bậc thang)',
      ancient: 'Phục dựng cổ đại (Áo đá trắng & Đỉnh vàng)',
    },
    setPeriodMode: (mode) => {
      manualOverride = mode;
      applyAncientMode(mode === 'ancient');
    },
    onStageChange: (stageIdx) => {
      manualOverride = null;
      applyAncientMode(stageIdx >= 1);
    },
    setLayerVisible: (layer, visible) => {
      if (layer === 'contours') terrain.contourLines.visible = visible;
    },
    update: (elapsed, stageIndex) => {
      if (manualOverride === null) {
        applyAncientMode(stageIndex >= 1);
      }
      khufuRing.visible = stageIndex === 0;
      sphinxRing.visible = stageIndex >= 1;
      const pulse = 1 + Math.sin(elapsed * 2.8) * 0.08;
      khufuRing.scale.setScalar(pulse * 1.9);
      sphinxRing.scale.setScalar(pulse * 1.15);
    },
  };
}

export function buildGreatWallScene(mats: MaterialLibrary, segs: number): BuiltHistoricalScene {
  const root = new THREE.Group();
  const terrain = createNaturalTerrain('great_wall_ridge', segs);
  root.add(terrain.group);

  const wallStone = mats.getStoneMasonry('great_wall', [2, 1]);
  const brick = mats.getStoneMasonry('great_wall_brick', [2, 2]);
  const roofMat = mats.getGlazedRoof('terracotta', [3, 2]);
  const timber = mats.getTimber('dark_lim');
  const fireMat = new THREE.MeshStandardMaterial({
    color: '#ff9632',
    emissive: '#ff5d12',
    emissiveIntensity: 1.5,
    roughness: 0.4,
  });

  // Exact ridge curve matching terrainEngine's great_wall_ridge preset
  const ridgeZ = (x: number) => Math.sin(x * 0.42) * 2.15 + Math.cos(x * 0.22) * 0.55;

  // Build continuous terrain-hugging stone masonry wall segments with merlons & stepped walkway
  const wallSegments = 46;
  const xMin = -6.8;
  const xMax = 6.8;
  const stepX = (xMax - xMin) / wallSegments;

  const merlonGeo = new THREE.BoxGeometry(0.18, 0.22, 0.11);
  const merlons: Array<{ pos: THREE.Vector3; rotY: number }> = [];

  for (let i = 0; i < wallSegments; i++) {
    const x0 = xMin + i * stepX;
    const x1 = x0 + stepX;
    const z0 = ridgeZ(x0);
    const z1 = ridgeZ(x1);
    const y0 = terrain.heightAt(x0, z0);
    const y1 = terrain.heightAt(x1, z1);

    const mx = (x0 + x1) / 2;
    const mz = (z0 + z1) / 2;
    const my = (y0 + y1) / 2;
    const dx = x1 - x0;
    const dz = z1 - z0;
    const dy = y1 - y0;
    const horizLen = Math.hypot(dx, dz);
    const yaw = -Math.atan2(dz, dx);
    const pitch = Math.atan2(dy, horizLen);

    const segGroup = new THREE.Group();
    segGroup.position.set(mx, my, mz);
    segGroup.rotation.y = yaw;

    // Deep stone base seated securely into mountain slope (never floats!)
    const baseHeight = 1.45;
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(horizLen * 1.12, baseHeight, 0.72),
      wallStone,
    );
    body.position.y = baseHeight * 0.5 - 0.65;
    body.rotation.z = pitch;
    body.castShadow = true;
    body.receiveShadow = true;
    segGroup.add(body);

    // Inner stone walkway pavement
    const walkway = new THREE.Mesh(
      new THREE.BoxGeometry(horizLen * 1.08, 0.08, 0.54),
      brick,
    );
    walkway.position.y = 0.79;
    walkway.rotation.z = pitch;
    walkway.receiveShadow = true;
    segGroup.add(walkway);

    // Outer & inner parapet walls
    [-0.31, 0.31].forEach((pz) => {
      const parapet = new THREE.Mesh(
        new THREE.BoxGeometry(horizLen * 1.1, 0.24, 0.1),
        brick,
      );
      parapet.position.set(0, 0.91, pz);
      parapet.rotation.z = pitch;
      parapet.castShadow = true;
      segGroup.add(parapet);
    });

    // Collect crenellated merlon positions on outer side (lỗ châu mai)
    if (i % 1 === 0) {
      const mWorld = new THREE.Vector3(0, 1.08, -0.31);
      mWorld.applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
      mWorld.add(new THREE.Vector3(mx, my, mz));
      merlons.push({ pos: mWorld, rotY: yaw });
    }

    root.add(segGroup);
  }

  // Instanced merlons for crisp battlements with great draw-call performance
  const merlonInst = new THREE.InstancedMesh(merlonGeo, brick, merlons.length);
  const dummy = new THREE.Object3D();
  merlons.forEach((m, idx) => {
    dummy.position.copy(m.pos);
    dummy.rotation.set(0, m.rotY, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    merlonInst.setMatrixAt(idx, dummy.matrix);
  });
  merlonInst.instanceMatrix.needsUpdate = true;
  merlonInst.castShadow = true;
  root.add(merlonInst);

  // Build 3 authentic Ming 2-story arched Watchtowers (Phong hỏa đài)
  const beaconFlames: THREE.Mesh[] = [];
  const towerXs = [-4.4, 0.1, 4.5];
  towerXs.forEach((tx, idx) => {
    const tz = ridgeZ(tx);
    const ty = terrain.heightAt(tx, tz);
    const tangentYaw = -Math.atan2(ridgeZ(tx + 0.3) - ridgeZ(tx - 0.3), 0.6);

    const tower = new THREE.Group();
    tower.position.set(tx, ty, tz);
    tower.rotation.y = tangentYaw;

    // Tapered stone foundation deeply grounded into mountain ridge
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.52, 1.85, 1.48), wallStone);
    base.position.y = 0.28;
    base.castShadow = true;
    base.receiveShadow = true;
    tower.add(base);

    // Upper brick watchtower fortress floor with arched windows/slits
    const upper = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.92, 1.32), brick);
    upper.position.y = 1.64;
    upper.castShadow = true;
    upper.receiveShadow = true;
    tower.add(upper);

    // Dark recessed arched doorways & arrow embrasures
    const archDark = mats.getSimplePBR('arch_dark', '#232220', 0.95);
    [-0.36, 0, 0.36].forEach((ax) => {
      [-0.67, 0.67].forEach((az) => {
        const slit = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.34, 0.04), archDark);
        slit.position.set(ax, 1.62, az);
        tower.add(slit);
      });
    });

    // Roof battlement crenellations around watchtower deck
    for (let k = -2; k <= 2; k++) {
      [-0.64, 0.64].forEach((ez) => {
        const c = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.1), brick);
        c.position.set(k * 0.28, 2.21, ez);
        c.castShadow = true;
        tower.add(c);
      });
      [-0.66, 0.66].forEach((ex) => {
        const c = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.22, 0.18), brick);
        c.position.set(ex, 2.21, k * 0.26);
        c.castShadow = true;
        tower.add(c);
      });
    }

    // Center main watchtower gets authentic Ming pitched grey-tile pavilion roof
    if (idx === 1) {
      const pavWall = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.44, 0.72), brick);
      pavWall.position.y = 2.32;
      pavWall.castShadow = true;
      tower.add(pavWall);

      const roofL = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.08, 0.56), roofMat);
      roofL.position.set(0, 2.66, -0.22);
      roofL.rotation.x = 0.48;
      roofL.castShadow = true;
      const roofR = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.08, 0.56), roofMat);
      roofR.position.set(0, 2.66, 0.22);
      roofR.rotation.x = -0.48;
      roofR.castShadow = true;
      const ridgeBeam = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.1, 0.1), timber);
      ridgeBeam.position.set(0, 2.79, 0);
      tower.add(roofL, roofR, ridgeBeam);
    } else {
      // Flanking watchtowers carry iron beacon fire braziers (khói lửa báo hiệu)
      const brazier = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.15, 0.2, 8), mats.getMetal('cast_iron'));
      brazier.position.set(0, 2.22, 0);
      tower.add(brazier);

      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 7), fireMat);
      flame.position.set(0, 2.48, 0);
      tower.add(flame);
      beaconFlames.push(flame);
    }

    root.add(tower);
  });

  // Scatter mountain pine trees & boulders strictly away from the wall strip
  terrain.scatterVegetation({
    count: 135,
    minY: -0.2,
    maxY: 3.1,
    maxSlope: 0.75,
    style: 'pine',
    avoid: (x, z) => Math.abs(z - ridgeZ(x)) < 1.35,
    seed: 412,
  });
  terrain.scatterRocks({
    count: 34,
    minY: 0.2,
    maxY: 3.2,
    color: '#7f7c73',
    avoid: (x, z) => Math.abs(z - ridgeZ(x)) < 1.15,
    seed: 515,
  });

  // Rising smoke puffs above flanking Ming beacon towers in Stage 1
  const smokePuffs: Array<{ mesh: THREE.Mesh; baseY: number; offset: number }> = [];
  const smokeMat = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    roughness: 1,
    transparent: true,
    opacity: 0.55,
  });
  [-4.4, 4.5].forEach((tx, tIdx) => {
    const tz = ridgeZ(tx);
    const ty = terrain.heightAt(tx, tz) + 2.75;
    for (let p = 0; p < 3; p++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.18 + p * 0.06, 10, 8), smokeMat);
      puff.position.set(tx, ty + p * 0.35, tz);
      puff.visible = false;
      root.add(puff);
      smokePuffs.push({ mesh: puff, baseY: ty, offset: p * 0.33 + tIdx * 0.2 });
    }
  });

  return {
    root,
    environmentPreset: 'mountain',
    heightAt: terrain.heightAt,
    contourLines: terrain.contourLines,
    setLayerVisible: (layer, visible) => {
      if (layer === 'contours') terrain.contourLines.visible = visible;
    },
    update: (elapsed, stageIndex, isPlaying, speed) => {
      const lit = stageIndex >= 1;
      beaconFlames.forEach((f, idx) => {
        f.visible = lit;
        if (lit && isPlaying) {
          const pulse = 1 + Math.sin(elapsed * 5.2 * speed + idx * 1.7) * 0.18;
          f.scale.set(1, pulse, 1);
        }
      });
      smokePuffs.forEach((sp) => {
        sp.mesh.visible = lit;
        if (lit) {
          const cycle = isPlaying ? ((elapsed * 0.45 * speed + sp.offset) % 1) : sp.offset % 1;
          sp.mesh.position.y = sp.baseY + cycle * 1.45;
          sp.mesh.scale.setScalar(0.65 + cycle * 1.05);
        }
      });
    },
  };
}

export function buildParthenonScene(mats: MaterialLibrary, segs: number): BuiltHistoricalScene {
  const root = new THREE.Group();
  const terrain = createNaturalTerrain('acropolis_rock', segs);
  root.add(terrain.group);

  const marble = mats.getMarbleDoric();
  const roofTile = mats.getGlazedRoof('terracotta', [5, 3]);
  const gold = mats.getGoldApex();

  const temple = new THREE.Group();
  temple.position.set(0, 1.18, 0);
  root.add(temple);

  // 3-stepped marble crepidoma / stylobate
  [
    { w: 6.9, d: 3.9, h: 0.16, y: 0.08 },
    { w: 6.58, d: 3.62, h: 0.16, y: 0.24 },
    { w: 6.26, d: 3.34, h: 0.16, y: 0.4 },
  ].forEach((s) => {
    const step = new THREE.Mesh(new THREE.BoxGeometry(s.w, s.h, s.d), marble);
    step.position.y = s.y;
    step.castShadow = true;
    step.receiveShadow = true;
    temple.add(step);
  });

  // Fluted Doric columns (8 x 12 peristyle) with echinus & abacus capitals
  const colGeo = new THREE.CylinderGeometry(0.115, 0.145, 2.05, 16);
  const echinusGeo = new THREE.CylinderGeometry(0.165, 0.115, 0.08, 12);
  const abacusGeo = new THREE.BoxGeometry(0.35, 0.07, 0.35);

  const colPositions: [number, number][] = [];
  const nx = 11;
  const nz = 6;
  for (let ix = 0; ix < nx; ix++) {
    for (let iz = 0; iz < nz; iz++) {
      if (ix === 0 || ix === nx - 1 || iz === 0 || iz === nz - 1) {
        colPositions.push([-2.85 + (ix / (nx - 1)) * 5.7, -1.42 + (iz / (nz - 1)) * 2.84]);
      }
    }
  }

  colPositions.forEach(([cx, cz]) => {
    const col = new THREE.Mesh(colGeo, marble);
    col.position.set(cx, 1.5, cz);
    col.castShadow = true;
    col.receiveShadow = true;
    const ech = new THREE.Mesh(echinusGeo, marble);
    ech.position.set(cx, 2.55, cz);
    const aba = new THREE.Mesh(abacusGeo, marble);
    aba.position.set(cx, 2.62, cz);
    aba.castShadow = true;
    temple.add(col, ech, aba);
  });

  // Inner Cella sanctuary walls + Athena Parthenos golden shrine figure
  const cella = new THREE.Mesh(new THREE.BoxGeometry(4.1, 1.98, 1.85), marble);
  cella.position.set(0, 1.48, 0);
  cella.castShadow = true;
  cella.receiveShadow = true;
  temple.add(cella);

  const shrineGold = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.15, 10), gold);
  shrineGold.position.set(2.22, 1.06, 0);
  temple.add(shrineGold);

  // Entablature (Architrave + Triglyph Frieze + Cornice)
  const architrave = new THREE.Mesh(new THREE.BoxGeometry(6.16, 0.28, 3.24), marble);
  architrave.position.y = 2.8;
  architrave.castShadow = true;
  temple.add(architrave);

  const frieze = new THREE.Mesh(new THREE.BoxGeometry(6.24, 0.24, 3.3), marble);
  frieze.position.y = 3.05;
  temple.add(frieze);

  // Subtle carved triglyphs along sides
  for (let i = -9; i <= 9; i++) {
    [-1.66, 1.66].forEach((fz) => {
      const trig = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.2, 0.05), mats.getStoneMasonry('sandstone', [1, 1]));
      trig.position.set(i * 0.31, 3.05, fz);
      temple.add(trig);
    });
  }

  // Triangular Pediments (East & West) + Pitched terracotta roof
  const pedShape = new THREE.Shape();
  pedShape.moveTo(-1.7, 0);
  pedShape.lineTo(1.7, 0);
  pedShape.lineTo(0, 0.86);
  pedShape.closePath();

  const pedGeo = new THREE.ExtrudeGeometry(pedShape, { depth: 6.26, bevelEnabled: false });
  pedGeo.rotateY(Math.PI / 2);
  pedGeo.translate(-3.13, 3.18, 0);
  const pediment = new THREE.Mesh(pedGeo, marble);
  pediment.castShadow = true;
  pediment.receiveShadow = true;
  temple.add(pediment);

  // Pitched roof slopes with terracotta tile texture
  const slopeLen = Math.hypot(1.78, 0.9);
  const slopeAng = Math.atan2(0.86, 1.72);
  [-1, 1].forEach((side) => {
    const roof = new THREE.Mesh(new THREE.BoxGeometry(6.48, 0.09, slopeLen), roofTile);
    roof.position.set(0, 3.63, side * 0.88);
    roof.rotation.x = side * slopeAng;
    roof.castShadow = true;
    roof.receiveShadow = true;
    temple.add(roof);
  });

  // Mediterranean scrub & limestone rocks on Acropolis slopes
  terrain.scatterVegetation({
    count: 42,
    minY: -0.2,
    maxY: 0.9,
    style: 'shrub',
    avoid: (x, z) => Math.abs(x) < 4.5 && Math.abs(z) < 3.1,
    seed: 601,
  });
  terrain.scatterRocks({
    count: 28,
    minY: -0.1,
    maxY: 1.15,
    color: '#9c9282',
    avoid: (x, z) => Math.abs(x) < 4.2 && Math.abs(z) < 2.8,
    seed: 602,
  });

  // Subtle architectural focus rings for Pediment (Stage 0) vs Doric Colonnade (Stage 1)
  const stageRing = new THREE.Mesh(
    new THREE.RingGeometry(0.45, 0.62, 28),
    new THREE.MeshBasicMaterial({ color: '#E5C57B', side: THREE.DoubleSide, transparent: true, opacity: 0.8 }),
  );
  stageRing.rotation.x = -Math.PI / 2;
  stageRing.position.set(0, 1.25, 0);
  root.add(stageRing);

  return {
    root,
    environmentPreset: 'daylight_heritage',
    heightAt: terrain.heightAt,
    contourLines: terrain.contourLines,
    setLayerVisible: (layer, visible) => {
      if (layer === 'contours') terrain.contourLines.visible = visible;
    },
    update: (elapsed, stageIndex, isPlaying, speed) => {
      if (stageIndex === 0) {
        stageRing.position.set(0, 5.25, 0);
        stageRing.scale.setScalar(2.4 + Math.sin(elapsed * 2.5) * 0.12);
      } else {
        stageRing.position.set(2.85, 1.72, 1.42);
        stageRing.scale.setScalar(1.0 + Math.sin(elapsed * 3.0) * 0.12);
      }
      if (isPlaying) {
        shrineGold.rotation.y = elapsed * 0.6 * speed;
      }
    },
  };
}

/** Đấu trường La Mã (Colosseum) — Multi-tier elliptical travertine arches & arena */
export function buildRomeColosseumScene(mats: MaterialLibrary, segs: number): BuiltHistoricalScene {
  const root = new THREE.Group();
  const terrain = createNaturalTerrain('heritage_courtyard', segs);
  root.add(terrain.group);

  const travertine = mats.getStoneMasonry('sandstone', [4, 2]);
  const arenaSand = mats.getSimplePBR('arena_sand', '#d9c39b', 0.92);

  const arena = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.7, 0.14, 36), arenaSand);
  arena.scale.set(1.22, 1, 0.88);
  arena.position.y = 0.08;
  arena.receiveShadow = true;
  root.add(arena);

  // 3 stepped elliptical colonnade tiers
  const pillarsPerRing = 28;
  for (let tier = 0; tier < 3; tier++) {
    const ry = 0.55 + tier * 0.85;
    const rx = 3.55 + tier * 0.16;
    const rz = 2.65 + tier * 0.14;
    for (let i = 0; i < pillarsPerRing; i++) {
      // Authentic preserved south/north profile: outer upper tier partially open
      if (tier === 2 && i > 17) continue;
      const a = (i / pillarsPerRing) * Math.PI * 2;
      const px = Math.cos(a) * rx;
      const pz = Math.sin(a) * rz;
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.78, 0.36), travertine);
      pier.position.set(px, ry, pz);
      pier.rotation.y = -a;
      pier.castShadow = true;
      root.add(pier);
    }
    const cornice = new THREE.Mesh(new THREE.TorusGeometry(rx, 0.16, 8, 44), travertine);
    cornice.rotation.x = Math.PI / 2;
    cornice.scale.set(1, rz / rx, 1);
    cornice.position.y = ry + 0.42;
    root.add(cornice);
  }

  return {
    root,
    environmentPreset: 'daylight_heritage',
    heightAt: terrain.heightAt,
    contourLines: terrain.contourLines,
  };
}

/** Đại Bảo tháp Sanchi (Ấn Độ cổ đại) — Hemispherical Anda dome, Medhi terrace & 4 Torana gateways */
export function buildIndiaSanchiScene(mats: MaterialLibrary, segs: number): BuiltHistoricalScene {
  const root = new THREE.Group();
  const terrain = createNaturalTerrain('heritage_courtyard', segs);
  root.add(terrain.group);

  const sandstone = mats.getStoneMasonry('sandstone', [3, 2]);
  const gold = mats.getGoldApex();

  const medhi = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.35, 0.65, 36), sandstone);
  medhi.position.y = 0.325;
  medhi.castShadow = true;
  medhi.receiveShadow = true;
  root.add(medhi);

  const anda = new THREE.Mesh(
    new THREE.SphereGeometry(2.75, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2),
    sandstone,
  );
  anda.position.y = 0.65;
  anda.castShadow = true;
  root.add(anda);

  const harmika = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.36, 0.95), sandstone);
  harmika.position.y = 3.45;
  const yashti = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.9, 10), gold);
  yashti.position.y = 3.95;
  root.add(harmika, yashti);
  [0.42, 0.34, 0.26].forEach((r, idx) => {
    const ch = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.05, 18), gold);
    ch.position.y = 3.85 + idx * 0.2;
    root.add(ch);
  });

  // 4 Cardinal Torana stone gateways
  [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].forEach((ang) => {
    const g = new THREE.Group();
    g.rotation.y = ang;
    g.position.set(Math.sin(ang) * 3.85, 0, Math.cos(ang) * 3.85);
    const pL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.2, 0.22), sandstone);
    pL.position.set(-0.55, 1.1, 0);
    const pR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.2, 0.22), sandstone);
    pR.position.set(0.55, 1.1, 0);
    g.add(pL, pR);
    [1.65, 1.98, 2.3].forEach((by) => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.14, 0.18), sandstone);
      bar.position.set(0, by, 0);
      g.add(bar);
    });
    root.add(g);
  });

  return {
    root,
    environmentPreset: 'daylight_heritage',
    heightAt: terrain.heightAt,
    contourLines: terrain.contourLines,
  };
}

/** Đền tháp Ziggurat thành bang Ur (Văn minh Lưỡng Hà cổ đại) */
export function buildMesopotamiaZigguratScene(mats: MaterialLibrary, segs: number): BuiltHistoricalScene {
  const root = new THREE.Group();
  const terrain = createNaturalTerrain('giza_desert', segs);
  root.add(terrain.group);

  const mudBrick = mats.getStoneMasonry('sandstone', [4, 2]);
  const levels = [
    { w: 6.4, d: 4.8, h: 1.25, y: 0.625 },
    { w: 4.5, d: 3.4, h: 1.05, y: 1.775 },
    { w: 2.8, d: 2.1, h: 0.85, y: 2.725 },
  ];
  levels.forEach((lv) => {
    const box = new THREE.Mesh(new THREE.BoxGeometry(lv.w, lv.h, lv.d), mudBrick);
    box.position.y = lv.y;
    box.castShadow = true;
    box.receiveShadow = true;
    root.add(box);
  });

  // Top shrine of Nanna
  const shrine = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.72, 1.1), mats.getSimplePBR('ur_shrine', '#2563EB', 0.5));
  shrine.position.y = 3.5;
  shrine.castShadow = true;
  root.add(shrine);

  // Triple monumental front staircases
  const centerStair = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.25, 3.2), mudBrick);
  centerStair.position.set(0, 0.88, 3.3);
  centerStair.rotation.x = 0.48;
  root.add(centerStair);

  return {
    root,
    environmentPreset: 'desert',
    heightAt: terrain.heightAt,
    contourLines: terrain.contourLines,
  };
}
