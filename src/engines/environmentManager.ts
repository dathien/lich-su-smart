import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export type EnvironmentPreset =
  | 'museum'
  | 'modern_museum'
  | 'desert'
  | 'mountain'
  | 'daylight_heritage'
  | 'industrial'
  | 'sandtable';

export type GraphicsQuality = 'low' | 'medium' | 'high';

interface EnvConfig {
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  fogColor: string;
  fogDensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  sunColor: string;
  sunIntensity: number;
  sunPos: [number, number, number];
  rimColor: string;
  rimIntensity: number;
  rimPos: [number, number, number];
  envIntensity: number;
  exposure: number;
}

const ENV_PRESETS: Record<EnvironmentPreset, EnvConfig> = {
  museum: {
    skyTop: '#262d38',
    skyMid: '#373e4a',
    skyHorizon: '#484a50',
    fogColor: '#3a3f48',
    fogDensity: 0.018,
    hemiSky: '#f5efe6',
    hemiGround: '#5d5041',
    hemiIntensity: 0.72,
    sunColor: '#fff0d4',
    sunIntensity: 1.75,
    sunPos: [6, 11, 7],
    rimColor: '#b7d0ec',
    rimIntensity: 0.65,
    rimPos: [-7, 6, -7],
    envIntensity: 0.92,
    exposure: 1.08,
  },
  modern_museum: {
    skyTop: '#d7dfe8',
    skyMid: '#e6e3dc',
    skyHorizon: '#f1ede4',
    fogColor: '#ebe6dc',
    fogDensity: 0.011,
    hemiSky: '#ffffff',
    hemiGround: '#b8aa96',
    hemiIntensity: 1.05,
    sunColor: '#fff7e8',
    sunIntensity: 1.55,
    sunPos: [8, 14, 10],
    rimColor: '#d0e4f7',
    rimIntensity: 0.65,
    rimPos: [-9, 9, 6],
    envIntensity: 0.95,
    exposure: 1.06,
  },
  desert: {
    skyTop: '#5f8ebc',
    skyMid: '#a7c4dc',
    skyHorizon: '#ecd9b7',
    fogColor: '#e6d3b3',
    fogDensity: 0.016,
    hemiSky: '#f4e6cf',
    hemiGround: '#b58d56',
    hemiIntensity: 0.78,
    sunColor: '#ffebc2',
    sunIntensity: 1.95,
    sunPos: [14, 15, 9],
    rimColor: '#c9d9eb',
    rimIntensity: 0.42,
    rimPos: [-10, 7, -9],
    envIntensity: 0.68,
    exposure: 1.04,
  },
  mountain: {
    skyTop: '#5a87b8',
    skyMid: '#9ebdd8',
    skyHorizon: '#dde5ea',
    fogColor: '#d7e0e6',
    fogDensity: 0.018,
    hemiSky: '#e8f1fa',
    hemiGround: '#6f785c',
    hemiIntensity: 0.85,
    sunColor: '#fff1d6',
    sunIntensity: 1.65,
    sunPos: [12, 16, 10],
    rimColor: '#b8d1eb',
    rimIntensity: 0.5,
    rimPos: [-11, 8, -8],
    envIntensity: 0.68,
    exposure: 1.04,
  },
  daylight_heritage: {
    skyTop: '#638db8',
    skyMid: '#a6c4dd',
    skyHorizon: '#e9e2d3',
    fogColor: '#e3ddd0',
    fogDensity: 0.015,
    hemiSky: '#f1f5fa',
    hemiGround: '#8b7b5f',
    hemiIntensity: 0.82,
    sunColor: '#ffefd0',
    sunIntensity: 1.72,
    sunPos: [11, 15, 9],
    rimColor: '#c0d7f0',
    rimIntensity: 0.48,
    rimPos: [-10, 7, -9],
    envIntensity: 0.72,
    exposure: 1.05,
  },
  industrial: {
    skyTop: '#3c4552',
    skyMid: '#56606d',
    skyHorizon: '#787b7d',
    fogColor: '#696e73',
    fogDensity: 0.02,
    hemiSky: '#e2e6ec',
    hemiGround: '#635344',
    hemiIntensity: 0.75,
    sunColor: '#ffe4be',
    sunIntensity: 1.68,
    sunPos: [9, 12, 8],
    rimColor: '#a7c4e0',
    rimIntensity: 0.62,
    rimPos: [-9, 7, -8],
    envIntensity: 0.85,
    exposure: 1.06,
  },
  sandtable: {
    skyTop: '#668fb8',
    skyMid: '#a9c3da',
    skyHorizon: '#e4e7e4',
    fogColor: '#dde2df',
    fogDensity: 0.014,
    hemiSky: '#f0f5fa',
    hemiGround: '#7a7a5c',
    hemiIntensity: 0.86,
    sunColor: '#fff3dc',
    sunIntensity: 1.58,
    sunPos: [12, 17, 10],
    rimColor: '#c3d9ee',
    rimIntensity: 0.46,
    rimPos: [-10, 9, -9],
    envIntensity: 0.65,
    exposure: 1.03,
  },
};

export interface EnvironmentHandle {
  dispose: () => void;
}

export function setupSceneEnvironment(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  preset: EnvironmentPreset,
  quality: GraphicsQuality,
): EnvironmentHandle {
  const cfg = ENV_PRESETS[preset];

  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = cfg.exposure;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = quality !== 'low';
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  scene.background = new THREE.Color(cfg.fogColor);
  scene.fog = new THREE.FogExp2(cfg.fogColor, cfg.fogDensity);

  // Smooth procedural gradient Sky Dome (never flat void)
  const skyGeo = new THREE.SphereGeometry(56, 28, 18);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(cfg.skyTop) },
      midColor: { value: new THREE.Color(cfg.skyMid) },
      horizonColor: { value: new THREE.Color(cfg.skyHorizon) },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      varying vec3 vWorldPos;
      void main() {
        float h = clamp(normalize(vWorldPos).y, 0.0, 1.0);
        vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.28, h));
        col = mix(col, topColor, smoothstep(0.24, 0.85, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyDome);

  // PMREM studio IBL
  const pmrem = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envRT = pmrem.fromScene(roomEnv, 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = cfg.envIntensity;

  // 3-point calibrated lighting
  const hemi = new THREE.HemisphereLight(cfg.hemiSky, cfg.hemiGround, cfg.hemiIntensity);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(cfg.sunColor, cfg.sunIntensity);
  sun.position.set(...cfg.sunPos);
  sun.castShadow = quality !== 'low';
  const shadowSize = quality === 'high' ? 2048 : 1024;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 42;
  const bound = 11;
  sun.shadow.camera.left = -bound;
  sun.shadow.camera.right = bound;
  sun.shadow.camera.top = bound;
  sun.shadow.camera.bottom = -bound;
  scene.add(sun);

  const rim = new THREE.DirectionalLight(cfg.rimColor, cfg.rimIntensity);
  rim.position.set(...cfg.rimPos);
  scene.add(rim);

  return {
    dispose: () => {
      skyGeo.dispose();
      skyMat.dispose();
      envRT.dispose();
      roomEnv.dispose();
      pmrem.dispose();
    },
  };
}
