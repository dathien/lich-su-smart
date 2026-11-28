import * as THREE from 'three';
import type { MaterialLibrary } from '../materialLibrary';
import { createNaturalTerrain } from '../terrainEngine';
import type { BuiltHistoricalScene } from '../history3DBuilders';

/** Trống đồng Đông Sơn (Ngọc Lũ) — Museum-grade archaeological Heger I silhouette + 1024px face relief */
export function buildDongSonScene(mats: MaterialLibrary): BuiltHistoricalScene {
  const root = new THREE.Group();

  // Dark honed limestone museum plinth + subtle gallery floor
  const floorMat = mats.getSimplePBR('museum_floor', '#2d323b', 0.78, 0.08);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(10, 48), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  const plinthMat = mats.getSimplePBR('museum_plinth', '#3c4048', 0.42, 0.12);
  const brassTrim = mats.getMetal('brass');

  const plinthBase = new THREE.Mesh(new THREE.CylinderGeometry(2.65, 2.85, 0.42, 48), plinthMat);
  plinthBase.position.y = 0.21;
  plinthBase.receiveShadow = true;
  plinthBase.castShadow = true;
  root.add(plinthBase);

  const plinthTop = new THREE.Mesh(new THREE.CylinderGeometry(2.38, 2.48, 0.22, 48), plinthMat);
  plinthTop.position.y = 0.53;
  plinthTop.receiveShadow = true;
  root.add(plinthTop);

  const brassRing = new THREE.Mesh(new THREE.TorusGeometry(2.44, 0.025, 12, 64), brassTrim);
  brassRing.rotation.x = Math.PI / 2;
  brassRing.position.y = 0.64;
  root.add(brassRing);

  // Main Drum Assembly centered on plinth
  const drumGroup = new THREE.Group();
  drumGroup.position.set(0, 0.65, 0);
  root.add(drumGroup);

  const bodyMat = mats.getDongSonBody();
  const faceMat = mats.getDongSonFace();

  // Accurate Ngọc Lũ Heger I Lathe Profile:
  // Flared foot (chân choãi) -> waisted cylindrical body (thân) -> bulging tang (tang trống phình) -> rim lip
  const profile: THREE.Vector2[] = [
    new THREE.Vector2(1.48, 0.0),
    new THREE.Vector2(1.44, 0.08),
    new THREE.Vector2(1.24, 0.45),
    new THREE.Vector2(1.12, 0.85),
    new THREE.Vector2(1.13, 1.38),
    new THREE.Vector2(1.26, 1.64),
    new THREE.Vector2(1.58, 1.98),
    new THREE.Vector2(1.74, 2.26),
    new THREE.Vector2(1.76, 2.38),
    new THREE.Vector2(1.82, 2.42), // overhanging lip rim (mặt trống chờm nhẹ)
    new THREE.Vector2(1.78, 2.46),
  ];
  const drumBody = new THREE.Mesh(new THREE.LatheGeometry(profile, 64), bodyMat);
  drumBody.castShadow = true;
  drumBody.receiveShadow = true;
  drumGroup.add(drumBody);

  // Sculpted raised cast bronze ribs (gờ nổi đúc khuôn) around tang and waist
  [0.86, 1.42, 1.92, 2.34].forEach((ry, i) => {
    const r = [1.13, 1.16, 1.54, 1.76][i];
    const rib = new THREE.Mesh(new THREE.TorusGeometry(r, 0.024, 10, 64), bodyMat);
    rib.rotation.x = Math.PI / 2;
    rib.position.y = ry;
    drumGroup.add(rib);
  });

  // High-resolution 1024px Ngọc Lũ Tympanum Face (Mặt trống)
  const faceDisk = new THREE.Mesh(new THREE.CircleGeometry(1.79, 64), faceMat);
  faceDisk.rotation.x = -Math.PI / 2;
  faceDisk.position.y = 2.465;
  faceDisk.receiveShadow = true;
  drumGroup.add(faceDisk);

  // Subtle physical raised 3D central sun boss so specular museum spotlight catches real relief
  const sunBoss = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.45),
    brassTrim,
  );
  sunBoss.scale.set(1, 0.35, 1);
  sunBoss.position.y = 2.455;
  drumGroup.add(sunBoss);

  // 4 Pairs of twin braided-rope bronze handles (4 quai kép hình băng thừng) at 90° intervals
  const handleMat = mats.getSimplePBR('dongson_handle', '#664e2b', 0.36, 0.75);
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2 + Math.PI / 4;
    const pairGroup = new THREE.Group();
    pairGroup.rotation.y = ang;
    [-0.14, 0.14].forEach((offsetZ) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(1.56, 2.02, offsetZ),
        new THREE.Vector3(1.88, 1.88, offsetZ),
        new THREE.Vector3(1.82, 1.58, offsetZ),
        new THREE.Vector3(1.22, 1.48, offsetZ),
      ]);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.045, 8, false), handleMat);
      tube.castShadow = true;
      pairGroup.add(tube);
    });
    drumGroup.add(pairGroup);
  }

  // Secondary context display: scale bronze diorama of Đông Sơn curved-roof stilt house (nhà sàn mái cong)
  const sideDisplay = new THREE.Group();
  sideDisplay.position.set(3.45, 0, 1.1);
  const sidePed = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.62, 1.25), plinthMat);
  sidePed.position.y = 0.31;
  sidePed.castShadow = true;
  sidePed.receiveShadow = true;
  sideDisplay.add(sidePed);

  const timber = mats.getTimber('dark_lim');
  const thatch = mats.getSimplePBR('dongson_thatch', '#9c8357', 0.9);
  // Stilt pillars
  [-0.4, 0.4].forEach((px) => {
    [-0.28, 0.28].forEach((pz) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.48, 8), timber);
      post.position.set(px, 0.86, pz);
      post.castShadow = true;
      sideDisplay.add(post);
    });
  });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.06, 0.72), timber);
  deck.position.y = 1.08;
  sideDisplay.add(deck);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.34, 0.56), timber);
  cabin.position.y = 1.28;
  sideDisplay.add(cabin);
  // Iconic curved boat-shaped roof (mái hình thuyền Đông Sơn)
  const roofCurveShape = new THREE.Shape();
  roofCurveShape.moveTo(-0.68, 0.26);
  roofCurveShape.quadraticCurveTo(0, -0.02, 0.68, 0.26);
  roofCurveShape.lineTo(0.48, -0.18);
  roofCurveShape.lineTo(-0.48, -0.18);
  roofCurveShape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(roofCurveShape, { depth: 0.74, bevelEnabled: false });
  roofGeo.translate(0, 1.54, -0.37);
  const roofMesh = new THREE.Mesh(roofGeo, thatch);
  roofMesh.castShadow = true;
  sideDisplay.add(roofMesh);
  root.add(sideDisplay);

  // Stage spotlight rings for Mặt trống 14 cánh (Stage 1) and Nhà sàn Đông Sơn (Stage 2)
  const faceHighlightRing = new THREE.Mesh(
    new THREE.RingGeometry(1.42, 1.58, 48),
    new THREE.MeshBasicMaterial({ color: '#F4D380', side: THREE.DoubleSide, transparent: true, opacity: 0.85 }),
  );
  faceHighlightRing.rotation.x = -Math.PI / 2;
  faceHighlightRing.position.set(0, 3.13, 0);
  faceHighlightRing.visible = false;
  root.add(faceHighlightRing);

  const houseHighlightRing = new THREE.Mesh(
    new THREE.RingGeometry(0.92, 1.08, 32),
    new THREE.MeshBasicMaterial({ color: '#16A34A', side: THREE.DoubleSide, transparent: true, opacity: 0.82 }),
  );
  houseHighlightRing.rotation.x = -Math.PI / 2;
  houseHighlightRing.position.set(3.45, 0.05, 1.1);
  houseHighlightRing.visible = false;
  root.add(houseHighlightRing);

  return {
    root,
    environmentPreset: 'museum',
    update: (elapsed, stageIndex, isPlaying, speed) => {
      if (isPlaying) {
        const rotRate = stageIndex === 1 ? 0.34 : 0.18;
        drumGroup.rotation.y = elapsed * rotRate * speed;
      }
      faceHighlightRing.visible = stageIndex === 1;
      if (faceHighlightRing.visible) {
        faceHighlightRing.scale.setScalar(1 + Math.sin(elapsed * 3.5) * 0.05);
      }
      houseHighlightRing.visible = stageIndex === 2;
      if (houseHighlightRing.visible) {
        houseHighlightRing.scale.setScalar(1 + Math.sin(elapsed * 3.5) * 0.08);
      }
      sideDisplay.scale.setScalar(stageIndex === 2 ? 1.1 : 1.0);
    },
  };
}

/** Thành Cổ Loa (3 vòng thành xoắn ốc + hào nước + Đầm Cả + Hoàng Giang) */
export function buildCoLoaScene(mats: MaterialLibrary, segs: number): BuiltHistoricalScene {
  const root = new THREE.Group();
  const terrain = createNaturalTerrain('co_loa_delta', segs);
  root.add(terrain.group);

  const rampartMat = mats.getSimplePBR('earthen_rampart', '#8e734e', 0.92);
  const stoneGate = mats.getStoneMasonry('sandstone', [2, 1]);
  const waterMat = mats.getWater('moat');
  const roofMat = mats.getGlazedRoof('terracotta', [3, 2]);
  const timber = mats.getTimber('dark_lim');

  // Helper to build organic closed earthen rampart + adjacent water moat
  const buildOrganicRing = (
    rx: number,
    rz: number,
    height: number,
    wallWidth: number,
    wobble: number,
    moatOffset: number,
  ) => {
    const pts: THREE.Vector3[] = [];
    const moatPts: THREE.Vector3[] = [];
    const N = 48;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      const perturb = 1 + Math.sin(a * 3 + wobble) * 0.1 + Math.cos(a * 2 - wobble) * 0.08;
      const x = Math.cos(a) * rx * perturb;
      const z = Math.sin(a) * rz * perturb;
      pts.push(new THREE.Vector3(x, terrain.heightAt(x, z) + height * 0.36, z));
      moatPts.push(
        new THREE.Vector3(
          Math.cos(a) * (rx + moatOffset) * perturb,
          0.02,
          Math.sin(a) * (rz + moatOffset) * perturb,
        ),
      );
    }
    const wallCurve = new THREE.CatmullRomCurve3(pts, true);
    const wallMesh = new THREE.Mesh(new THREE.TubeGeometry(wallCurve, 72, wallWidth, 6, true), rampartMat);
    wallMesh.scale.set(1, height / wallWidth, 1);
    wallMesh.castShadow = true;
    wallMesh.receiveShadow = true;
    root.add(wallMesh);

    const moatCurve = new THREE.CatmullRomCurve3(moatPts, true);
    const moatMesh = new THREE.Mesh(new THREE.TubeGeometry(moatCurve, 64, 0.28, 6, true), waterMat);
    moatMesh.scale.set(1, 0.12, 1);
    root.add(moatMesh);

    // Defensive earthen bastions (hỏa hồi) + wooden watchtowers
    for (let b = 0; b < 6; b++) {
      const p = wallCurve.getPoint(b / 6);
      const bastion = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, height * 1.1, 8), rampartMat);
      bastion.position.set(p.x, p.y + 0.1, p.z);
      bastion.castShadow = true;
      root.add(bastion);
      if (b % 2 === 0) {
        const towerRoof = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.25, 4), roofMat);
        towerRoof.position.set(p.x, p.y + height * 0.85, p.z);
        towerRoof.rotation.y = Math.PI / 4;
        root.add(towerRoof);
      }
    }
  };

  // Outer Rampart (Thành Ngoại) & Middle Rampart (Thành Trung)
  buildOrganicRing(5.1, 4.3, 0.56, 0.32, 0.4, 0.55);
  buildOrganicRing(3.1, 2.55, 0.64, 0.28, 1.3, 0.45);

  // Inner Rectangular Citadel (Thành Nội) with Southern Gate
  const innerGroup = new THREE.Group();
  const iy = terrain.heightAt(0, 0);
  innerGroup.position.set(0, iy, 0);
  [
    [0, -1.15, 2.5, 0.28],
    [0, 1.15, 2.5, 0.28],
    [-1.25, 0, 0.28, 2.3],
    [1.25, 0, 0.28, 2.3],
  ].forEach(([wx, wz, ww, wd]) => {
    const w = new THREE.Mesh(new THREE.BoxGeometry(ww, 0.65, wd), stoneGate);
    w.position.set(wx, 0.32, wz);
    w.castShadow = true;
    w.receiveShadow = true;
    innerGroup.add(w);
  });

  // An Dương Vương Palace inside Thành Nội
  const palBase = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.18, 0.92), stoneGate);
  palBase.position.y = 0.09;
  const palBody = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.44, 0.68), timber);
  palBody.position.y = 0.38;
  const palRoof = new THREE.Mesh(new THREE.ConeGeometry(0.92, 0.48, 4), roofMat);
  palRoof.rotation.y = Math.PI / 4;
  palRoof.scale.set(1.25, 1, 0.85);
  palRoof.position.y = 0.82;
  palRoof.castShadow = true;
  innerGroup.add(palBase, palBody, palRoof);
  root.add(innerGroup);

  // Hoàng Giang River + Đầm Cả internal naval basin on the south
  const river = new THREE.Mesh(new THREE.BoxGeometry(14.8, 0.08, 1.45), waterMat);
  river.position.set(0, -0.18, 5.45);
  root.add(river);

  const damCa = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.08, 24), waterMat);
  damCa.position.set(1.5, -0.02, 3.2);
  root.add(damCa);

  terrain.scatterVegetation({
    count: 80,
    minY: -0.02,
    maxY: 0.5,
    style: 'tropical',
    avoid: (x, z) => Math.hypot(x, z) < 5.75 || z > 4.4,
    seed: 707,
  });

  const clRing = new THREE.Mesh(
    new THREE.RingGeometry(1.6, 1.85, 36),
    new THREE.MeshBasicMaterial({ color: '#E5C57B', side: THREE.DoubleSide, transparent: true, opacity: 0.8 }),
  );
  clRing.rotation.x = -Math.PI / 2;
  clRing.position.set(0, 0.25, 0);
  root.add(clRing);

  return {
    root,
    environmentPreset: 'daylight_heritage',
    heightAt: terrain.heightAt,
    contourLines: terrain.contourLines,
    setLayerVisible: (layer, visible) => {
      if (layer === 'contours') terrain.contourLines.visible = visible;
    },
    update: (elapsed, stageIndex) => {
      if (stageIndex === 0) {
        clRing.position.set(0, 0.28, 0);
        (clRing.material as THREE.MeshBasicMaterial).color.set('#E5C57B');
        clRing.scale.setScalar(1.0 + Math.sin(elapsed * 2.8) * 0.06);
      } else {
        clRing.position.set(1.5, 0.08, 3.2);
        (clRing.material as THREE.MeshBasicMaterial).color.set('#38BDF8');
        clRing.scale.setScalar(0.85 + Math.sin(elapsed * 3.2) * 0.1);
      }
    },
  };
}

/** Thánh địa Mỹ Sơn — Ornate Champa red-brick Kalan Sanctuary inside lush mountain valley */
export function buildMySonChampaScene(mats: MaterialLibrary, segs: number): BuiltHistoricalScene {
  const root = new THREE.Group();
  const terrain = createNaturalTerrain('my_son_valley', segs);
  root.add(terrain.group);

  const brick = mats.getStoneMasonry('champa_brick', [2, 3]);
  const sandstone = mats.getStoneMasonry('sandstone', [2, 1]);

  const buildKalanTower = (scale: number, x: number, z: number) => {
    const g = new THREE.Group();
    const y = terrain.heightAt(x, z);
    g.position.set(x, y, z);
    g.scale.setScalar(scale);

    // Molded stepped brick plinth (Đế tháp)
    const base1 = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.34, 2.4), brick);
    base1.position.y = 0.17;
    const base2 = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.26, 2.05), brick);
    base2.position.y = 0.47;
    base1.castShadow = true;
    base1.receiveShadow = true;
    base2.castShadow = true;
    g.add(base1, base2);

    // Main sanctuary body (Thân tháp) with vertical recessed pilasters & false doors
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.72, 1.85, 1.72), brick);
    body.position.y = 1.52;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    // Decorative pilasters & arched sandstone kudu frames on all 4 faces
    for (let side = 0; side < 4; side++) {
      const f = new THREE.Group();
      f.rotation.y = (side * Math.PI) / 2;
      // Sandstone doorway / false door
      const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.15, 0.16), sandstone);
      doorFrame.position.set(0, 1.25, 0.88);
      doorFrame.castShadow = true;
      f.add(doorFrame);
      const archCrown = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.48, 4), brick);
      archCrown.rotation.y = Math.PI / 4;
      archCrown.position.set(0, 2.0, 0.88);
      f.add(archCrown);
      // Flanking pilasters
      [-0.64, 0.64].forEach((px) => {
        const pil = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.82, 0.12), brick);
        pil.position.set(px, 1.52, 0.86);
        f.add(pil);
      });
      g.add(f);
    }

    // 3 Receding ornamental upper tiers (Mái tháp giật cấp) with corner miniature turrets (tháp góc)
    const tiers = [
      { w: 1.48, h: 0.56, y: 2.74 },
      { w: 1.12, h: 0.48, y: 3.26 },
      { w: 0.78, h: 0.42, y: 3.71 },
    ];
    tiers.forEach((t) => {
      const tier = new THREE.Mesh(new THREE.BoxGeometry(t.w, t.h, t.w), brick);
      tier.position.y = t.y;
      tier.castShadow = true;
      g.add(tier);

      // 4 miniature corner turrets
      const cOff = t.w * 0.46;
      [
        [-cOff, -cOff],
        [cOff, -cOff],
        [-cOff, cOff],
        [cOff, cOff],
      ].forEach(([cx, cz]) => {
        const turret = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.32, 4), brick);
        turret.rotation.y = Math.PI / 4;
        turret.position.set(cx, t.y + t.h * 0.45, cz);
        g.add(turret);
      });
    });

    // Sandstone lotus finial (Amala / chóp tháp)
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.52, 8), sandstone);
    finial.position.y = 4.18;
    finial.castShadow = true;
    g.add(finial);

    root.add(g);
  };

  // Main Kalan Sanctuary + Mandapa Hall + Flanking Sub-tower
  buildKalanTower(1.08, -0.4, -0.35);
  buildKalanTower(0.76, 2.25, -1.2);
  buildKalanTower(0.64, -2.5, 1.35);

  // Mandapa vestibule hall facing East
  const mandapa = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.92, 1.25), brick);
  mandapa.position.set(1.45, terrain.heightAt(1.45, 1.1) + 0.46, 1.1);
  mandapa.castShadow = true;
  mandapa.receiveShadow = true;
  root.add(mandapa);

  // Sacred brick courtyard pavement
  const court = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.4, 0.08, 36), sandstone);
  court.position.y = 0.02;
  court.receiveShadow = true;
  root.add(court);

  terrain.scatterVegetation({
    count: 115,
    minY: 0.15,
    maxY: 3.1,
    style: 'tropical',
    avoid: (x, z) => Math.hypot(x, z) < 4.5,
    seed: 808,
  });

  const msRing = new THREE.Mesh(
    new THREE.RingGeometry(1.55, 1.8, 36),
    new THREE.MeshBasicMaterial({ color: '#EA580C', side: THREE.DoubleSide, transparent: true, opacity: 0.78 }),
  );
  msRing.rotation.x = -Math.PI / 2;
  msRing.position.set(-0.4, 0.15, -0.35);
  root.add(msRing);

  return {
    root,
    environmentPreset: 'mountain',
    heightAt: terrain.heightAt,
    contourLines: terrain.contourLines,
    setLayerVisible: (layer, visible) => {
      if (layer === 'contours') terrain.contourLines.visible = visible;
    },
    update: (elapsed, stageIndex) => {
      msRing.scale.setScalar((stageIndex === 1 ? 1.0 : 2.15) + Math.sin(elapsed * 2.8) * 0.07);
      msRing.position.y = stageIndex === 1 ? 0.16 : 0.12;
    },
  };
}

/** Hoàng thành Thăng Long — Đoan Môn 5 arched gates + Điện Kính Thiên dragon stone steps */
export function buildThangLongScene(mats: MaterialLibrary, segs: number): BuiltHistoricalScene {
  const root = new THREE.Group();
  const terrain = createNaturalTerrain('heritage_courtyard', segs);
  root.add(terrain.group);

  const brickWall = mats.getStoneMasonry('sandstone', [4, 1]);
  const courtTile = mats.getStoneMasonry('champa_brick', [8, 8]);
  const yellowRoof = mats.getGlazedRoof('yellow', [4, 2]);
  const lacquerRed = mats.getTimber('lacquer_red');
  const dragonStone = mats.getMarbleDoric();

  // Bát Tràng paved imperial courtyard
  const plaza = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.1, 10.5), courtTile);
  plaza.position.y = 0.05;
  plaza.receiveShadow = true;
  root.add(plaza);

  // Đoan Môn 5-gate citadel wall (Front south)
  const doanMon = new THREE.Group();
  doanMon.position.set(0, 0.1, 2.35);
  const wallBase = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.55, 1.25), brickWall);
  wallBase.position.y = 0.775;
  wallBase.castShadow = true;
  wallBase.receiveShadow = true;
  doanMon.add(wallBase);

  // 5 Arched stone portals (1 tall central royal gate + 4 flanking gates)
  const archDark = mats.getSimplePBR('portal_dark', '#1f2329', 0.95);
  [-2.4, -1.25, 0, 1.25, 2.4].forEach((gx, idx) => {
    const isMain = idx === 2;
    const gw = isMain ? 0.86 : 0.62;
    const gh = isMain ? 1.15 : 0.88;
    const portal = new THREE.Mesh(new THREE.BoxGeometry(gw, gh, 1.32), archDark);
    portal.position.set(gx, gh / 2, 0);
    doanMon.add(portal);
    const archTop = new THREE.Mesh(new THREE.CylinderGeometry(gw / 2, gw / 2, 1.34, 16), archDark);
    archTop.rotation.x = Math.PI / 2;
    archTop.position.set(gx, gh, 0);
    doanMon.add(archTop);
  });

  // Upper Đoan Môn wooden pavilion with 2-tiered glazed yellow roof
  const pavBody = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.78, 0.92), lacquerRed);
  pavBody.position.y = 1.95;
  pavBody.castShadow = true;
  const roof1 = new THREE.Mesh(new THREE.ConeGeometry(2.25, 0.62, 4), yellowRoof);
  roof1.rotation.y = Math.PI / 4;
  roof1.scale.set(1.28, 1, 0.68);
  roof1.position.y = 2.55;
  roof1.castShadow = true;
  const roof2 = new THREE.Mesh(new THREE.ConeGeometry(1.55, 0.52, 4), yellowRoof);
  roof2.rotation.y = Math.PI / 4;
  roof2.scale.set(1.25, 1, 0.66);
  roof2.position.y = 3.05;
  roof2.castShadow = true;
  doanMon.add(pavBody, roof1, roof2);
  root.add(doanMon);

  // Nền Điện Kính Thiên (Rear north) with 4 carved stone dragon balustrades (Thềm rồng đá)
  const kinhThien = new THREE.Group();
  kinhThien.position.set(0, 0.1, -2.25);
  const terrace1 = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.45, 3.2), brickWall);
  terrace1.position.y = 0.225;
  terrace1.castShadow = true;
  terrace1.receiveShadow = true;
  const terrace2 = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.45, 2.4), brickWall);
  terrace2.position.y = 0.675;
  terrace2.castShadow = true;
  kinhThien.add(terrace1, terrace2);

  // Carved stone steps & 4 sinuous dragon balustrades
  const steps = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.68, 1.05), dragonStone);
  steps.position.set(0, 0.34, 1.85);
  kinhThien.add(steps);

  [-1.08, -0.36, 0.36, 1.08].forEach((dx) => {
    const dragonCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dx, 0.92, 1.32),
      new THREE.Vector3(dx, 0.68, 1.72),
      new THREE.Vector3(dx, 0.44, 2.08),
      new THREE.Vector3(dx, 0.22, 2.42),
    ]);
    const dragon = new THREE.Mesh(new THREE.TubeGeometry(dragonCurve, 14, 0.085, 8, false), dragonStone);
    dragon.castShadow = true;
    kinhThien.add(dragon);
  });

  // Archaeological column base stones (chân tảng đá thời Lý–Trần) on terrace
  for (let ix = -2; ix <= 2; ix++) {
    for (let iz = -1; iz <= 1; iz += 2) {
      const stonePad = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.1, 12), dragonStone);
      stonePad.position.set(ix * 0.95, 0.95, iz * 0.55);
      kinhThien.add(stonePad);
    }
  }
  root.add(kinhThien);

  terrain.scatterVegetation({
    count: 46,
    minY: -0.1,
    maxY: 0.4,
    style: 'tropical',
    avoid: (x, z) => Math.abs(x) < 5.5 && Math.abs(z) < 5.5,
    seed: 901,
  });

  const tlRing = new THREE.Mesh(
    new THREE.RingGeometry(1.4, 1.65, 36),
    new THREE.MeshBasicMaterial({ color: '#E5C57B', side: THREE.DoubleSide, transparent: true, opacity: 0.8 }),
  );
  tlRing.rotation.x = -Math.PI / 2;
  tlRing.position.set(0, 0.16, 2.35);
  root.add(tlRing);

  return {
    root,
    environmentPreset: 'daylight_heritage',
    heightAt: terrain.heightAt,
    contourLines: terrain.contourLines,
    update: (elapsed, stageIndex) => {
      tlRing.position.set(0, 0.16, stageIndex === 0 ? 2.35 : -2.25);
      tlRing.scale.setScalar(1.15 + Math.sin(elapsed * 3.0) * 0.08);
    },
  };
}

/** Văn Miếu – Quốc Tử Giám — Khuê Văn Các (8 curved roofs + circular sun windows), Giếng Thiên Quang, Nhà bia Tiến sĩ */
export function buildVanMieuScene(mats: MaterialLibrary, segs: number): BuiltHistoricalScene {
  const root = new THREE.Group();
  const terrain = createNaturalTerrain('heritage_courtyard', segs);
  root.add(terrain.group);

  const brick = mats.getStoneMasonry('champa_brick', [3, 3]);
  const stone = mats.getStoneMasonry('sandstone', [3, 3]);
  const lacquerRed = mats.getTimber('lacquer_red');
  const tileRoof = mats.getGlazedRoof('terracotta', [4, 2]);
  const water = mats.getWater('lotus');
  const stelaStone = mats.getSimplePBR('stela_stone', '#5c6066', 0.65);

  // Courtyard paving
  const court = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.1, 10.8), stone);
  court.position.y = 0.05;
  court.receiveShadow = true;
  root.add(court);

  // 1. Khuê Văn Các (South front)
  const khueVan = new THREE.Group();
  khueVan.position.set(0, 0.1, 2.75);

  const kvPlinth = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.24, 2.2), stone);
  kvPlinth.position.y = 0.12;
  khueVan.add(kvPlinth);

  // 4 Square brick piers
  [
    [-0.72, -0.72],
    [0.72, -0.72],
    [-0.72, 0.72],
    [0.72, 0.72],
  ].forEach(([px, pz]) => {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.35, 0.42), brick);
    pier.position.set(px, 0.9, pz);
    pier.castShadow = true;
    khueVan.add(pier);
  });

  // Lower veranda roof tier
  const kvRoof1 = new THREE.Mesh(new THREE.ConeGeometry(1.98, 0.52, 4), tileRoof);
  kvRoof1.rotation.y = Math.PI / 4;
  kvRoof1.position.y = 1.82;
  kvRoof1.castShadow = true;
  khueVan.add(kvRoof1);

  // Upper crimson timber pavilion with iconic circular radiating sun windows
  const kvUpper = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.05, 1.42), lacquerRed);
  kvUpper.position.y = 2.48;
  kvUpper.castShadow = true;
  khueVan.add(kvUpper);

  const gold = mats.getGoldApex();
  for (let s = 0; s < 4; s++) {
    const wf = new THREE.Group();
    wf.rotation.y = (s * Math.PI) / 2;
    const sunRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.04, 10, 24), gold);
    sunRing.position.set(0, 2.5, 0.72);
    wf.add(sunRing);
    for (let ray = 0; ray < 8; ray++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.52, 0.03), gold);
      spoke.position.set(0, 2.5, 0.72);
      spoke.rotation.z = (ray * Math.PI) / 4;
      wf.add(spoke);
    }
    khueVan.add(wf);
  }

  // Upper crown roof tier
  const kvRoof2 = new THREE.Mesh(new THREE.ConeGeometry(1.52, 0.64, 4), tileRoof);
  kvRoof2.rotation.y = Math.PI / 4;
  kvRoof2.position.y = 3.3;
  kvRoof2.castShadow = true;
  khueVan.add(kvRoof2);
  root.add(khueVan);

  // 2. Giếng Thiên Quang (Square stone-rimmed pond at center)
  const pondRim = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.24, 3.55), stone);
  pondRim.position.set(0, 0.2, -0.7);
  const pondWater = new THREE.Mesh(new THREE.BoxGeometry(3.12, 0.14, 3.12), water);
  pondWater.position.set(0, 0.27, -0.7);
  root.add(pondRim, pondWater);

  // 3. Twin Nhà bia Tiến sĩ (East & West flanks) with stone tortoise stelae
  [-3.45, 3.45].forEach((bx) => {
    const hall = new THREE.Group();
    hall.position.set(bx, 0.1, -0.7);
    const floorB = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.14, 3.45), stone);
    floorB.position.y = 0.07;
    hall.add(floorB);
    // Open columns
    [-0.7, 0.7].forEach((cx) => {
      [-1.35, 0, 1.35].forEach((cz) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 1.15, 8), lacquerRed);
        col.position.set(cx, 0.72, cz);
        col.castShadow = true;
        hall.add(col);
      });
    });
    // Roof
    const hRoof = new THREE.Mesh(new THREE.ConeGeometry(2.15, 0.62, 4), tileRoof);
    hRoof.rotation.y = Math.PI / 4;
    hRoof.scale.set(0.68, 1, 1.32);
    hRoof.position.y = 1.58;
    hRoof.castShadow = true;
    hall.add(hRoof);

    // 4 Stone doctoral stelae on carved stone tortoises
    [-1.0, -0.34, 0.34, 1.0].forEach((sz) => {
      const tortoise = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), stelaStone);
      tortoise.scale.set(1.2, 0.55, 1.45);
      tortoise.position.set(0, 0.22, sz);
      const stela = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.56, 0.09), stelaStone);
      stela.position.set(0, 0.56, sz);
      stela.castShadow = true;
      hall.add(tortoise, stela);
    });
    root.add(hall);
  });

  terrain.scatterVegetation({
    count: 42,
    minY: -0.1,
    maxY: 0.4,
    style: 'tropical',
    avoid: (x, z) => Math.abs(x) < 5.4 && Math.abs(z) < 5.4,
    seed: 912,
  });

  const vmRing = new THREE.Mesh(
    new THREE.RingGeometry(1.45, 1.68, 36),
    new THREE.MeshBasicMaterial({ color: '#E5C57B', side: THREE.DoubleSide, transparent: true, opacity: 0.8 }),
  );
  vmRing.rotation.x = -Math.PI / 2;
  vmRing.position.set(0, 0.18, 2.75);
  root.add(vmRing);

  return {
    root,
    environmentPreset: 'daylight_heritage',
    heightAt: terrain.heightAt,
    contourLines: terrain.contourLines,
    update: (elapsed, stageIndex) => {
      vmRing.position.set(stageIndex === 0 ? 0 : -3.45, 0.18, stageIndex === 0 ? 2.75 : -0.7);
      vmRing.scale.setScalar(1.0 + Math.sin(elapsed * 3.0) * 0.08);
    },
  };
}

/** Quần thể di tích Cố đô Huế — Ngọ Môn 5 portals + Lầu Ngũ Phụng 9 glazed roofs + Cầu Trung Đạo */
export function buildHueImperialScene(mats: MaterialLibrary, segs: number): BuiltHistoricalScene {
  const root = new THREE.Group();
  const terrain = createNaturalTerrain('heritage_courtyard', segs);
  root.add(terrain.group);

  const wallStone = mats.getStoneMasonry('great_wall', [4, 1]);
  const yellowRoof = mats.getGlazedRoof('yellow', [4, 2]);
  const greenRoof = mats.getGlazedRoof('green', [3, 2]);
  const lacquerRed = mats.getTimber('lacquer_red');
  const stoneBridge = mats.getMarbleDoric();
  const water = mats.getWater('lotus');

  // Golden Water Moat / Hồ Thái Dịch in front
  const moat = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.1, 2.35), water);
  moat.position.set(0, 0.02, 2.95);
  root.add(moat);

  // Cầu Trung Đạo stone bridge with carved rails
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.22, 2.85), stoneBridge);
  bridge.position.set(0, 0.16, 2.95);
  bridge.castShadow = true;
  root.add(bridge);
  [-0.68, 0.68].forEach((rx) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.26, 2.85), stoneBridge);
    rail.position.set(rx, 0.36, 2.95);
    root.add(rail);
  });

  // U-Shaped Ngọ Môn stone/brick fortress plinth (Đài thành chữ U)
  const ngoMon = new THREE.Group();
  ngoMon.position.set(0, 0.04, -0.55);

  const mainBase = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.55, 1.65), wallStone);
  mainBase.position.set(0, 0.775, -0.55);
  mainBase.castShadow = true;
  mainBase.receiveShadow = true;
  ngoMon.add(mainBase);

  // Two protruding U-wings embracing the forecourt
  [-2.85, 2.85].forEach((wx) => {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.48, 2.35), wallStone);
    wing.position.set(wx, 0.74, 0.9);
    wing.castShadow = true;
    wing.receiveShadow = true;
    ngoMon.add(wing);
  });

  // 3 central gates + 2 flanking wing gates
  const darkGate = mats.getSimplePBR('hue_dark', '#1d1e22', 0.95);
  [-1.55, 0, 1.55].forEach((gx, idx) => {
    const g = new THREE.Mesh(new THREE.BoxGeometry(idx === 1 ? 0.85 : 0.62, idx === 1 ? 1.15 : 0.95, 1.72), darkGate);
    g.position.set(gx, 0.55, -0.55);
    ngoMon.add(g);
  });

  // Lầu Ngũ Phụng (9-roof imperial pavilion: central yellow glazed + flanking emerald-green glazed)
  const centerPav = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.88, 1.15), lacquerRed);
  centerPav.position.set(0, 1.98, -0.55);
  centerPav.castShadow = true;
  const centerRoof1 = new THREE.Mesh(new THREE.ConeGeometry(2.7, 0.62, 4), yellowRoof);
  centerRoof1.rotation.y = Math.PI / 4;
  centerRoof1.scale.set(1.25, 1, 0.65);
  centerRoof1.position.set(0, 2.66, -0.55);
  centerRoof1.castShadow = true;
  const centerRoof2 = new THREE.Mesh(new THREE.ConeGeometry(1.85, 0.56, 4), yellowRoof);
  centerRoof2.rotation.y = Math.PI / 4;
  centerRoof2.scale.set(1.25, 1, 0.62);
  centerRoof2.position.set(0, 3.16, -0.55);
  centerRoof2.castShadow = true;
  ngoMon.add(centerPav, centerRoof1, centerRoof2);

  // Flanking green-glazed wing pavilions along U-arms
  [-2.85, 2.85].forEach((wx) => {
    const wingPav = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.72, 2.1), lacquerRed);
    wingPav.position.set(wx, 1.84, 0.85);
    wingPav.castShadow = true;
    const wingRoof = new THREE.Mesh(new THREE.ConeGeometry(1.52, 0.58, 4), greenRoof);
    wingRoof.rotation.y = Math.PI / 4;
    wingRoof.scale.set(0.68, 1, 1.32);
    wingRoof.position.set(wx, 2.45, 0.85);
    wingRoof.castShadow = true;
    ngoMon.add(wingPav, wingRoof);
  });

  root.add(ngoMon);

  terrain.scatterVegetation({
    count: 46,
    minY: -0.1,
    maxY: 0.4,
    style: 'tropical',
    avoid: (x, z) => Math.abs(x) < 5.2 && Math.abs(z) < 4.5,
    seed: 955,
  });

  const hueRing = new THREE.Mesh(
    new THREE.RingGeometry(1.6, 1.85, 36),
    new THREE.MeshBasicMaterial({ color: '#E5C57B', side: THREE.DoubleSide, transparent: true, opacity: 0.82 }),
  );
  hueRing.rotation.x = -Math.PI / 2;
  hueRing.position.set(0, 0.22, 2.95);
  root.add(hueRing);

  return {
    root,
    environmentPreset: 'daylight_heritage',
    heightAt: terrain.heightAt,
    contourLines: terrain.contourLines,
    update: (elapsed, stageIndex) => {
      hueRing.position.set(0, stageIndex === 0 ? 0.24 : 1.72, stageIndex === 0 ? 2.0 : -1.1);
      hueRing.scale.setScalar(1.05 + Math.sin(elapsed * 3.0) * 0.08);
    },
  };
}
