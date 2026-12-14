import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  Download,
  Eye,
  EyeOff,
  FileArchive,
  HelpCircle,
  History,
  Info,
  Map as MapIcon,
  Maximize2,
  Minimize2,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Play,
  RotateCcw,
  Route,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { HistoricalLayer, Lesson3DHotspot, Scene3DConfig } from '../../types/history';
import { buildHistorical3DScene, type BuiltHistoricalScene } from '../../engines/history3DBuilders';
import { MaterialLibrary } from '../../engines/materialLibrary';
import { setupSceneEnvironment, type GraphicsQuality } from '../../engines/environmentManager';
import { CameraManager, type CameraPresetId } from '../../engines/cameraManager';
import { LabelManager, type AnchoredProjectedLabel } from '../../engines/LabelManager';
import { HistoricalLayerManager, type LayerVisibilityMap } from '../../engines/historicalLayerManager';
import { SceneProgressStore, StageManager } from '../../engines/universalHistoryEngine';
import {
  convertScene3DToExportStory,
  exportInteractiveHtmlFile,
  exportScormZipPackage,
} from '../../engines/scormAndHtmlExportEngine';
import { AudioManager } from '../../services/audioManager';
import { SimulationModeSwitcher } from '../common/SimulationModeSwitcher';
import { StageTitleBlock } from '../common/AppLayoutPrimitives';
import { SimulationLabelsOverlay } from './SimulationLabelsOverlay';
import { Scene2DVisualViewer } from './Scene2DVisualViewer';
import { preventVietnameseOrphan, splitStageHeading } from '../../utils/vietnameseText';

interface History3DViewportProps {
  sceneConfig: Scene3DConfig;
  compact?: boolean;
  onTaskComplete?: (taskId: string) => void;
}

function detectSoftwareWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
    return /SwiftShader|llvmpipe|Software|Mesa/i.test(renderer);
  } catch {
    return true;
  }
}

const CAMERA_PRESETS: Array<{ id: CameraPresetId; label: string }> = [
  { id: 'overview', label: 'Toàn cảnh' },
  { id: 'front', label: 'Chính diện' },
  { id: 'angled', label: 'Góc nghiêng' },
  { id: 'top', label: 'Từ trên cao' },
  { id: 'closeup', label: 'Cận cảnh' },
];

export function History3DViewport({ sceneConfig, compact = false, onTaskComplete }: History3DViewportProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const labelManagerRef = useRef(new LabelManager());
  const cameraManagerRef = useRef(new CameraManager());
  const builtSceneRef = useRef<BuiltHistoricalScene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);

  const initialProgress = useMemo(() => SceneProgressStore.load(sceneConfig), [sceneConfig]);

  const [is2DMode, setIs2DMode] = useState(initialProgress.viewMode === '2d');
  const [zoom2D, setZoom2D] = useState(1);
  const [hasAnimation, setHasAnimation] = useState(true);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [isLoadingScene, setIsLoadingScene] = useState(true);

  const [isPlaying, setIsPlaying] = useState(true);
  const [guidedTour, setGuidedTour] = useState(false);
  const [stageIndex, setStageIndex] = useState(initialProgress.stageIndex);
  const [showLabels, setShowLabels] = useState(true);
  const [showContours, setShowContours] = useState(sceneConfig.category === 'su_kien_sa_ban');
  const [showRoutes, setShowRoutes] = useState(true);
  const [periodMode, setPeriodMode] = useState<'modern' | 'ancient'>('modern');
  const [supportsPeriodToggle, setSupportsPeriodToggle] = useState(false);
  const [periodLabels, setPeriodLabels] = useState<{ modern: string; ancient: string }>({
    modern: 'Hiện trạng ngày nay',
    ancient: 'Phục dựng cổ đại',
  });
  const [hasContours, setHasContours] = useState(false);

  // Standardized color-coded historical layers (synced between 3D & 2D)
  const [layerVisibility, setLayerVisibility] = useState<LayerVisibilityMap>(
    initialProgress.layerVisibility,
  );
  const [highlightedLayerId, setHighlightedLayerId] = useState<string | null>(null);
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null);
  const [showLayerPopover, setShowLayerPopover] = useState(false);

  const [speed, setSpeed] = useState(1);
  const [quality, setQuality] = useState<GraphicsQuality>('medium');
  const [showAdvancedControls, setShowAdvancedControls] = useState(false);
  const [showCameraMenu, setShowCameraMenu] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [panelWidth, setPanelWidth] = useState(380);
  const [isDesktopViewport, setIsDesktopViewport] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
  );
  const [sourceOpen, setSourceOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const [selectedHotspotId, setSelectedHotspotId] = useState<string | null>(
    sceneConfig.hotspots[0]?.id ?? null,
  );
  const [completedHotspots, setCompletedHotspots] = useState<string[]>(
    initialProgress.completedHotspots,
  );
  const [completedTasks, setCompletedTasks] = useState<string[]>(initialProgress.completedTasks);
  const [quizAnswer, setQuizAnswer] = useState<number | null>(null);
  const [layerQuizAnswer, setLayerQuizAnswer] = useState<number | null>(null);
  const [projectedLabels, setProjectedLabels] = useState<AnchoredProjectedLabel[]>([]);
  const [inspectorTab, setInspectorTab] = useState<'detail' | 'tasks' | 'quiz'>('detail');

  // Refs synced cleanly into the WebGL animation loop without restarting renderer
  const stateRef = useRef({
    isPlaying,
    stageIndex,
    showLabels,
    speed,
    selectedHotspotId,
    completedHotspots,
  });

  useEffect(() => {
    stateRef.current.isPlaying = isPlaying;
    stateRef.current.stageIndex = stageIndex;
    stateRef.current.showLabels = showLabels;
    stateRef.current.speed = speed;
    stateRef.current.selectedHotspotId = selectedHotspotId;
    stateRef.current.completedHotspots = completedHotspots;
  }, [isPlaying, stageIndex, showLabels, speed, selectedHotspotId, completedHotspots]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const sync = () => setIsDesktopViewport(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const handlePanelResizeStart = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!isDesktopViewport) return;
      e.preventDefault();
      const startX = e.clientX;
      const startWidth = panelWidth;
      const onMove = (ev: PointerEvent) => {
        const delta = startX - ev.clientX;
        const nextWidth = Math.max(320, Math.min(480, startWidth + delta));
        setPanelWidth(nextWidth);
      };
      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    },
    [isDesktopViewport, panelWidth],
  );

  // Hydrate cleanly when switching to a different scene
  useEffect(() => {
    const saved = SceneProgressStore.load(sceneConfig);
    const resolved = StageManager.resolveStageFocus(sceneConfig, saved.stageIndex);
    setStageIndex(saved.stageIndex);
    setIs2DMode(saved.viewMode === '2d');
    setZoom2D(1);
    setGuidedTour(false);
    setPeriodMode(saved.stageIndex >= 1 ? 'ancient' : 'modern');
    setShowContours(sceneConfig.category === 'su_kien_sa_ban');
    setShowRoutes(true);
    setLayerVisibility(saved.layerVisibility);
    setHighlightedLayerId(null);
    setSelectedLayerId(null);
    setSelectedHotspotId(resolved.primaryHotspot?.id ?? sceneConfig.hotspots[0]?.id ?? null);
    setCompletedHotspots(saved.completedHotspots);
    setCompletedTasks(saved.completedTasks);
    setQuizAnswer(null);
    setLayerQuizAnswer(null);
    setInspectorTab('detail');
    setSourceOpen(false);
    setShowCameraMenu(false);
    setShowLayerPopover(false);
    labelManagerRef.current.reset();
    AudioManager.stop();
  }, [sceneConfig]);

  // Persist scene exploration progress seamlessly
  useEffect(() => {
    SceneProgressStore.save({
      sceneId: sceneConfig.id,
      stageIndex,
      completedHotspots,
      completedTasks,
      layerVisibility,
      viewMode: is2DMode ? '2d' : '3d',
      updatedAt: Date.now(),
    });
  }, [sceneConfig.id, stageIndex, completedHotspots, completedTasks, layerVisibility, is2DMode]);

  // Sync interactive period & geographic/historical layers cleanly into active built 3D scene
  useEffect(() => {
    builtSceneRef.current?.setPeriodMode?.(periodMode);
  }, [periodMode]);

  useEffect(() => {
    builtSceneRef.current?.setLayerVisible?.('contours', showContours);
  }, [showContours]);

  useEffect(() => {
    builtSceneRef.current?.setLayerVisible?.('routes', showRoutes);
  }, [showRoutes]);

  useEffect(() => {
    const built = builtSceneRef.current;
    if (!built?.setHistoricalLayerVisible) return;
    Object.entries(layerVisibility).forEach(([id, vis]) => {
      built.setHistoricalLayerVisible?.(id, vis);
    });
  }, [layerVisibility]);

  useEffect(() => {
    builtSceneRef.current?.setHighlightedLayer?.(highlightedLayerId);
  }, [highlightedLayerId]);

  useEffect(() => {
    return AudioManager.subscribe(() => {
      setIsSpeaking(AudioManager.getState().isSpeaking);
    });
  }, []);

  /**
   * SINGLE SOURCE OF TRUTH STAGE SWITCHER:
   * 1-click immediate response updating 3D camera, 3D animations, 2D layers,
   * active hotspot, period mode, and stopping stale narration atomically.
   */
  const handleStageChange = useCallback(
    (nextRawIdx: number, opts?: { keepTour?: boolean; speak?: boolean }) => {
      const resolved = StageManager.resolveStageFocus(sceneConfig, nextRawIdx);
      if (!opts?.keepTour) setGuidedTour(false);
      AudioManager.stop();
      setStageIndex(resolved.stageIndex);
      setHighlightedLayerId(null);
      setSelectedLayerId(null);
      setQuizAnswer(null);
      setLayerQuizAnswer(null);

      // Notify 3D scene builder & fly camera smoothly to the stage's geographic focus
      builtSceneRef.current?.onStageChange?.(resolved.stageIndex);
      if (supportsPeriodToggle) {
        setPeriodMode(resolved.stageIndex >= 1 ? 'ancient' : 'modern');
      }
      cameraManagerRef.current.flyTo(resolved.cameraPos, resolved.cameraTarget);

      if (resolved.primaryHotspot) {
        setSelectedHotspotId(resolved.primaryHotspot.id);
        builtSceneRef.current?.setSelectedHotspot?.(resolved.primaryHotspot.id);
        setCompletedHotspots((prev) =>
          prev.includes(resolved.primaryHotspot!.id) ? prev : [...prev, resolved.primaryHotspot!.id],
        );
        const matchingTask = sceneConfig.tasks.find(
          (t) => t.targetHotspotId === resolved.primaryHotspot!.id,
        );
        if (matchingTask) {
          setCompletedTasks((prev) =>
            prev.includes(matchingTask.id) ? prev : [...prev, matchingTask.id],
          );
          onTaskComplete?.(matchingTask.id);
        }
      }

      if (opts?.speak) {
        AudioManager.speak(resolved.narrationText);
      }
    },
    [sceneConfig, supportsPeriodToggle, onTaskComplete],
  );

  // Guided Tour mode cycling through stages/hotspots smoothly
  useEffect(() => {
    if (!guidedTour || sceneConfig.hotspots.length <= 1) return;
    const id = window.setInterval(() => {
      setSelectedHotspotId((curr) => {
        const idx = sceneConfig.hotspots.findIndex((h) => h.id === curr);
        const next = sceneConfig.hotspots[(idx + 1) % sceneConfig.hotspots.length];
        if (next) {
          if (typeof next.stage === 'number' && next.stage !== stateRef.current.stageIndex) {
            setStageIndex(next.stage);
            builtSceneRef.current?.onStageChange?.(next.stage);
          }
          cameraManagerRef.current.flyTo(next.cameraPos, next.cameraTarget);
          return next.id;
        }
        return curr;
      });
    }, 6500);
    return () => clearInterval(id);
  }, [guidedTour, sceneConfig.hotspots]);

  const selectedHotspot: Lesson3DHotspot | undefined = useMemo(
    () => sceneConfig.hotspots.find((h) => h.id === selectedHotspotId) ?? sceneConfig.hotspots[0],
    [sceneConfig.hotspots, selectedHotspotId],
  );

  const stageLayers = useMemo(
    () => HistoricalLayerManager.getLayersForStage(sceneConfig, stageIndex),
    [sceneConfig, stageIndex],
  );

  const selectedLayer: HistoricalLayer | undefined = useMemo(
    () => stageLayers.all.find((l) => l.id === selectedLayerId),
    [stageLayers.all, selectedLayerId],
  );

  const selectHotspot = useCallback(
    (hs: Lesson3DHotspot) => {
      setGuidedTour(false);
      AudioManager.stop();
      setSelectedHotspotId(hs.id);
      builtSceneRef.current?.setSelectedHotspot?.(hs.id);
      setSelectedLayerId(null);
      setHighlightedLayerId(null);
      setQuizAnswer(null);
      if (typeof hs.stage === 'number' && hs.stage < sceneConfig.stages.length && hs.stage !== stageIndex) {
        setStageIndex(hs.stage);
        builtSceneRef.current?.onStageChange?.(hs.stage);
      }
      cameraManagerRef.current.flyTo(hs.cameraPos, hs.cameraTarget);
      setCompletedHotspots((prev) => (prev.includes(hs.id) ? prev : [...prev, hs.id]));
      const matchingTask = sceneConfig.tasks.find((t) => t.targetHotspotId === hs.id);
      if (matchingTask) {
        setCompletedTasks((prev) =>
          prev.includes(matchingTask.id) ? prev : [...prev, matchingTask.id],
        );
        onTaskComplete?.(matchingTask.id);
      }
    },
    [sceneConfig.stages.length, sceneConfig.tasks, stageIndex, onTaskComplete],
  );

  const handleSelectLayer = useCallback((layer: HistoricalLayer) => {
    setGuidedTour(false);
    AudioManager.stop();
    setLayerVisibility((prev) => ({ ...prev, [layer.id]: true }));
    setSelectedLayerId(layer.id);
    setHighlightedLayerId((prev) => (prev === layer.id ? null : layer.id));
    setLayerQuizAnswer(null);
    if (layer.focusCamera) {
      cameraManagerRef.current.flyTo(layer.focusCamera.pos, layer.focusCamera.target);
    }
  }, []);

  const handleToggleLayer = useCallback((layerId: string) => {
    setLayerVisibility((prev) => HistoricalLayerManager.toggle(prev, layerId));
    setHighlightedLayerId((prev) => (prev === layerId ? null : prev));
  }, []);

  const handleModeSwitch = useCallback((nextMode: '2d' | '3d') => {
    // Preserve active lesson, stage, selected hotspot, progress, tasks, narration, and label visibility
    setShowCameraMenu(false);
    setShowAdvancedControls(false);
    setIs2DMode(nextMode === '2d');
  }, []);

  const handleZoomIn = useCallback(() => {
    if (is2DMode) {
      setZoom2D((z) => Math.min(2.25, Number((z + 0.25).toFixed(2))));
    } else if (cameraRef.current && controlsRef.current) {
      setGuidedTour(false);
      cameraManagerRef.current.zoomBy(cameraRef.current, controlsRef.current, 0.78);
    }
  }, [is2DMode]);

  const handleZoomOut = useCallback(() => {
    if (is2DMode) {
      setZoom2D((z) => Math.max(1, Number((z - 0.25).toFixed(2))));
    } else if (cameraRef.current && controlsRef.current) {
      setGuidedTour(false);
      cameraManagerRef.current.zoomBy(cameraRef.current, controlsRef.current, 1.28);
    }
  }, [is2DMode]);

  const handleResetAll = useCallback(() => {
    AudioManager.stop();
    setGuidedTour(false);
    setStageIndex(0);
    setZoom2D(1);
    setIsPlaying(true);
    setSpeed(1);
    setPeriodMode('modern');
    setShowRoutes(true);
    setHighlightedLayerId(null);
    setSelectedLayerId(null);
    setLayerVisibility(HistoricalLayerManager.getDefaultVisibility(sceneConfig.layers));
    builtSceneRef.current?.onStageChange?.(0);
    cameraManagerRef.current.flyTo(sceneConfig.defaultCamera.pos, sceneConfig.defaultCamera.target);
    const firstHs = StageManager.resolveStageFocus(sceneConfig, 0).primaryHotspot ?? sceneConfig.hotspots[0];
    setSelectedHotspotId(firstHs?.id ?? null);
    if (firstHs) builtSceneRef.current?.setSelectedHotspot?.(firstHs.id);
  }, [sceneConfig]);

  const applyCameraPreset = (preset: CameraPresetId) => {
    setGuidedTour(false);
    setShowCameraMenu(false);
    cameraManagerRef.current.flyToPreset(preset);
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen?.().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen?.().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  // Presentation keyboard shortcuts (ArrowLeft / ArrowRight stages, Space play/pause in fullscreen)
  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  useEffect(() => {
    if (!isFullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' && stageIndex < sceneConfig.stages.length - 1) {
        e.preventDefault();
        handleStageChange(stageIndex + 1);
      } else if (e.key === 'ArrowLeft' && stageIndex > 0) {
        e.preventDefault();
        handleStageChange(stageIndex - 1);
      } else if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isFullscreen, stageIndex, sceneConfig.stages.length, handleStageChange]);

  const handleToggleNarration = () => {
    if (isSpeaking) {
      AudioManager.stop();
    } else {
      const text =
        selectedLayer?.narrationText ||
        selectedHotspot?.narrationText ||
        StageManager.resolveStageFocus(sceneConfig, stageIndex).narrationText;
      AudioManager.speak(text);
    }
  };

  // ==================== UPGRADED THREE.JS WEBGL ENGINE LIFECYCLE ====================
  useEffect(() => {
    if (is2DMode) {
      setIsLoadingScene(false);
      return;
    }
    const host = canvasHostRef.current;
    if (!host) return;

    setIsLoadingScene(true);
    const isSwGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSwGl && quality !== 'low',
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglError('Trình duyệt hiện không hỗ trợ WebGL 3D. Đã tự động chuyển sang chế độ Khám phá 2D trực quan.');
      setIs2DMode(true);
      setIsLoadingScene(false);
      return;
    }

    const dprMax = isSwGl ? 1 : quality === 'high' ? 2 : quality === 'medium' ? 1.5 : 1;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprMax));
    renderer.setSize(host.clientWidth || 720, host.clientHeight || 480);
    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('Ngữ cảnh đồ họa 3D tạm gián đoạn. Đã chuyển sang chế độ 2D trực quan.');
      setIs2DMode(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);

    const scene = new THREE.Scene();
    const materials = new MaterialLibrary(renderer);
    const built = buildHistorical3DScene(sceneConfig.kind, materials, quality);
    builtSceneRef.current = built;
    scene.add(built.root);

    // Sync scene capabilities & current stage/layers immediately
    setSupportsPeriodToggle(Boolean(built.supportsPeriodToggle));
    if (built.periodLabels) setPeriodLabels(built.periodLabels);
    setHasContours(Boolean(built.contourLines));
    setHasAnimation(Boolean(built.update));
    built.setPeriodMode?.(periodMode);
    built.setLayerVisible?.('contours', showContours);
    built.setLayerVisible?.('routes', showRoutes);
    Object.entries(layerVisibility).forEach(([id, vis]) => {
      built.setHistoricalLayerVisible?.(id, vis);
    });
    built.setHighlightedLayer?.(highlightedLayerId);
    built.onStageChange?.(stateRef.current.stageIndex);
    if (stateRef.current.selectedHotspotId) {
      built.setSelectedHotspot?.(stateRef.current.selectedHotspotId);
    }

    const envHandle = setupSceneEnvironment(scene, renderer, built.environmentPreset, quality);

    const resolvedStart = StageManager.resolveStageFocus(sceneConfig, stateRef.current.stageIndex);
    const activeStartHotspot = sceneConfig.hotspots.find((h) => h.id === stateRef.current.selectedHotspotId);
    const startCamPos = activeStartHotspot?.cameraPos ?? resolvedStart.cameraPos;
    const startCamTarget = activeStartHotspot?.cameraTarget ?? resolvedStart.cameraTarget;

    const camera = new THREE.PerspectiveCamera(
      42,
      (host.clientWidth || 720) / Math.max(1, host.clientHeight || 480),
      0.1,
      140,
    );
    camera.position.set(...startCamPos);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...startCamTarget);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.minDistance = 2.1;
    controls.maxDistance = 23;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.update();
    controlsRef.current = controls;

    const camMgr = cameraManagerRef.current;
    camMgr.configureFromObject(built.root, sceneConfig.defaultCamera, built.heightAt);

    const cancelGoal = () => {
      camMgr.cancelTransition();
      setGuidedTour(false);
    };
    controls.addEventListener('start', cancelGoal);

    // Sleek 3D surface reticle rings
    const anchorMeshes: THREE.Mesh[] = [];
    const ringGeo = new THREE.RingGeometry(0.14, 0.2, 24);
    ringGeo.rotateX(-Math.PI / 2);
    sceneConfig.hotspots.forEach((hs) => {
      const mat = new THREE.MeshBasicMaterial({
        color: '#e5c57b',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.72,
      });
      const ring = new THREE.Mesh(ringGeo, mat);
      ring.position.set(hs.position[0], hs.position[1] + 0.02, hs.position[2]);
      ring.userData = { hotspotId: hs.id, stage: hs.stage };
      scene.add(ring);
      anchorMeshes.push(ring);
    });

    const ro = new ResizeObserver(() => {
      if (!host) return;
      const w = host.clientWidth || 720;
      const h = Math.max(260, host.clientHeight || 480);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(host);

    let rafId = 0;
    let timerId: number | null = null;
    let disposed = false;
    let firstFrameDone = false;
    let lastOverlaySync = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;
      const st = stateRef.current;

      camMgr.update(camera, controls, dt);

      // Strictly show 3D reticles belonging only to the active stage/zone
      const activeStageHasScoped = sceneConfig.hotspots.some((hs) => hs.stage === st.stageIndex);
      anchorMeshes.forEach((m, idx) => {
        const hsStage = m.userData.stage as number | undefined;
        const isZoneVisible =
          !activeStageHasScoped || hsStage === undefined || hsStage === st.stageIndex;
        m.visible = isZoneVisible;
        if (!isZoneVisible) return;
        const isSel = m.userData.hotspotId === st.selectedHotspotId;
        const scale = isSel ? 1.38 + Math.sin(elapsed * 3.5) * 0.1 : 0.95 + Math.sin(elapsed * 2 + idx) * 0.06;
        m.scale.setScalar(scale);
        const mat = m.material as THREE.MeshBasicMaterial;
        mat.color.set(isSel ? '#f4d380' : '#d5b263');
        mat.opacity = isSel ? 0.95 : 0.55;
      });

      built.update?.(elapsed, st.stageIndex, st.isPlaying, st.speed);
      renderer.render(scene, camera);

      if (!firstFrameDone) {
        firstFrameDone = true;
        setIsLoadingScene(false);
      }

      const now = performance.now();
      if (now - lastOverlaySync > 66) {
        lastOverlaySync = now;
        const w = host.clientWidth || 720;
        const h = host.clientHeight || 480;

        // Filter unified 3D anchored labels strictly to the active stage/zone
        const visibleHotspots = activeStageHasScoped
          ? sceneConfig.hotspots.filter((hs) => hs.stage === undefined || hs.stage === st.stageIndex)
          : sceneConfig.hotspots;

        const projected = labelManagerRef.current.project(
          visibleHotspots.map((hs, idx) => ({
            id: hs.id,
            index: idx + 1,
            text: hs.shortLabel,
            worldPos: [hs.position[0], hs.position[1] + 0.12, hs.position[2]],
            isSelected: hs.id === st.selectedHotspotId,
            isExplored: st.completedHotspots.includes(hs.id),
            isPrimary: idx === 0 || hs.stage === st.stageIndex,
          })),
          camera,
          w,
          h,
          st.showLabels,
        );
        setProjectedLabels(projected);
      }

      if (isSwGl) {
        timerId = window.setTimeout(() => {
          rafId = requestAnimationFrame(animate);
        }, 45);
      } else {
        rafId = requestAnimationFrame(animate);
      }
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      builtSceneRef.current = null;
      cameraRef.current = null;
      controlsRef.current = null;
      cancelAnimationFrame(rafId);
      if (timerId !== null) clearTimeout(timerId);
      ro.disconnect();
      controls.removeEventListener('start', cancelGoal);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      envHandle.dispose();
      materials.dispose();
      ringGeo.dispose();
      anchorMeshes.forEach((m) => (m.material as THREE.Material).dispose());
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
          obj.geometry?.dispose();
          const mList = Array.isArray(obj.material) ? obj.material : [obj.material];
          mList.forEach((mat) => mat?.dispose?.());
        }
      });
      renderer.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sceneConfig, is2DMode, quality]);

  const currentStage = sceneConfig.stages[stageIndex] ?? sceneConfig.stages[0];
  const progressPct = Math.round(
    (completedHotspots.length / Math.max(1, sceneConfig.hotspots.length)) * 100,
  );
  const isSandtable = sceneConfig.category === 'su_kien_sa_ban';
  const allQuizzes = useMemo(() => {
    const hsQ = sceneConfig.hotspots
      .filter((h) => Boolean(h.quiz))
      .map((h) => ({ id: h.id, label: h.shortLabel, quiz: h.quiz! }));
    const layerQ = (sceneConfig.layers ?? [])
      .filter((l) => Boolean(l.quiz))
      .map((l) => ({ id: l.id, label: l.shortName, quiz: l.quiz! }));
    return [...hsQ, ...layerQ];
  }, [sceneConfig.hotspots, sceneConfig.layers]);

  return (
    <div
      ref={containerRef}
      className="bg-white border border-stone-200 rounded-2xl overflow-hidden shadow-sm flex flex-col lg:flex-row"
    >
      {/* LEFT: Main Interactive 3D / 2D Exploration Viewport */}
      <div
        className={`relative flex-1 min-w-0 bg-[#1e2633] flex flex-col ${
          compact ? 'min-h-[480px]' : 'min-h-[560px] lg:min-h-[680px]'
        }`}
      >
        {/* ZONE 1 — TWO-ZONE TOP HEADER (Vùng tiêu đề độc lập + Vùng công cụ riêng biệt) */}
        <div className="bg-white border-b border-stone-200 px-4 py-3 flex flex-col 2xl:flex-row 2xl:items-start 2xl:justify-between gap-3 z-20">
          {/* Vùng tiêu đề: Tên bài học + Tên giai đoạn + Dòng phụ thời gian & số thứ tự */}
          <StageTitleBlock
            lessonTitle={sceneConfig.title}
            stageTitle={currentStage?.title ?? sceneConfig.title}
            timeLabel={currentStage?.yearLabel}
            stageIndex={stageIndex}
            totalStages={sceneConfig.stages.length}
          />

          {/* Vùng công cụ: Luôn giữ nguyên khối, không bóp tiêu đề, không xuống dòng trong nút */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <SimulationModeSwitcher
              mode={is2DMode ? '2d' : '3d'}
              onChange={handleModeSwitch}
              has2D={true}
              has3D={!webglError}
            />
            <button
              type="button"
              onClick={() => exportInteractiveHtmlFile(convertScene3DToExportStory(sceneConfig))}
              className="app-btn min-h-[44px] px-3 py-2 rounded-xl bg-[#FAF8F4] border border-stone-200 text-[#15294B] hover:border-[#A67C37] text-[15px] font-semibold inline-flex items-center gap-1.5 transition-colors"
              title="Tải học liệu HTML tương tác ngoại tuyến"
            >
              <Download className="w-4 h-4 text-[#A67C37] shrink-0" />
              <span>HTML</span>
            </button>
            <button
              type="button"
              onClick={() => exportScormZipPackage(convertScene3DToExportStory(sceneConfig), '1.2')}
              className="app-btn min-h-[44px] px-3 py-2 rounded-xl bg-[#FAF8F4] border border-stone-200 text-[#15294B] hover:border-[#A67C37] text-[15px] font-semibold inline-flex items-center gap-1.5 transition-colors"
              title="Xuất gói SCORM 1.2 (.zip)"
            >
              <FileArchive className="w-4 h-4 text-[#15294B] shrink-0" />
              <span>SCORM</span>
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              className="app-btn min-w-[44px] min-h-[44px] p-2.5 rounded-xl bg-[#FAF8F4] border border-stone-200 text-[#15294B] hover:bg-stone-100 inline-flex items-center justify-center transition-colors"
              title={isFullscreen ? 'Thu nhỏ màn hình' : 'Toàn màn hình'}
              aria-label={isFullscreen ? 'Thu nhỏ màn hình' : 'Toàn màn hình'}
            >
              {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
            </button>
            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              className="app-btn min-h-[44px] px-3 py-2 rounded-xl bg-[#FAF8F4] border border-stone-200 text-[#15294B] hover:bg-stone-100 inline-flex items-center justify-center gap-1.5 text-[15px] font-semibold transition-colors"
              title={sidebarOpen ? 'Thu gọn bảng thông tin' : 'Mở bảng thông tin'}
              aria-label={sidebarOpen ? 'Thu gọn bảng thông tin' : 'Mở bảng thông tin'}
            >
              {sidebarOpen ? (
                <PanelRightClose className="w-4 h-4 shrink-0" />
              ) : (
                <PanelRightOpen className="w-4 h-4 shrink-0" />
              )}
              <span className="hidden sm:inline">
                {sidebarOpen ? 'Thu gọn bảng' : 'Mở bảng thông tin'}
              </span>
            </button>
          </div>
        </div>

        {/* MAIN INTERACTIVE CANVAS STAGE (3D WebGL OR Synchronized 2D Visual Viewer) */}
        <div className="relative flex-1 min-h-[400px] lg:min-h-[520px] flex flex-col">
          {!is2DMode ? (
            <div className="relative flex-1 w-full">
              <div
                ref={canvasHostRef}
                className="w-full h-full min-h-[400px] lg:min-h-[520px] cursor-grab active:cursor-grabbing"
              />
              {isLoadingScene && (
                <div className="absolute inset-0 z-30 bg-[#1d2633] flex flex-col items-center justify-center gap-3 text-stone-200">
                  <div className="w-10 h-10 rounded-full border-2 border-[#E5C57B]/30 border-t-[#E5C57B] animate-spin" />
                  <p className="text-[16px] font-medium">Đang dựng mô hình lịch sử & địa hình...</p>
                </div>
              )}

              {/* Unified 3D Anchored Discovery Labels ("1. Tên đối tượng") with Crisp SVG Leader Lines */}
              {!isLoadingScene && (
                <SimulationLabelsOverlay
                  labels={projectedLabels}
                  showLabels={showLabels}
                  unit="px"
                  onSelect={(id) => {
                    const found = sceneConfig.hotspots.find((h) => h.id === id);
                    if (found) selectHotspot(found);
                  }}
                />
              )}
            </div>
          ) : (
            <Scene2DVisualViewer
              sceneConfig={sceneConfig}
              stageIndex={stageIndex}
              selectedHotspotId={selectedHotspot?.id ?? null}
              completedHotspots={completedHotspots}
              showLabels={showLabels}
              zoom={zoom2D}
              onZoomChange={setZoom2D}
              layerVisibility={layerVisibility}
              highlightedLayerId={highlightedLayerId}
              onSelectHotspot={selectHotspot}
              onSelectLayer={handleSelectLayer}
              webglError={webglError}
            />
          )}

          {/* Contextual Color-Coded Legend Strip */}
          {stageLayers.primary.length > 0 && (
            <div className="bg-[#FAF8F4] border-t border-stone-200 px-4 py-2.5 flex flex-wrap items-center gap-2 z-20">
              <span className="text-[15px] font-bold uppercase text-[#15294B] mr-1 whitespace-nowrap">
                Chú giải ({stageLayers.primary.length}):
              </span>
              {stageLayers.primary.map((layer) => {
                const visible = layerVisibility[layer.id] !== false;
                const active = highlightedLayerId === layer.id;
                return (
                  <button
                    key={layer.id}
                    type="button"
                    onClick={() => handleSelectLayer(layer)}
                    className={`app-btn min-h-[42px] px-3 py-1.5 rounded-lg text-[15px] font-semibold border flex items-center gap-2 transition-all ${
                      !visible
                        ? 'opacity-45 bg-stone-100 border-stone-200 text-slate-500 line-through'
                        : active
                          ? 'bg-[#15294B] text-white border-[#15294B] shadow-xs'
                          : 'bg-white text-[#15294B] border-stone-200 hover:border-[#15294B]/40'
                    }`}
                    title={layer.legend}
                  >
                    <span
                      className="w-5 h-5 rounded-full text-xs font-bold text-white flex items-center justify-center shrink-0"
                      style={{ backgroundColor: layer.color }}
                    >
                      {layer.number}
                    </span>
                    <span>{layer.shortName}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Unified Stage Timeline Scrubber Strip */}
        {sceneConfig.stages.length > 1 && (
          <div className="bg-[#FAF8F4] border-t border-stone-200 px-4 py-2.5 flex flex-wrap items-center gap-3 z-20">
            <span className="text-[15px] font-bold uppercase text-[#A67C37] whitespace-nowrap">
              Tiến trình:
            </span>
            <div className="flex-1 flex items-center gap-2 min-w-[140px]">
              <input
                type="range"
                min={0}
                max={sceneConfig.stages.length - 1}
                step={1}
                value={stageIndex}
                onChange={(e) => handleStageChange(Number(e.target.value))}
                aria-label="Thanh tiến trình giai đoạn lịch sử"
                className="flex-1 accent-[#15294B] cursor-pointer h-2.5"
              />
            </div>
            <div className="hidden md:flex flex-wrap items-center gap-1.5 shrink-0">
              {sceneConfig.stages.map((st, idx) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => handleStageChange(idx)}
                  className={`app-btn min-h-[40px] px-3 py-1 rounded-lg text-[15px] font-semibold transition-colors ${
                    idx === stageIndex
                      ? 'bg-[#15294B] text-white'
                      : 'bg-white border border-stone-200 text-[#15294B] hover:border-[#A67C37]'
                  }`}
                >
                  Giai đoạn {idx + 1}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ZONE 2 — UNIFIED BOTTOM CONTROL BAR (Zero internal button wrapping) */}
        <div className="bg-white border-t border-stone-200 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 z-20">
          {/* Primary Playback, Stage Navigation, Camera & Zoom */}
          <div className="flex flex-wrap items-center gap-1.5">
            {sceneConfig.stages.length > 1 && (
              <button
                type="button"
                onClick={() => handleStageChange(stageIndex - 1)}
                disabled={stageIndex === 0}
                className="app-btn min-h-[44px] px-3 rounded-xl border border-stone-200 bg-[#FAF8F4] text-[#15294B] hover:bg-stone-100 disabled:opacity-35 text-[15px] font-semibold flex items-center gap-1 transition-colors"
                title="Giai đoạn trước"
              >
                <ChevronLeft className="w-5 h-5 shrink-0" />
                <span className="hidden xl:inline">Giai đoạn trước</span>
              </button>
            )}
            {!is2DMode && hasAnimation && (
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="app-btn min-h-[44px] px-4 rounded-xl bg-[#15294B] text-white hover:bg-[#1f3b6b] transition-colors text-[15px] font-semibold flex items-center gap-1.5"
                title={isPlaying ? 'Tạm dừng diễn hoạt' : 'Phát diễn hoạt'}
              >
                {isPlaying ? <Pause className="w-4 h-4 shrink-0" /> : <Play className="w-4 h-4 shrink-0" />}
                <span>{isPlaying ? 'Tạm dừng' : 'Phát'}</span>
              </button>
            )}
            {sceneConfig.stages.length > 1 && (
              <button
                type="button"
                onClick={() => handleStageChange(stageIndex + 1)}
                disabled={stageIndex >= sceneConfig.stages.length - 1}
                className="app-btn min-h-[44px] px-3 rounded-xl border border-stone-200 bg-[#FAF8F4] text-[#15294B] hover:bg-stone-100 disabled:opacity-35 text-[15px] font-semibold flex items-center gap-1 transition-colors"
                title="Giai đoạn tiếp theo"
              >
                <span className="hidden xl:inline">Giai đoạn tiếp theo</span>
                <ChevronRight className="w-5 h-5 shrink-0" />
              </button>
            )}

            {!is2DMode && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowCameraMenu((v) => !v)}
                  className="app-btn min-h-[44px] px-3.5 rounded-xl border border-stone-200 text-[15px] font-semibold text-[#15294B] hover:bg-stone-50 flex items-center gap-1.5"
                >
                  <Camera className="w-4 h-4 text-[#A67C37] shrink-0" />
                  <span>Góc nhìn</span>
                  <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
                {showCameraMenu && (
                  <div className="absolute left-0 bottom-full mb-2 w-64 bg-white border border-stone-200 rounded-xl shadow-lg py-1.5 z-40">
                    {CAMERA_PRESETS.map((cp) => (
                      <button
                        key={cp.id}
                        type="button"
                        onClick={() => applyCameraPreset(cp.id)}
                        className="w-full min-h-[44px] text-left px-4 py-2 text-[15px] font-semibold text-slate-700 hover:bg-[#FAF8F4] hover:text-[#15294B]"
                      >
                        {cp.label}
                      </button>
                    ))}
                    <div className="my-1 border-t border-stone-100" />
                    <button
                      type="button"
                      onClick={() => {
                        setGuidedTour((g) => !g);
                        setShowCameraMenu(false);
                      }}
                      className="w-full min-h-[44px] text-left px-4 py-2 text-[15px] font-semibold text-[#A67C37] hover:bg-[#FAF8F4] flex items-center gap-2"
                    >
                      <Compass className="w-4 h-4 shrink-0" />
                      <span>{guidedTour ? 'Dừng tham quan tự động' : 'Tham quan có hướng dẫn'}</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Unified Zoom In / Zoom Out */}
            <div className="inline-flex items-center rounded-xl border border-stone-200 bg-[#FAF8F4] overflow-hidden shrink-0">
              <button
                type="button"
                onClick={handleZoomOut}
                disabled={is2DMode && zoom2D <= 1}
                className="min-w-[44px] min-h-[44px] px-2.5 text-[#15294B] hover:bg-stone-200/60 disabled:opacity-35 flex items-center justify-center transition-colors"
                title="Thu nhỏ"
                aria-label="Thu nhỏ"
              >
                <ZoomOut className="w-5 h-5" />
              </button>
              <span className="w-px h-6 bg-stone-200" aria-hidden="true" />
              <button
                type="button"
                onClick={handleZoomIn}
                disabled={is2DMode && zoom2D >= 2.25}
                className="min-w-[44px] min-h-[44px] px-2.5 text-[#15294B] hover:bg-stone-200/60 disabled:opacity-35 flex items-center justify-center transition-colors"
                title="Phóng to"
                aria-label="Phóng to"
              >
                <ZoomIn className="w-5 h-5" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleResetAll}
              className="app-btn min-h-[44px] px-3 rounded-xl border border-stone-200 text-[#15294B] hover:bg-stone-50 text-[15px] font-semibold flex items-center gap-1.5"
              title="Làm lại từ đầu"
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Làm lại</span>
            </button>
          </div>

          {/* Secondary Controls: Labels, Narration, Layers, Period/Map helpers, Settings */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowLabels((v) => !v)}
              className={`app-btn min-h-[44px] px-3.5 rounded-xl border text-[15px] font-semibold flex items-center gap-1.5 transition-colors ${
                showLabels
                  ? 'bg-[#15294B] border-[#15294B] text-white'
                  : 'bg-[#FAF8F4] border-stone-200 text-[#15294B] hover:bg-stone-100'
              }`}
              title={showLabels ? 'Ẩn nhãn đối tượng' : 'Hiện nhãn đối tượng'}
            >
              {showLabels ? <Eye className="w-4 h-4 shrink-0" /> : <EyeOff className="w-4 h-4 shrink-0" />}
              <span>{showLabels ? 'Ẩn nhãn' : 'Hiện nhãn'}</span>
            </button>

            <button
              type="button"
              onClick={handleToggleNarration}
              className={`app-btn min-h-[44px] px-3.5 rounded-xl border text-[15px] font-semibold flex items-center gap-1.5 transition-colors ${
                isSpeaking
                  ? 'bg-[#A67C37] text-white border-[#A67C37]'
                  : 'border-stone-200 text-[#15294B] hover:bg-stone-50'
              }`}
              title="Thuyết minh tiếng Việt"
            >
              {isSpeaking ? <VolumeX className="w-4 h-4 shrink-0" /> : <Volume2 className="w-4 h-4 shrink-0" />}
              <span>{isSpeaking ? 'Dừng thuyết minh' : 'Thuyết minh'}</span>
            </button>

            {stageLayers.all.length > 0 && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowLayerPopover((v) => !v)}
                  className={`app-btn min-h-[44px] px-3.5 rounded-xl border text-[15px] font-semibold flex items-center gap-1.5 transition-colors ${
                    showLayerPopover
                      ? 'bg-[#15294B] text-white border-[#15294B]'
                      : 'border-stone-200 text-[#15294B] hover:bg-stone-50'
                  }`}
                >
                  <Sparkles className="w-4 h-4 text-[#A67C37] shrink-0" />
                  <span className="hidden md:inline">Lớp thông tin</span>
                </button>
                {showLayerPopover && (
                  <div className="absolute right-0 bottom-full mb-2 w-80 max-w-[calc(100vw-2rem)] bg-white border border-stone-200 rounded-xl shadow-xl p-3 z-40 space-y-2">
                    <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-stone-100">
                      <span className="text-[15px] font-bold text-[#15294B]">Bật / Tắt lớp bản đồ</span>
                      <button
                        type="button"
                        onClick={() =>
                          setLayerVisibility(HistoricalLayerManager.setAll(stageLayers.all, true))
                        }
                        className="app-btn text-sm font-semibold text-[#2A527A] hover:underline"
                      >
                        Hiện tất cả
                      </button>
                    </div>
                    <div className="max-h-64 overflow-y-auto space-y-1.5">
                      {stageLayers.all.map((layer) => {
                        const vis = layerVisibility[layer.id] !== false;
                        return (
                          <div
                            key={layer.id}
                            className="flex items-center justify-between gap-2 p-2 rounded-lg border border-stone-100 hover:bg-[#FAF8F4]"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                if (typeof layer.stageIndex === 'number' && layer.stageIndex !== stageIndex) {
                                  handleStageChange(layer.stageIndex);
                                }
                                handleSelectLayer(layer);
                              }}
                              className="flex items-center gap-2 text-left flex-1 min-w-0 min-h-[36px]"
                            >
                              <span
                                className="w-6 h-6 rounded-full text-xs font-bold text-white flex items-center justify-center shrink-0"
                                style={{ backgroundColor: layer.color }}
                              >
                                {layer.number}
                              </span>
                              <span className="text-[14px] font-semibold text-slate-800 leading-snug">
                                {layer.shortName}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleLayer(layer.id)}
                              className={`min-w-[38px] min-h-[38px] p-1.5 rounded-lg border flex items-center justify-center shrink-0 ${
                                vis
                                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                  : 'bg-stone-100 border-stone-200 text-slate-400'
                              }`}
                              title={vis ? 'Ẩn lớp này' : 'Hiện lớp này'}
                            >
                              {vis ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {supportsPeriodToggle && !is2DMode && (
              <button
                type="button"
                onClick={() => setPeriodMode((m) => (m === 'modern' ? 'ancient' : 'modern'))}
                className={`app-btn min-h-[44px] px-3.5 text-[15px] font-semibold rounded-xl border flex items-center gap-1.5 transition-colors ${
                  periodMode === 'ancient'
                    ? 'bg-[#B4883E] text-white border-[#9e7430]'
                    : 'bg-white text-[#15294B] border-stone-200 hover:bg-stone-50'
                }`}
                title="So sánh hiện trạng ngày nay và phục dựng cổ đại"
              >
                <History className="w-4 h-4 shrink-0" />
                <span className="hidden xl:inline">
                  {periodMode === 'ancient' ? periodLabels.ancient : periodLabels.modern}
                </span>
              </button>
            )}

            {!is2DMode && hasContours && (
              <button
                type="button"
                onClick={() => setShowContours((v) => !v)}
                className={`app-btn min-h-[44px] min-w-[44px] px-3 rounded-xl border text-[15px] font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                  showContours
                    ? 'bg-[#15294B]/10 border-[#15294B]/30 text-[#15294B]'
                    : 'border-stone-200 text-slate-600 hover:bg-stone-50'
                }`}
                title="Bật / Tắt đường đồng mức địa hình"
              >
                <MapIcon className="w-4 h-4 shrink-0" />
                <span className="hidden 2xl:inline">Đồng mức</span>
              </button>
            )}

            {!is2DMode && isSandtable && (
              <button
                type="button"
                onClick={() => setShowRoutes((v) => !v)}
                className={`app-btn min-h-[44px] min-w-[44px] px-3 rounded-xl border text-[15px] font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                  showRoutes
                    ? 'bg-[#15294B]/10 border-[#15294B]/30 text-[#15294B]'
                    : 'border-stone-200 text-slate-600 hover:bg-stone-50'
                }`}
                title="Bật / Tắt tuyến địa lí lịch sử"
              >
                <Route className="w-4 h-4 shrink-0" />
                <span className="hidden 2xl:inline">Tuyến</span>
              </button>
            )}

            {!is2DMode && (
              <button
                type="button"
                onClick={() => setShowAdvancedControls((v) => !v)}
                className={`app-btn min-w-[44px] min-h-[44px] p-2.5 rounded-xl border text-slate-600 hover:bg-stone-50 flex items-center justify-center ${
                  showAdvancedControls ? 'border-[#15294B] text-[#15294B] bg-[#FAF8F4]' : 'border-stone-200'
                }`}
                title="Tốc độ diễn hoạt & Chất lượng đồ họa"
                aria-label="Tốc độ diễn hoạt và chất lượng đồ họa"
              >
                <SlidersHorizontal className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Collapsible Quality & Speed Bar */}
        {showAdvancedControls && !is2DMode && (
          <div className="bg-[#FAF8F4] border-t border-stone-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-[15px]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-slate-700">Đồ họa:</span>
              {(
                [
                  { id: 'low', label: 'Tiết kiệm' },
                  { id: 'medium', label: 'Cân bằng' },
                  { id: 'high', label: 'Chất lượng cao' },
                ] as const
              ).map((tier) => (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() => setQuality(tier.id)}
                  className={`app-btn min-h-[40px] px-3.5 py-1.5 rounded-lg font-semibold border ${
                    quality === tier.id
                      ? 'bg-[#15294B] text-white border-[#15294B]'
                      : 'bg-white text-slate-700 border-stone-200 hover:border-[#A67C37]'
                  }`}
                >
                  {tier.label}
                </button>
              ))}
            </div>
            {hasAnimation && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-semibold text-slate-700">Tốc độ:</span>
                {[0.5, 1, 1.5, 2].map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => setSpeed(sp)}
                    className={`app-btn min-h-[40px] px-3 py-1.5 rounded-lg font-semibold border ${
                      speed === sp
                        ? 'bg-[#15294B] text-white border-[#15294B]'
                        : 'bg-white text-slate-700 border-stone-200'
                    }`}
                  >
                    {sp}x
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* DESKTOP DRAG-TO-RESIZE HANDLE */}
      {sidebarOpen && isDesktopViewport && (
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Kéo để thay đổi chiều rộng bảng thông tin"
          title="Kéo sang trái hoặc phải để điều chỉnh độ rộng bảng thông tin"
          onPointerDown={handlePanelResizeStart}
          className="hidden lg:flex w-2 shrink-0 cursor-col-resize items-center justify-center bg-stone-100 hover:bg-[#A67C37]/25 active:bg-[#A67C37]/40 border-l border-stone-200 transition-colors select-none"
        >
          <span className="w-0.5 h-12 rounded-full bg-stone-400/70" aria-hidden="true" />
        </div>
      )}

      {/* RIGHT: Collapsible, Resizable Pedagogical Information Panel (Stacks naturally below on < lg) */}
      {sidebarOpen && (
        <aside
          style={isDesktopViewport ? { width: `${panelWidth}px` } : undefined}
          className="w-full lg:shrink-0 border-t lg:border-t-0 lg:border-l border-stone-200 bg-[#FAF8F4] flex flex-col lg:max-h-[780px]"
        >
          {/* Sticky Top Tab Bar & Progress Header (Never overlaps scrolled content) */}
          <div className="p-3.5 border-b border-stone-200 bg-white space-y-2.5 shrink-0 z-10">
            <div className="grid grid-cols-3 gap-1 bg-stone-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setInspectorTab('detail')}
                className={`app-btn py-2 px-2 text-sm font-semibold rounded-lg transition-colors flex items-center justify-center gap-1 ${
                  inspectorTab === 'detail'
                    ? 'bg-[#15294B] text-white shadow-xs'
                    : 'text-slate-700 hover:text-[#15294B]'
                }`}
              >
                <Info className="w-4 h-4 shrink-0" />
                <span>Khám phá</span>
              </button>
              <button
                type="button"
                onClick={() => setInspectorTab('tasks')}
                className={`app-btn py-2 px-2 text-sm font-semibold rounded-lg transition-colors flex items-center justify-center gap-1 ${
                  inspectorTab === 'tasks'
                    ? 'bg-[#15294B] text-white shadow-xs'
                    : 'text-slate-700 hover:text-[#15294B]'
                }`}
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Nhiệm vụ</span>
              </button>
              <button
                type="button"
                onClick={() => setInspectorTab('quiz')}
                className={`app-btn py-2 px-2 text-sm font-semibold rounded-lg transition-colors flex items-center justify-center gap-1 ${
                  inspectorTab === 'quiz'
                    ? 'bg-[#15294B] text-white shadow-xs'
                    : 'text-slate-700 hover:text-[#15294B]'
                }`}
              >
                <HelpCircle className="w-4 h-4 shrink-0" />
                <span>Câu hỏi</span>
              </button>
            </div>
            <div className="flex items-center justify-between gap-2 text-sm">
              <span className="text-slate-700 font-medium">
                Tiến độ quan sát:{' '}
                <strong className="text-[#15294B]">
                  {completedHotspots.length}/{sceneConfig.hotspots.length}
                </strong>{' '}
                điểm
              </span>
              <span className="font-bold text-[#A67C37] shrink-0">{progressPct}%</span>
            </div>
            <div className="w-full h-2 bg-stone-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#B4883E] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Scrollable Content Area (Auto-expanding cards, generous top/bottom padding, zero clipping) */}
          <div className="p-4 pb-6 flex-1 lg:overflow-y-auto space-y-4">
            {/* TAB 1: KHÁM PHÁ */}
            {inspectorTab === 'detail' && (
              <>
                {/* Synchronized Stage Switcher */}
                <div className="bg-white border border-stone-200 rounded-xl p-3.5">
                  <p className="text-xs font-bold uppercase text-slate-600 mb-2.5">
                    Tiến trình giai đoạn (Đồng bộ 2D & 3D)
                  </p>
                  <div className="space-y-2">
                    {sceneConfig.stages.map((st, idx) => {
                      const stHeading = splitStageHeading(
                        st.title,
                        st.yearLabel,
                        idx,
                        sceneConfig.stages.length,
                      );
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => handleStageChange(idx)}
                          className={`w-full text-left p-3 rounded-lg border transition-colors ${
                            idx === stageIndex
                              ? 'bg-[#15294B] border-[#15294B] text-white shadow-xs'
                              : 'bg-[#FAF8F4] border-stone-200 text-slate-800 hover:border-[#A67C37]'
                          }`}
                        >
                          <div className="app-heading text-[15px] font-bold">
                            {idx + 1}. {stHeading.cleanTitle}
                          </div>
                          {stHeading.timeLabel && (
                            <p
                              className={`text-xs font-semibold mt-0.5 ${
                                idx === stageIndex ? 'text-[#E5C57B]' : 'text-[#A67C37]'
                              }`}
                            >
                              {stHeading.timeLabel}
                            </p>
                          )}
                          <p
                            className={`text-sm mt-1.5 leading-relaxed ${
                              idx === stageIndex ? 'text-stone-200' : 'text-slate-600'
                            }`}
                          >
                            {st.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Color-Coded Historical Layers Panel */}
                {stageLayers.primary.length > 0 && (
                  <div className="bg-white border border-stone-200 rounded-xl p-3.5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-bold uppercase text-[#A67C37]">
                        Nhóm phân màu giai đoạn {stageIndex + 1} ({stageLayers.primary.length})
                      </p>
                      {highlightedLayerId && (
                        <button
                          type="button"
                          onClick={() => setHighlightedLayerId(null)}
                          className="app-btn text-xs font-semibold text-[#2A527A] hover:underline"
                        >
                          Bỏ nổi bật
                        </button>
                      )}
                    </div>
                    <div className="space-y-2">
                      {stageLayers.primary.map((layer) => {
                        const visible = layerVisibility[layer.id] !== false;
                        const isHi = highlightedLayerId === layer.id;
                        return (
                          <div
                            key={layer.id}
                            className={`rounded-xl border p-3 transition-all ${
                              isHi
                                ? 'border-[#15294B] bg-[#15294B]/5 shadow-xs'
                                : 'border-stone-200 bg-[#FAF8F4]'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => handleSelectLayer(layer)}
                                className="flex items-start gap-2.5 text-left flex-1 min-w-0"
                              >
                                <span
                                  className="w-6 h-6 rounded-full text-xs font-bold text-white flex items-center justify-center shrink-0 mt-0.5 shadow-xs"
                                  style={{ backgroundColor: layer.color }}
                                >
                                  {layer.number}
                                </span>
                                <div className="min-w-0 flex-1">
                                  <p className="app-heading text-sm font-bold text-[#15294B]">
                                    {preventVietnameseOrphan(layer.name)}
                                  </p>
                                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                                    {layer.legend}
                                  </p>
                                </div>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleLayer(layer.id)}
                                className={`p-2 rounded-lg border shrink-0 ${
                                  visible
                                    ? 'bg-white border-stone-200 text-[#15294B]'
                                    : 'bg-stone-200 border-stone-300 text-slate-500'
                                }`}
                                title={visible ? 'Ẩn nhóm này' : 'Hiện nhóm này'}
                              >
                                {visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                              </button>
                            </div>
                            {selectedLayer?.id === layer.id && (
                              <div className="mt-2.5 pt-2.5 border-t border-stone-200/80 space-y-2 text-sm text-slate-700">
                                <p className="leading-relaxed">{layer.description}</p>
                                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                                  <span className="text-xs text-slate-500">{layer.sourceRef}</span>
                                  <button
                                    type="button"
                                    onClick={() => AudioManager.speak(layer.narrationText)}
                                    className="app-btn px-2.5 py-1 rounded-md bg-[#15294B] text-white text-xs font-semibold flex items-center gap-1"
                                  >
                                    <Volume2 className="w-3.5 h-3.5" />
                                    <span>Nghe</span>
                                  </button>
                                </div>
                                {layer.quiz && (
                                  <div className="mt-2 p-3 rounded-lg bg-white border border-stone-200 space-y-2">
                                    <p className="text-xs font-bold uppercase text-[#A67C37]">
                                      Câu hỏi nhanh nhóm {layer.number}
                                    </p>
                                    <p className="text-sm font-semibold text-[#15294B] leading-snug">
                                      {layer.quiz.question}
                                    </p>
                                    <div className="space-y-1.5">
                                      {layer.quiz.options.map((opt, oi) => (
                                        <button
                                          key={oi}
                                          type="button"
                                          onClick={() => setLayerQuizAnswer(oi)}
                                          className={`w-full text-left px-3 py-2 rounded-md border text-sm font-medium leading-snug ${
                                            layerQuizAnswer === null
                                              ? 'border-stone-200 hover:bg-[#FAF8F4]'
                                              : oi === layer.quiz!.correctIndex
                                                ? 'border-emerald-500 bg-emerald-50 text-emerald-900'
                                                : layerQuizAnswer === oi
                                                  ? 'border-rose-400 bg-rose-50 text-rose-900'
                                                  : 'border-stone-200 opacity-60'
                                          }`}
                                        >
                                          {opt}
                                        </button>
                                      ))}
                                    </div>
                                    {layerQuizAnswer !== null && (
                                      <p className="text-sm text-slate-700 bg-[#FAF8F4] p-2.5 rounded-md leading-relaxed">
                                        {layer.quiz.explanation}
                                      </p>
                                    )}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {supportsPeriodToggle && (
                  <div className="bg-white border border-stone-200 rounded-xl p-3.5 space-y-2">
                    <p className="text-xs font-bold uppercase text-[#A67C37]">
                      So sánh trạng thái lịch sử
                    </p>
                    <div className="grid grid-cols-1 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPeriodMode('modern')}
                        className={`text-left px-3 py-2.5 rounded-lg text-sm font-semibold border transition-colors ${
                          periodMode === 'modern'
                            ? 'bg-[#15294B] text-white border-[#15294B]'
                            : 'bg-[#FAF8F4] text-slate-700 border-stone-200 hover:border-[#B4883E]'
                        }`}
                      >
                        1. {periodLabels.modern}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPeriodMode('ancient')}
                        className={`text-left px-3 py-2.5 rounded-lg text-sm font-semibold border transition-colors ${
                          periodMode === 'ancient'
                            ? 'bg-[#B4883E] text-white border-[#B4883E]'
                            : 'bg-[#FAF8F4] text-slate-700 border-stone-200 hover:border-[#B4883E]'
                        }`}
                      >
                        2. {periodLabels.ancient}
                      </button>
                    </div>
                  </div>
                )}

                {/* Active-Stage / Active-Zone Scoped Hotspot Selector */}
                {(() => {
                  const hasStageScoped = sceneConfig.hotspots.some((h) => h.stage === stageIndex);
                  const scopedHotspots = hasStageScoped
                    ? sceneConfig.hotspots.filter((h) => h.stage === undefined || h.stage === stageIndex)
                    : sceneConfig.hotspots;
                  return (
                    <div>
                      <p className="text-[13px] font-bold uppercase text-slate-600 mb-2">
                        Điểm khám phá giai đoạn hiện tại ({scopedHotspots.length})
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {scopedHotspots.map((hs, idx) => {
                          const done = completedHotspots.includes(hs.id);
                          const active = hs.id === selectedHotspot?.id;
                          return (
                            <button
                              key={hs.id}
                              type="button"
                              onClick={() => selectHotspot(hs)}
                              className={`min-h-[44px] px-3.5 py-2 rounded-xl text-[15px] font-bold border-2 transition-colors flex items-center gap-2 text-left ${
                                active
                                  ? 'bg-[#15294B] text-white border-[#15294B]'
                                  : 'bg-white text-[#15294B] border-[#15294B]/25 hover:border-[#15294B]'
                              }`}
                            >
                              <span
                                className={`w-6 h-6 rounded-full text-[13px] font-extrabold flex items-center justify-center shrink-0 ${
                                  active
                                    ? 'bg-[#E5C57B] text-[#15294B]'
                                    : done
                                      ? 'bg-emerald-600 text-white'
                                      : 'bg-[#15294B] text-white'
                                }`}
                              >
                                {idx + 1}
                              </span>
                              <span className="leading-snug">{hs.shortLabel.normalize('NFC')}</span>
                              {done && (
                                <CheckCircle2
                                  className={`w-4 h-4 shrink-0 ${
                                    active ? 'text-emerald-300' : 'text-emerald-600'
                                  }`}
                                  aria-hidden="true"
                                />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}

                {selectedHotspot && (
                  <div className="bg-white border border-stone-200 rounded-xl p-4 space-y-3">
                    <h4 className="app-heading text-[18px] font-bold text-[#15294B]">
                      {preventVietnameseOrphan(selectedHotspot.title)}
                    </h4>
                    <p className="app-text text-[15.5px] text-slate-700 leading-relaxed">
                      {selectedHotspot.description}
                    </p>
                    <div className="pt-2.5 border-t border-stone-100">
                      <p className="text-xs font-bold uppercase text-[#A67C37] mb-1">
                        Bối cảnh & Ghi chú sử học
                      </p>
                      <p className="text-[15px] text-slate-600 leading-relaxed">
                        {selectedHotspot.historicalContext}
                      </p>
                    </div>
                  </div>
                )}

                {sceneConfig.historicalDistinctionNote && (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 text-sm text-amber-950 leading-relaxed">
                    <p className="text-xs font-bold uppercase text-amber-800 mb-1">
                      Lưu ý chuẩn xác sử học
                    </p>
                    <p>{sceneConfig.historicalDistinctionNote}</p>
                  </div>
                )}

                {/* Collapsible Source & Verification Classification Accordion */}
                <div className="bg-white border border-stone-200 rounded-xl overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setSourceOpen((v) => !v)}
                    className="w-full px-3.5 py-3 flex items-center justify-between gap-2 text-sm font-semibold text-[#15294B] hover:bg-stone-50"
                  >
                    <span className="flex items-center gap-1.5 text-left">
                      <ShieldCheck className="w-4 h-4 text-[#A67C37] shrink-0" />
                      <span>Nguồn tư liệu & Kiểm chứng</span>
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                        sourceOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {sourceOpen && (
                    <div className="px-3.5 pb-4 pt-2 border-t border-stone-100 space-y-2 text-sm text-slate-600">
                      <p>
                        <strong className="text-[#15294B]">Phân loại:</strong>{' '}
                        {sceneConfig.verificationStatus === 'verified'
                          ? 'Tư liệu xác thực'
                          : 'Phục dựng minh họa sư phạm'}
                      </p>
                      <p className="leading-relaxed">{sceneConfig.verificationNote}</p>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        <strong>Nguồn tham khảo:</strong> {sceneConfig.sourceRef}
                      </p>
                    </div>
                  )}
                </div>
              </>
            )}

            {/* TAB 2: NHIỆM VỤ HỌC TẬP */}
            {inspectorTab === 'tasks' && (
              <div className="space-y-3">
                <p className="text-sm text-slate-600 leading-relaxed">
                  Hoàn thành từng nhiệm vụ bằng cách chuyển giai đoạn hoặc nhấn trực tiếp vào các
                  điểm khám phá trên mô hình 2D/3D.
                </p>
                {sceneConfig.tasks.map((task, idx) => {
                  const done =
                    completedTasks.includes(task.id) ||
                    completedHotspots.includes(task.targetHotspotId);
                  const targetHs = sceneConfig.hotspots.find((h) => h.id === task.targetHotspotId);
                  return (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => targetHs && selectHotspot(targetHs)}
                      className={`w-full text-left p-3.5 rounded-xl border transition-colors flex items-start gap-3 ${
                        done
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                          : 'bg-white border-stone-200 hover:border-[#A67C37] text-slate-800'
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                          done ? 'bg-emerald-600 text-white' : 'bg-[#15294B]/10 text-[#15294B]'
                        }`}
                      >
                        {done ? '✓' : idx + 1}
                      </span>
                      <div className="space-y-1 min-w-0 flex-1">
                        <p className="text-sm font-semibold leading-snug">{task.description}</p>
                        <p className="text-xs text-slate-500">
                          {done ? 'Đã hoàn thành' : 'Nhấn để di chuyển tới điểm khám phá →'}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* TAB 3: CÂU HỎI KIỂM TRA NHANH */}
            {inspectorTab === 'quiz' && (
              <div className="space-y-4">
                {allQuizzes.length === 0 ? (
                  <div className="bg-white border border-stone-200 rounded-xl p-4 text-sm text-slate-600 leading-relaxed">
                    Hãy chuyển sang tab <strong>Khám phá</strong> hoặc mở{' '}
                    <strong>Bài học SGK</strong> để luyện tập câu hỏi trắc nghiệm và Đúng/Sai của
                    chủ đề này.
                  </div>
                ) : (
                  allQuizzes.map((item, qIdx) => {
                    const isPrimary = qIdx === 0;
                    const answer = isPrimary ? quizAnswer : layerQuizAnswer;
                    const setAns = isPrimary ? setQuizAnswer : setLayerQuizAnswer;
                    return (
                      <div
                        key={item.id}
                        className="bg-white border border-stone-200 rounded-xl p-4 space-y-3"
                      >
                        <p className="text-xs font-bold uppercase text-[#A67C37]">
                          Câu hỏi kiểm chứng – {item.label}
                        </p>
                        <h4 className="app-heading text-[15px] font-bold text-[#15294B]">
                          {item.quiz.question}
                        </h4>
                        <div className="space-y-2">
                          {item.quiz.options.map((opt, oi) => (
                            <button
                              key={oi}
                              type="button"
                              onClick={() => setAns(oi)}
                              className={`w-full text-left px-3.5 py-2.5 rounded-lg border text-sm font-medium leading-snug transition-colors ${
                                answer === null
                                  ? 'border-stone-200 hover:bg-[#FAF8F4]'
                                  : oi === item.quiz.correctIndex
                                    ? 'border-emerald-500 bg-emerald-50 text-emerald-950 font-semibold'
                                    : answer === oi
                                      ? 'border-rose-400 bg-rose-50 text-rose-900'
                                      : 'border-stone-200 opacity-60'
                              }`}
                            >
                              {String.fromCharCode(65 + oi)}. {opt}
                            </button>
                          ))}
                        </div>
                        {answer !== null && (
                          <div className="p-3 rounded-lg bg-[#FAF8F4] border border-stone-200 text-sm text-slate-700 leading-relaxed">
                            <strong className="text-[#15294B]">Giải thích:</strong>{' '}
                            {item.quiz.explanation}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        </aside>
      )}
    </div>
  );
}
