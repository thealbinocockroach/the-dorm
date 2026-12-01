import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {
  CAMERA_PRESETS,
  LightingMood,
  ROOM_DIMENSIONS,
  ROOM_HOTSPOTS,
} from '../scene/roomData';
import { buildDormRoomScene } from '../scene/roomGeometry';
import { createRoomTextures } from '../scene/textures';

export interface ProjectedHotspot {
  id: string;
  title: string;
  x: number;
  y: number;
  visible: boolean;
}

interface RoomViewportProps {
  activePreset: { id: string; nonce: number } | null;
  selectedHotspotId: string | null;
  onSelectHotspot: (id: string | null) => void;
  cutawayWalls: boolean;
  lightingMood: LightingMood;
  showMeasurements: boolean;
  showHotspots: boolean;
  onUserOrbitStart: () => void;
}

// Reusable module-scope math helpers (zero per-frame allocations)
const _targetCamPos = new THREE.Vector3();
const _targetLookAt = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _proj = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function RoomViewport({
  activePreset,
  selectedHotspotId,
  onSelectHotspot,
  cutawayWalls,
  lightingMood,
  showMeasurements,
  showHotspots,
  onUserOrbitStart,
}: RoomViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [projectedPins, setProjectedPins] = useState<ProjectedHotspot[]>([]);

  // Mutable refs for React -> Three.js synchronization without re-mounting WebGL
  const cutawayRef = useRef(cutawayWalls);
  const showHotspotsRef = useRef(showHotspots);
  const onSelectHotspotRef = useRef(onSelectHotspot);
  const onUserOrbitStartRef = useRef(onUserOrbitStart);

  cutawayRef.current = cutawayWalls;
  showHotspotsRef.current = showHotspots;
  onSelectHotspotRef.current = onSelectHotspot;
  onUserOrbitStartRef.current = onUserOrbitStart;

  const sceneControllerRef = useRef<{
    setCameraGoal: (pos: [number, number, number], target: [number, number, number]) => void;
    setLightingMood: (mood: LightingMood) => void;
    setMeasurementsVisible: (visible: boolean) => void;
    requestRender: () => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x13161b);
    scene.fog = new THREE.FogExp2(0x13161b, 0.018);

    // Studio environment reflection on all devices
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.42;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(52, width / height, 0.08, 60);
    const initialPreset = CAMERA_PRESETS[0];
    camera.position.set(...initialPreset.position);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...initialPreset.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 0.65;
    controls.maxDistance = 11.5;
    controls.maxPolarAngle = Math.PI * 0.495;
    controls.update();

    // Build textures and room geometry
    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const textures = createRoomTextures(maxAnisotropy);
    const room = buildDormRoomScene(textures, isSoftwareGl);
    scene.add(room.root);

    // Warm/cool 3-point + Window Softbox + Interior Ceiling Bulb lighting rig
    const hemiLight = new THREE.HemisphereLight(0xdbe8f8, 0x6b5644, 0.72);
    scene.add(hemiLight);

    const sunKeyLight = new THREE.DirectionalLight(0xfff1dc, 1.95);
    sunKeyLight.position.set(-5.8, 4.4, 2.2);
    sunKeyLight.target.position.set(0.35, 0.75, 0.8);
    scene.add(sunKeyLight.target);
    sunKeyLight.castShadow = true;
    sunKeyLight.shadow.mapSize.set(1024, 1024);
    sunKeyLight.shadow.camera.near = 0.5;
    sunKeyLight.shadow.camera.far = 16;
    sunKeyLight.shadow.camera.left = -4.2;
    sunKeyLight.shadow.camera.right = 4.2;
    sunKeyLight.shadow.camera.top = 4.2;
    sunKeyLight.shadow.camera.bottom = -4.2;
    sunKeyLight.shadow.bias = -0.0005;
    sunKeyLight.shadow.normalBias = 0.02;
    scene.add(sunKeyLight);

    const rimFillLight = new THREE.DirectionalLight(0xb8cee8, 0.55);
    rimFillLight.position.set(4.5, 3.2, -3.5);
    scene.add(rimFillLight);

    const ceilingBulbLight = new THREE.PointLight(0xffedd2, 1.1, 8.5, 1.6);
    ceilingBulbLight.position.set(0.05, 2.52, -0.22);
    scene.add(ceilingBulbLight);

    let windowRectLight: THREE.RectAreaLight | null = null;
    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      windowRectLight = new THREE.RectAreaLight(0xeef6ff, 4.2, 1.24, 1.32);
      windowRectLight.position.set(-ROOM_DIMENSIONS.width / 2 + 0.05, 1.55, 1.49);
      windowRectLight.lookAt(0.4, 1.2, 1.2);
      scene.add(windowRectLight);
    }

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // State for transitions, keyboard navigation, and rendering loop
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let transitionActive = false;
    let lastTime = performance.now();
    const heldKeys = new Set<string>();
    let disposed = false;

    const updateWallCutaway = () => {
      const halfW = ROOM_DIMENSIONS.width / 2;
      const halfL = ROOM_DIMENSIONS.length / 2;
      const H = ROOM_DIMENSIONS.height;
      const cut = cutawayRef.current;

      room.wallGroups.front.visible = !cut || camera.position.z < halfL - 0.12;
      room.wallGroups.back.visible = !cut || camera.position.z > -halfL + 0.12;
      room.wallGroups.right.visible = !cut || camera.position.x < halfW - 0.12;
      room.wallGroups.left.visible = !cut || camera.position.x > -halfW + 0.12;
      room.wallGroups.ceiling.visible = !cut || camera.position.y < H - 0.16;
    };

    const updateHotspotProjections = () => {
      if (!showHotspotsRef.current) return;
      const w = container.clientWidth || 1;
      const h = container.clientHeight || 1;
      const next: ProjectedHotspot[] = ROOM_HOTSPOTS.map((hs) => {
        _proj.set(hs.anchor[0], hs.anchor[1], hs.anchor[2]);
        _proj.project(camera);
        const visible = _proj.z < 1 && _proj.z > -1;
        return {
          id: hs.id,
          title: hs.title,
          x: ((_proj.x + 1) / 2) * w,
          y: ((-_proj.y + 1) / 2) * h,
          visible,
        };
      });
      setProjectedPins(next);
    };

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const applyWalkthroughKeys = (delta: number): boolean => {
      if (heldKeys.size === 0) return false;
      const speed = 2.1 * delta;
      camera.getWorldDirection(_forward);
      _forward.y = 0;
      if (_forward.lengthSq() > 0.0001) _forward.normalize();
      _right.crossVectors(_forward, _up).normalize();

      let moved = false;
      if (heldKeys.has('KeyW') || heldKeys.has('ArrowUp')) {
        camera.position.addScaledVector(_forward, speed);
        controls.target.addScaledVector(_forward, speed);
        moved = true;
      }
      if (heldKeys.has('KeyS') || heldKeys.has('ArrowDown')) {
        camera.position.addScaledVector(_forward, -speed);
        controls.target.addScaledVector(_forward, -speed);
        moved = true;
      }
      if (heldKeys.has('KeyD') || heldKeys.has('ArrowRight')) {
        camera.position.addScaledVector(_right, speed);
        controls.target.addScaledVector(_right, speed);
        moved = true;
      }
      if (heldKeys.has('KeyA') || heldKeys.has('ArrowLeft')) {
        camera.position.addScaledVector(_right, -speed);
        controls.target.addScaledVector(_right, -speed);
        moved = true;
      }
      if (heldKeys.has('KeyE')) {
        camera.position.y = Math.min(5.8, camera.position.y + speed * 0.7);
        moved = true;
      }
      if (heldKeys.has('KeyQ')) {
        camera.position.y = Math.max(0.55, camera.position.y - speed * 0.7);
        moved = true;
      }

      if (moved) {
        transitionActive = false;
      }
      return moved;
    };

    const requestRender = () => {
      if (disposed || contextLost) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        const now = performance.now();
        const delta = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;

        const keyMoved = applyWalkthroughKeys(delta);

        if (transitionActive) {
          const lambda = 7.5;
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetCamPos.x, lambda, delta);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetCamPos.y, lambda, delta);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetCamPos.z, lambda, delta);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLookAt.x, lambda, delta);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLookAt.y, lambda, delta);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLookAt.z, lambda, delta);

          const distPos = camera.position.distanceTo(_targetCamPos);
          const distTgt = controls.target.distanceTo(_targetLookAt);
          if (distPos < 0.015 && distTgt < 0.015) {
            camera.position.copy(_targetCamPos);
            controls.target.copy(_targetLookAt);
            transitionActive = false;
          }
        }

        const dampingChanged = controls.update();
        updateWallCutaway();
        renderer.render(scene, camera);
        updateHotspotProjections();

        const keepAnimating =
          transitionActive || keyMoved || heldKeys.size > 0 || (controls.enableDamping && dampingChanged);

        const done = () => {
          renderBusy = false;
          if (renderDirty || keepAnimating) {
            requestRender();
          }
        };

        if (isSoftwareGl) {
          afterDraw(done);
        } else {
          done();
        }
      });
    };

    // Controls events
    const onControlsChange = () => {
      requestRender();
    };
    const onControlsStart = () => {
      transitionActive = false;
      onUserOrbitStartRef.current();
    };
    controls.addEventListener('change', onControlsChange);
    controls.addEventListener('start', onControlsStart);

    // Raycasting on click (strictly checking pointer drag threshold so orbits don't trigger clicks)
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(room.clickableMeshes, false);
      const visibleHit = hits.find((hit) => {
        let cur: THREE.Object3D | null = hit.object;
        while (cur) {
          if (!cur.visible) return false;
          cur = cur.parent;
        }
        return true;
      });
      if (visibleHit?.object.userData.hotspotId) {
        onSelectHotspotRef.current(visibleHit.object.userData.hotspotId);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // Keyboard WASD navigation
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (
        ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(
          e.code
        )
      ) {
        heldKeys.add(e.code);
        requestRender();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      heldKeys.delete(e.code);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    // Resize handling
    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', onResize);

    // WebGL context loss / restore safety
    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
      requestRender();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    sceneControllerRef.current = {
      setCameraGoal: (pos, target) => {
        _targetCamPos.set(...pos);
        _targetLookAt.set(...target);
        transitionActive = true;
        lastTime = performance.now();
        requestRender();
      },
      setLightingMood: (mood) => {
        if (mood === 'daylight') {
          scene.background = new THREE.Color(0x14171d);
          (scene.fog as THREE.FogExp2).color.setHex(0x14171d);
          sunKeyLight.color.setHex(0xfff1dc);
          sunKeyLight.intensity = 2.0;
          hemiLight.color.setHex(0xdbe8f8);
          hemiLight.groundColor.setHex(0x6b5644);
          hemiLight.intensity = 0.72;
          rimFillLight.intensity = 0.55;
          ceilingBulbLight.intensity = 1.05;
          room.ceilingLightEmissiveMat.emissiveIntensity = 0.35;
          room.windowGlassMat.emissive.setHex(0xdff0ff);
          room.windowGlassMat.emissiveIntensity = 0.45;
          room.doorGapGlowMat.opacity = 0.85;
          if (windowRectLight) {
            windowRectLight.color.setHex(0xeef6ff);
            windowRectLight.intensity = 4.2;
          }
          renderer.toneMappingExposure = 1.08;
        } else if (mood === 'overcast') {
          scene.background = new THREE.Color(0x171b22);
          (scene.fog as THREE.FogExp2).color.setHex(0x171b22);
          sunKeyLight.color.setHex(0xdfe8f2);
          sunKeyLight.intensity = 1.1;
          hemiLight.color.setHex(0xcfdce8);
          hemiLight.groundColor.setHex(0x5c534a);
          hemiLight.intensity = 0.88;
          rimFillLight.intensity = 0.65;
          ceilingBulbLight.intensity = 1.35;
          room.ceilingLightEmissiveMat.emissiveIntensity = 0.55;
          room.windowGlassMat.emissive.setHex(0xc9dae6);
          room.windowGlassMat.emissiveIntensity = 0.25;
          room.doorGapGlowMat.opacity = 0.55;
          if (windowRectLight) {
            windowRectLight.color.setHex(0xd6e4f0);
            windowRectLight.intensity = 2.8;
          }
          renderer.toneMappingExposure = 1.02;
        } else {
          // Night Bulb
          scene.background = new THREE.Color(0x0c0e13);
          (scene.fog as THREE.FogExp2).color.setHex(0x0c0e13);
          sunKeyLight.color.setHex(0x526a8f);
          sunKeyLight.intensity = 0.32;
          hemiLight.color.setHex(0x586882);
          hemiLight.groundColor.setHex(0x3a2f27);
          hemiLight.intensity = 0.42;
          rimFillLight.intensity = 0.25;
          ceilingBulbLight.color.setHex(0xffe7c2);
          ceilingBulbLight.intensity = 2.95;
          room.ceilingLightEmissiveMat.emissiveIntensity = 1.6;
          room.windowGlassMat.emissive.setHex(0x1c2838);
          room.windowGlassMat.emissiveIntensity = 0.12;
          room.doorGapGlowMat.opacity = 0.95;
          if (windowRectLight) {
            windowRectLight.color.setHex(0x385070);
            windowRectLight.intensity = 0.65;
          }
          renderer.toneMappingExposure = 1.04;
        }
        requestRender();
      },
      setMeasurementsVisible: (visible) => {
        room.measurementGroup.visible = visible;
        requestRender();
      },
      requestRender,
    };

    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      controls.removeEventListener('change', onControlsChange);
      controls.removeEventListener('start', onControlsStart);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);

      room.disposables.geometries.forEach((g) => g.dispose());
      room.disposables.materials.forEach((m) => m.dispose());
      textures.all.forEach((t) => t.dispose());
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneControllerRef.current = null;
    };
  }, []);

  // Sync camera preset changes
  useEffect(() => {
    if (!activePreset || !sceneControllerRef.current) return;
    const preset = CAMERA_PRESETS.find((p) => p.id === activePreset.id);
    if (preset) {
      sceneControllerRef.current.setCameraGoal(preset.position, preset.target);
    }
  }, [activePreset]);

  // Sync hotspot focus camera glide
  useEffect(() => {
    if (!selectedHotspotId || !sceneControllerRef.current) return;
    const hotspot = ROOM_HOTSPOTS.find((h) => h.id === selectedHotspotId);
    if (hotspot) {
      sceneControllerRef.current.setCameraGoal(hotspot.cameraPos, hotspot.cameraTarget);
    }
  }, [selectedHotspotId]);

  // Sync cutaway, lighting, measurements, and hotspots
  useEffect(() => {
    sceneControllerRef.current?.requestRender();
  }, [cutawayWalls, showHotspots]);

  useEffect(() => {
    sceneControllerRef.current?.setLightingMood(lightingMood);
  }, [lightingMood]);

  useEffect(() => {
    sceneControllerRef.current?.setMeasurementsVisible(showMeasurements);
  }, [showMeasurements]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#111317]">
      {/* Dedicated isolated WebGL canvas mount */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Optional projected 3D hotspot markers */}
      {showHotspots && !contextLost && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden z-10">
          {projectedPins.map((pin, idx) => {
            if (!pin.visible) return null;
            const isSelected = selectedHotspotId === pin.id;
            return (
              <button
                key={pin.id}
                type="button"
                onClick={() => onSelectHotspot(isSelected ? null : pin.id)}
                style={{
                  transform: `translate3d(${pin.x}px, ${pin.y}px, 0) translate(-50%, -50%)`,
                }}
                className={`pointer-events-auto absolute left-0 top-0 flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors duration-150 border whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#d99b4e] ${
                  isSelected
                    ? 'bg-[#d99b4e] text-[#141518] border-[#f0be7a] shadow-lg'
                    : 'bg-[#17191f]/90 text-stone-100 border-white/15 hover:bg-[#222630]'
                }`}
              >
                <span className="font-mono-tabular text-[11px] opacity-80">{idx + 1}</span>
                <span>{pin.title}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* WebGL context lost fallback */}
      {contextLost && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#141518] text-stone-200 p-6 text-center">
          <p className="text-base font-semibold">3D Graphics Context Paused</p>
          <p className="mt-1 text-sm text-stone-400">
            Waiting for the WebGL context to restore automatically.
          </p>
        </div>
      )}
    </div>
  );
}
