import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { feature } from 'topojson-client';
import { geoEquirectangular, geoPath } from 'd3-geo';
import worldAtlas from 'world-atlas/countries-110m.json';
import { APP_FONT_FAMILY, normalizeVietnameseText, waitForAppFonts } from '../../utils/vietnameseText';

export interface GlobePin {
  id: string;
  title: string;
  yearDisplay: string;
  coordinates: [number, number]; // [lng, lat]
  scope: 'vietnam' | 'world';
}

interface Globe3DCanvasProps {
  pins: GlobePin[];
  selectedPinId: string | null;
  onSelectPin: (id: string) => void;
}

function latLngToVec3(lng: number, lat: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  );
}

function createAccurateWorldTexture(): THREE.CanvasTexture {
  const width = 2048;
  const height = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  const drawTexture = () => {
    // Ocean base
    ctx.fillStyle = '#25587c';
    ctx.fillRect(0, 0, width, height);

    // Subtle graticule lines
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= width; x += width / 12) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y <= height; y += height / 6) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Draw verified TopoJSON world-atlas countries
    const topo = worldAtlas as unknown as {
      type: 'Topology';
      objects: { countries: { type: 'GeometryCollection'; geometries: unknown[] } };
    };
    const geo = feature(topo as never, topo.objects.countries as never);
    const projection = geoEquirectangular().fitSize([width, height], geo as never);
    const path = geoPath(projection, ctx);

    ctx.beginPath();
    path(geo as never);
    ctx.fillStyle = '#d8ccb4';
    ctx.fill();
    ctx.strokeStyle = '#8b7e65';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Highlight Hoang Sa & Truong Sa archipelagos clearly on East Sea
    const drawArchipelago = (lng: number, lat: number, label: string) => {
      const pt = projection([lng, lat]);
      if (!pt) return;
      ctx.fillStyle = '#d93829';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(pt[0], pt[1], 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const text = normalizeVietnameseText(label);
      ctx.font = `700 20px ${APP_FONT_FAMILY}`;
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(15, 29, 51, 0.88)';
      ctx.strokeText(text, pt[0] + 10, pt[1] + 6);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(text, pt[0] + 10, pt[1] + 6);
    };
    drawArchipelago(112.0, 16.5, 'Hoàng Sa (VN)');
    drawArchipelago(114.2, 9.8, 'Trường Sa (VN)');
  };

  drawTexture();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;

  void waitForAppFonts().then(() => {
    drawTexture();
    tex.needsUpdate = true;
  });

  return tex;
}

export function Globe3DCanvas({ pins, selectedPinId, onSelectPin }: Globe3DCanvasProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const onSelectRef = useRef(onSelectPin);
  onSelectRef.current = onSelectPin;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(host.clientWidth || 640, host.clientHeight || 480);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0f1d33');

    const camera = new THREE.PerspectiveCamera(
      42,
      (host.clientWidth || 640) / Math.max(1, host.clientHeight || 480),
      0.1,
      60,
    );
    // Focus initial camera toward Vietnam & Southeast Asia (~106E, 16N)
    const vietnamDir = latLngToVec3(106.5, 16.5, 6.2);
    camera.position.copy(vietnamDir);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minDistance = 3.2;
    controls.maxDistance = 11;

    scene.add(new THREE.AmbientLight('#ffffff', 0.85));
    const dir = new THREE.DirectionalLight('#fff6e5', 1.15);
    dir.position.set(8, 6, 8);
    scene.add(dir);

    const earthTex = createAccurateWorldTexture();
    const globe = new THREE.Mesh(
      new THREE.SphereGeometry(2.2, 48, 36),
      new THREE.MeshStandardMaterial({ map: earthTex, roughness: 0.72, metalness: 0.05 }),
    );
    scene.add(globe);

    // Subtle atmosphere halo
    const halo = new THREE.Mesh(
      new THREE.SphereGeometry(2.26, 36, 24),
      new THREE.MeshBasicMaterial({ color: '#4d94c4', transparent: true, opacity: 0.14, side: THREE.BackSide }),
    );
    scene.add(halo);

    // Interactive 3D pins
    const pinMeshes: THREE.Mesh[] = [];
    const pinGeo = new THREE.SphereGeometry(0.065, 12, 12);
    pins.forEach((p) => {
      const isSel = p.id === selectedPinId;
      const mat = new THREE.MeshStandardMaterial({
        color: isSel ? '#f5c542' : p.scope === 'vietnam' ? '#d9483b' : '#c49a4c',
        emissive: isSel ? '#c49a4c' : '#2a160c',
        emissiveIntensity: isSel ? 0.65 : 0.25,
      });
      const mesh = new THREE.Mesh(pinGeo, mat);
      mesh.position.copy(latLngToVec3(p.coordinates[0], p.coordinates[1], 2.24));
      mesh.userData = { pinId: p.id };
      scene.add(mesh);
      pinMeshes.push(mesh);
    });

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const handlePointerDown = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(pinMeshes, false);
      if (hits.length > 0) {
        onSelectRef.current(hits[0].object.userData.pinId as string);
      }
    };
    renderer.domElement.addEventListener('pointerdown', handlePointerDown);

    const ro = new ResizeObserver(() => {
      const w = host.clientWidth || 640;
      const h = Math.max(320, host.clientHeight || 480);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(host);

    let rafId = 0;
    let disposed = false;
    const renderLoop = () => {
      if (disposed) return;
      controls.update();
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(renderLoop);
    };
    rafId = requestAnimationFrame(renderLoop);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      earthTex.dispose();
      globe.geometry.dispose();
      (globe.material as THREE.Material).dispose();
      pinGeo.dispose();
      pinMeshes.forEach((m) => (m.material as THREE.Material).dispose());
      renderer.dispose();
    };
  }, [pins, selectedPinId]);

  return (
    <div
      ref={hostRef}
      className="w-full h-[460px] lg:h-[540px] rounded-xl overflow-hidden border border-stone-200 cursor-grab active:cursor-grabbing"
    />
  );
}
