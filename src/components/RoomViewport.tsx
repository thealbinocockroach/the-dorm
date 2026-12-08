import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {
  CAMERA_PRESETS,
  EYE_HEIGHT,
  FIRST_PERSON_SPAWN,
  LightingMood,
  PovMode,
  ROOM_DIMENSIONS,
} from '../scene/roomData';
import { buildDormRoomScene } from '../scene/roomGeometry';
import { createRoomTextures } from '../scene/textures';

interface RoomViewportProps {
  povMode: PovMode;
  activePreset: { id: string; nonce: number } | null;
  cutawayWalls: boolean;
  lightingMood: LightingMood;
  showMeasurements: boolean;
  doorsCommand: { open: boolean; nonce: number };
  onDoorsStateChange: (anyOpen: boolean) => void;
  onUserCameraInput: () => void;
  recordingCommand: { action: 'start' | 'stop'; nonce: number };
  onRecordingStateChange: (recording: boolean) => void;
  onRecordingSecondsChange: (seconds: number) => void;
  onRecordingError: (message: string | null) => void;
}

// Reusable module-scope math helpers (zero per-frame allocations)
const _targetCamPos = new THREE.Vector3();
const _targetLookAt = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _lookDir = new THREE.Vector3();

const MAX_PITCH = THREE.MathUtils.degToRad(75);
const FP_FOV = 74;
const ORBIT_FOV = 52;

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


function clampWalkPosition(
  nx: number,
  nz: number,
  curX: number,
  entryDoorOpen: boolean
): [number, number] {
  const inDoorBand = entryDoorOpen && nz >= -0.82 && nz <= -0.2;

  let x = nx;
  let z = nz;

  if (curX > -1.66) {
    // Currently inside room or entering room threshold
    z = THREE.MathUtils.clamp(z, -2.54, 2.54);
    if (inDoorBand) {
      x = THREE.MathUtils.clamp(x, -3.0, 1.34);
    } else {
      x = THREE.MathUtils.clamp(x, -1.34, 1.34);
    }
  } else {
    // Currently in entrance corridor
    z = THREE.MathUtils.clamp(z, -1.24, 0.04);
    if (inDoorBand) {
      x = THREE.MathUtils.clamp(x, -3.0, 1.34);
    } else {
      x = THREE.MathUtils.clamp(x, -3.0, -1.94);
    }
  }

  // Prevent clipping sideways into door jambs while passing through threshold
  if (x > -1.94 && x < -1.34) {
    z = THREE.MathUtils.clamp(z, -0.82, -0.2);
  }

  return [x, z];
}

function isInsideWalkableFloor(x: number, z: number): boolean {
  const inRoom = x >= -1.45 && x <= 1.45 && z >= -2.62 && z <= 2.62;
  const inExterior = x >= -3.1 && x <= -1.85 && z >= -1.38 && z <= 0.12;
  return inRoom || inExterior;
}

function computeYawPitchFromPoints(
  pos: [number, number, number],
  target: [number, number, number]
): { yaw: number; pitch: number } {
  _lookDir.set(target[0] - pos[0], target[1] - pos[1], target[2] - pos[2]);
  if (_lookDir.lengthSq() < 1e-6) {
    return { yaw: 0, pitch: 0 };
  }
  _lookDir.normalize();
  const yaw = Math.atan2(-_lookDir.x, -_lookDir.z);
  const pitch = THREE.MathUtils.clamp(Math.asin(THREE.MathUtils.clamp(_lookDir.y, -1, 1)), -MAX_PITCH, MAX_PITCH);
  return { yaw, pitch };
}

function pickSupportedRecorderMime(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = [
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
    'video/mp4',
  ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) return mime;
  }
  return '';
}

export function RoomViewport({
  povMode,
  activePreset,
  cutawayWalls,
  lightingMood,
  showMeasurements,
  doorsCommand,
  onDoorsStateChange,
  onUserCameraInput,
  recordingCommand,
  onRecordingStateChange,
  onRecordingSecondsChange,
  onRecordingError,
}: RoomViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  // Mutable refs for React -> Three.js synchronization without re-mounting WebGL
  const povModeRef = useRef<PovMode>(povMode);
  const cutawayRef = useRef(cutawayWalls);
  const onDoorsStateChangeRef = useRef(onDoorsStateChange);
  const onUserCameraInputRef = useRef(onUserCameraInput);
  const onRecordingStateChangeRef = useRef(onRecordingStateChange);
  const onRecordingSecondsChangeRef = useRef(onRecordingSecondsChange);
  const onRecordingErrorRef = useRef(onRecordingError);

  povModeRef.current = povMode;
  cutawayRef.current = cutawayWalls;
  onDoorsStateChangeRef.current = onDoorsStateChange;
  onUserCameraInputRef.current = onUserCameraInput;
  onRecordingStateChangeRef.current = onRecordingStateChange;
  onRecordingSecondsChangeRef.current = onRecordingSecondsChange;
  onRecordingErrorRef.current = onRecordingError;

  const sceneControllerRef = useRef<{
    setCameraGoal: (
      pos: [number, number, number],
      target: [number, number, number],
      goalMode: PovMode
    ) => void;
    setPovMode: (mode: PovMode) => void;
    setLightingMood: (mood: LightingMood) => void;
    setMeasurementsVisible: (visible: boolean) => void;
    setAllDoorsOpen: (open: boolean) => void;
    startRecording: () => void;
    stopRecording: () => void;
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
      preserveDrawingBuffer: true,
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
    scene.background = new THREE.Color(0x14171d);
    scene.fog = new THREE.FogExp2(0x14171d, 0.015);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.44;
    pmremGenerator.dispose();

    const initialFov = povModeRef.current === 'firstperson' ? FP_FOV : ORBIT_FOV;
    const camera = new THREE.PerspectiveCamera(initialFov, width / height, 0.08, 90);
    camera.rotation.order = 'YXZ';

    const initialSpawn = FIRST_PERSON_SPAWN;
    camera.position.set(...initialSpawn.position);
    const initialAngles = computeYawPitchFromPoints(initialSpawn.position, initialSpawn.target);
    let fpYaw = initialAngles.yaw;
    let fpPitch = initialAngles.pitch;
    let targetFpYaw = fpYaw;
    let targetFpPitch = fpPitch;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...initialSpawn.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 0.55;
    controls.maxDistance = 18.0;
    controls.maxPolarAngle = Math.PI * 0.54;
    controls.enabled = povModeRef.current === 'orbit';

    if (povModeRef.current === 'firstperson') {
      camera.rotation.set(fpPitch, fpYaw, 0, 'YXZ');
    } else {
      controls.update();
    }

    // Build textures and room geometry
    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const textures = createRoomTextures(maxAnisotropy);
    const room = buildDormRoomScene(textures, isSoftwareGl);
    scene.add(room.root);

    // Warm/cool 3-point + Window Softbox + Interior Ceiling Bulb + Exterior Corridor Fill
    const hemiLight = new THREE.HemisphereLight(0xdbe8f8, 0x6b5644, 0.78);
    scene.add(hemiLight);

    const sunKeyLight = new THREE.DirectionalLight(0xfff1dc, 2.05);
    sunKeyLight.position.set(-6.8, 5.8, 4.2);
    sunKeyLight.target.position.set(-0.6, 0.6, 0.4);
    scene.add(sunKeyLight.target);
    sunKeyLight.castShadow = true;
    sunKeyLight.shadow.mapSize.set(1024, 1024);
    sunKeyLight.shadow.camera.near = 0.5;
    sunKeyLight.shadow.camera.far = 20;
    sunKeyLight.shadow.camera.left = -5.2;
    sunKeyLight.shadow.camera.right = 5.2;
    sunKeyLight.shadow.camera.top = 5.2;
    sunKeyLight.shadow.camera.bottom = -5.2;
    sunKeyLight.shadow.bias = -0.0005;
    sunKeyLight.shadow.normalBias = 0.02;
    scene.add(sunKeyLight);

    const rimFillLight = new THREE.DirectionalLight(0xb8cee8, 0.58);
    rimFillLight.position.set(4.5, 3.2, -3.5);
    scene.add(rimFillLight);

    const ceilingBulbLight = new THREE.PointLight(0xffedd2, 1.05, 8.5, 1.6);
    ceilingBulbLight.position.set(0.05, 2.52, -0.22);
    scene.add(ceilingBulbLight);

    const corridorFillLight = new THREE.PointLight(0xfff2dc, 0.55, 6.5, 1.5);
    corridorFillLight.position.set(-2.48, 2.48, -0.52);
    scene.add(corridorFillLight);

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

    // State for transitions, doors, keyboard navigation, video recording, and rendering loop
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let transitionActive = false;
    let entryDoorGoalOpen = false;
    const lockerDoorsGoalOpen: boolean[] = room.doorPivots.lockers.map(() => false);
    const hasAnyDoorOpen = () => entryDoorGoalOpen || lockerDoorsGoalOpen.some(Boolean);
    let lastTime = performance.now();
    const heldKeys = new Set<string>();
    let disposed = false;

    // First-person drag-to-look state
    let fpDragging = false;
    let fpPointerId = -1;
    let prevPointerX = 0;
    let prevPointerY = 0;

    // Video recording state
    let mediaRecorder: MediaRecorder | null = null;
    let recordedStream: MediaStream | null = null;
    let recordedChunks: Blob[] = [];
    let recordingActive = false;
    let recordingTimerId = 0;
    let recordingStartMs = 0;

    const cleanupStreamTracks = () => {
      if (recordedStream) {
        recordedStream.getTracks().forEach((track) => track.stop());
        recordedStream = null;
      }
      if (recordingTimerId) {
        window.clearInterval(recordingTimerId);
        recordingTimerId = 0;
      }
    };

    const updateWallCutaway = () => {
      if (povModeRef.current === 'firstperson') {
        room.wallGroups.front.visible = true;
        room.wallGroups.back.visible = true;
        room.wallGroups.right.visible = true;
        room.wallGroups.left.visible = true;
        room.wallGroups.ceiling.visible = true;
        room.wallGroups.exteriorCeiling.visible = true;
        room.wallGroups.exteriorCorridorWall.visible = true;
        return;
      }

      const halfW = ROOM_DIMENSIONS.width / 2;
      const halfL = ROOM_DIMENSIONS.length / 2;
      const H = ROOM_DIMENSIONS.height;
      const cut = cutawayRef.current;

      const isHighDollhouseAngle = camera.position.y >= H - 0.14;
      const isOutsideEyeLevel = camera.position.x <= -halfW - 0.18 && !isHighDollhouseAngle;

      room.wallGroups.front.visible = !cut || camera.position.z < halfL - 0.12;
      room.wallGroups.back.visible = !cut || camera.position.z > -halfL + 0.12;
      room.wallGroups.right.visible = !cut || camera.position.x < halfW - 0.12;
      room.wallGroups.left.visible = !cut || isOutsideEyeLevel || camera.position.x > -halfW + 0.12;
      room.wallGroups.ceiling.visible = !cut || !isHighDollhouseAngle;
      room.wallGroups.exteriorCeiling.visible = !cut || !isHighDollhouseAngle;
      room.wallGroups.exteriorCorridorWall.visible =
        !cut ||
        !(
          camera.position.x < -3.38 &&
          camera.position.z > -1.55 &&
          camera.position.z < 0.45
        );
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
      const isFirstPerson = povModeRef.current === 'firstperson';
      const speed = (isFirstPerson ? 1.85 : 2.1) * delta;

      if (isFirstPerson) {
        _forward.set(-Math.sin(fpYaw), 0, -Math.cos(fpYaw)).normalize();
      } else {
        camera.getWorldDirection(_forward);
        _forward.y = 0;
        if (_forward.lengthSq() > 0.0001) _forward.normalize();
      }
      _right.crossVectors(_forward, _up).normalize();

      let dx = 0;
      let dz = 0;
      let moved = false;

      if (heldKeys.has('KeyW') || heldKeys.has('ArrowUp')) {
        dx += _forward.x * speed;
        dz += _forward.z * speed;
        moved = true;
      }
      if (heldKeys.has('KeyS') || heldKeys.has('ArrowDown')) {
        dx -= _forward.x * speed;
        dz -= _forward.z * speed;
        moved = true;
      }
      if (heldKeys.has('KeyD') || heldKeys.has('ArrowRight')) {
        dx += _right.x * speed;
        dz += _right.z * speed;
        moved = true;
      }
      if (heldKeys.has('KeyA') || heldKeys.has('ArrowLeft')) {
        dx -= _right.x * speed;
        dz -= _right.z * speed;
        moved = true;
      }

      if (isFirstPerson) {
        if (moved) {
          const [clampedX, clampedZ] = clampWalkPosition(
            camera.position.x + dx,
            camera.position.z + dz,
            camera.position.x,
            entryDoorGoalOpen
          );
          camera.position.x = clampedX;
          camera.position.z = clampedZ;
        }
      } else {
        if (moved) {
          camera.position.x += dx;
          camera.position.z += dz;
          controls.target.x += dx;
          controls.target.z += dz;
        }
        if (heldKeys.has('KeyE')) {
          camera.position.y = Math.min(5.8, camera.position.y + speed * 0.7);
          moved = true;
        }
        if (heldKeys.has('KeyQ')) {
          camera.position.y = Math.max(0.55, camera.position.y - speed * 0.7);
          moved = true;
        }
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
        const isFirstPerson = povModeRef.current === 'firstperson';

        if (transitionActive) {
          const lambda = 7.5;
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetCamPos.x, lambda, delta);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetCamPos.y, lambda, delta);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetCamPos.z, lambda, delta);

          if (isFirstPerson) {
            fpYaw = THREE.MathUtils.damp(fpYaw, targetFpYaw, lambda, delta);
            fpPitch = THREE.MathUtils.damp(fpPitch, targetFpPitch, lambda, delta);
            camera.rotation.set(fpPitch, fpYaw, 0, 'YXZ');

            const distPos = camera.position.distanceTo(_targetCamPos);
            const angDiff = Math.abs(fpYaw - targetFpYaw) + Math.abs(fpPitch - targetFpPitch);
            if (distPos < 0.015 && angDiff < 0.01) {
              camera.position.copy(_targetCamPos);
              fpYaw = targetFpYaw;
              fpPitch = targetFpPitch;
              camera.rotation.set(fpPitch, fpYaw, 0, 'YXZ');
              transitionActive = false;
            }
          } else {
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
        } else if (isFirstPerson) {
          // Ground-locked eye height damping
          const targetEyeY = EYE_HEIGHT;
          if (Math.abs(camera.position.y - targetEyeY) > 0.001) {
            camera.position.y = THREE.MathUtils.damp(camera.position.y, targetEyeY, 12, delta);
          } else {
            camera.position.y = targetEyeY;
          }
          camera.rotation.set(fpPitch, fpYaw, 0, 'YXZ');
        }

        let doorAnimating = false;
        const entryTarget = entryDoorGoalOpen ? 1.42 : 0;
        if (Math.abs(room.doorPivots.entry.rotation.y - entryTarget) > 0.003) {
          room.doorPivots.entry.rotation.y = THREE.MathUtils.damp(
            room.doorPivots.entry.rotation.y,
            entryTarget,
            7.5,
            delta
          );
          doorAnimating = true;
        } else {
          room.doorPivots.entry.rotation.y = entryTarget;
        }

        for (let i = 0; i < room.doorPivots.lockers.length; i++) {
          const item = room.doorPivots.lockers[i];
          const target = lockerDoorsGoalOpen[i] ? item.maxAngle : 0;
          if (Math.abs(item.pivot.rotation.y - target) > 0.003) {
            item.pivot.rotation.y = THREE.MathUtils.damp(item.pivot.rotation.y, target, 7.5, delta);
            doorAnimating = true;
          } else {
            item.pivot.rotation.y = target;
          }
        }

        const targetFov = isFirstPerson ? FP_FOV : ORBIT_FOV;
        let fovSettling = false;
        if (Math.abs(camera.fov - targetFov) > 0.05) {
          camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 7.5, delta);
          camera.updateProjectionMatrix();
          fovSettling = true;
        } else if (camera.fov !== targetFov) {
          camera.fov = targetFov;
          camera.updateProjectionMatrix();
        }

        const dampingChanged = !isFirstPerson && controls.enabled ? controls.update() : false;
        const eyeHeightSettling =
          isFirstPerson &&
          Math.abs(camera.position.y - EYE_HEIGHT) > 0.002;

        updateWallCutaway();
        renderer.render(scene, camera);

        const keepAnimating =
          transitionActive ||
          doorAnimating ||
          fovSettling ||
          keyMoved ||
          eyeHeightSettling ||
          recordingActive ||
          heldKeys.size > 0 ||
          (!isFirstPerson && controls.enableDamping && dampingChanged);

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

    // OrbitControls events
    const onControlsChange = () => {
      if (povModeRef.current === 'orbit') {
        requestRender();
      }
    };
    const onControlsStart = () => {
      if (povModeRef.current === 'orbit') {
        transitionActive = false;
        onUserCameraInputRef.current();
      }
    };
    controls.addEventListener('change', onControlsChange);
    controls.addEventListener('start', onControlsStart);

    // Raycasting on click + First-person drag-to-look
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
      if (povModeRef.current === 'firstperson' && e.button === 0) {
        fpDragging = true;
        fpPointerId = e.pointerId;
        prevPointerX = e.clientX;
        prevPointerY = e.clientY;
        try {
          renderer.domElement.setPointerCapture(e.pointerId);
        } catch {
          // ignore if capture unavailable
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!fpDragging || povModeRef.current !== 'firstperson' || e.pointerId !== fpPointerId) {
        return;
      }
      const dx = e.clientX - prevPointerX;
      const dy = e.clientY - prevPointerY;
      prevPointerX = e.clientX;
      prevPointerY = e.clientY;

      if (Math.abs(dx) + Math.abs(dy) > 0) {
        transitionActive = false;
        const sensitivity = 0.0036;
        fpYaw -= dx * sensitivity;
        fpPitch = THREE.MathUtils.clamp(fpPitch - dy * sensitivity, -MAX_PITCH, MAX_PITCH);
        targetFpYaw = fpYaw;
        targetFpPitch = fpPitch;
        onUserCameraInputRef.current();
        requestRender();
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (fpDragging && e.pointerId === fpPointerId) {
        fpDragging = false;
        fpPointerId = -1;
        try {
          renderer.domElement.releasePointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      }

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
      if (visibleHit?.object.userData.doorToggle === 'entry') {
        entryDoorGoalOpen = !entryDoorGoalOpen;
        lastTime = performance.now();
        requestRender();
        onDoorsStateChangeRef.current(hasAnyDoorOpen());
      } else if (visibleHit?.object.userData.doorToggle === 'locker') {
        const idx = visibleHit.object.userData.lockerIndex as number | undefined;
        if (typeof idx === 'number' && idx >= 0 && idx < lockerDoorsGoalOpen.length) {
          lockerDoorsGoalOpen[idx] = !lockerDoorsGoalOpen[idx];
          lastTime = performance.now();
          requestRender();
          onDoorsStateChangeRef.current(hasAnyDoorOpen());
        }
      }
    };

    const onPointerCancel = (e: PointerEvent) => {
      if (fpDragging && e.pointerId === fpPointerId) {
        fpDragging = false;
        fpPointerId = -1;
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointercancel', onPointerCancel);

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

    const stopRecordingInternal = () => {
      if (mediaRecorder && mediaRecorder.state !== 'inactive') {
        mediaRecorder.stop();
      } else {
        recordingActive = false;
        cleanupStreamTracks();
        onRecordingStateChangeRef.current(false);
      }
    };

    const startRecordingInternal = () => {
      if (recordingActive) return;
      const canvas = renderer.domElement as HTMLCanvasElement & {
        captureStream?: (fps?: number) => MediaStream;
      };
      if (typeof canvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
        onRecordingErrorRef.current(
          'Video recording is not supported in this browser environment.'
        );
        return;
      }

      try {
        const fps = isSoftwareGl ? 24 : 30;
        const stream = canvas.captureStream(fps);
        const mimeType = pickSupportedRecorderMime();
        let recorder: MediaRecorder;
        if (mimeType) {
          try {
            recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 6_000_000 });
          } catch {
            recorder = new MediaRecorder(stream);
          }
        } else {
          recorder = new MediaRecorder(stream);
        }

        recordedStream = stream;
        mediaRecorder = recorder;
        recordedChunks = [];
        recordingActive = true;
        recordingStartMs = performance.now();

        onRecordingErrorRef.current(null);
        onRecordingSecondsChangeRef.current(0);
        onRecordingStateChangeRef.current(true);

        recorder.ondataavailable = (ev: BlobEvent) => {
          if (ev.data && ev.data.size > 0) {
            recordedChunks.push(ev.data);
          }
        };

        recorder.onerror = () => {
          recordingActive = false;
          cleanupStreamTracks();
          onRecordingStateChangeRef.current(false);
          onRecordingErrorRef.current('Recording stopped due to an encoder error.');
        };

        recorder.onstop = () => {
          recordingActive = false;
          cleanupStreamTracks();
          onRecordingStateChangeRef.current(false);
          onRecordingSecondsChangeRef.current(0);

          if (!disposed && recordedChunks.length > 0) {
            const outMime = recorder.mimeType || mimeType || 'video/webm';
            const ext = outMime.includes('mp4') ? 'mp4' : 'webm';
            const blob = new Blob(recordedChunks, { type: outMime });
            const url = URL.createObjectURL(blob);
            const anchor = document.createElement('a');
            anchor.href = url;
            anchor.download = `dorm-room-3d-${new Date().toISOString().replace(/[:.]/g, '-')}.${ext}`;
            document.body.appendChild(anchor);
            anchor.click();
            document.body.removeChild(anchor);
            window.setTimeout(() => URL.revokeObjectURL(url), 4000);
          }
          recordedChunks = [];
          mediaRecorder = null;
        };

        recorder.start(250);
        recordingTimerId = window.setInterval(() => {
          const secs = Math.floor((performance.now() - recordingStartMs) / 1000);
          onRecordingSecondsChangeRef.current(secs);
        }, 250);

        lastTime = performance.now();
        requestRender();
      } catch {
        recordingActive = false;
        cleanupStreamTracks();
        onRecordingStateChangeRef.current(false);
        onRecordingErrorRef.current('Unable to start canvas video recording.');
      }
    };

    sceneControllerRef.current = {
      setCameraGoal: (pos, target, goalMode) => {
        _targetCamPos.set(...pos);
        _targetLookAt.set(...target);
        if (goalMode === 'firstperson') {
          controls.enabled = false;
          const angles = computeYawPitchFromPoints(pos, target);
          targetFpYaw = angles.yaw;
          // Shortest angular path around Y
          while (targetFpYaw - fpYaw > Math.PI) targetFpYaw -= Math.PI * 2;
          while (targetFpYaw - fpYaw < -Math.PI) targetFpYaw += Math.PI * 2;
          targetFpPitch = angles.pitch;
        } else {
          controls.enabled = true;
        }
        transitionActive = true;
        lastTime = performance.now();
        requestRender();
      },
      setPovMode: (mode) => {
        if (mode === 'firstperson') {
          controls.enabled = false;
          // Extract current camera look angles before clamping/gliding down to floor
          camera.getWorldDirection(_lookDir);
          fpYaw = Math.atan2(-_lookDir.x, -_lookDir.z);
          fpPitch = THREE.MathUtils.clamp(
            Math.asin(THREE.MathUtils.clamp(_lookDir.y, -1, 1)),
            -MAX_PITCH,
            MAX_PITCH
          );

          if (isInsideWalkableFloor(camera.position.x, camera.position.z) && camera.position.y < 2.65) {
            // Smoothly step down onto floor at current location
            targetFpYaw = fpYaw;
            targetFpPitch = THREE.MathUtils.clamp(fpPitch, -0.45, 0.45);
            const [cx, cz] = clampWalkPosition(
              camera.position.x,
              camera.position.z,
              camera.position.x,
              entryDoorGoalOpen
            );
            _targetCamPos.set(cx, EYE_HEIGHT, cz);
            transitionActive = true;
          } else {
            // Return smoothly from aerial orbit view to inside the room at eye level
            _targetCamPos.set(...FIRST_PERSON_SPAWN.position);
            const angles = computeYawPitchFromPoints(
              FIRST_PERSON_SPAWN.position,
              FIRST_PERSON_SPAWN.target
            );
            targetFpYaw = angles.yaw;
            while (targetFpYaw - fpYaw > Math.PI) targetFpYaw -= Math.PI * 2;
            while (targetFpYaw - fpYaw < -Math.PI) targetFpYaw += Math.PI * 2;
            targetFpPitch = angles.pitch;
            transitionActive = true;
          }
        } else {
          // Switching to orbit: place orbit target 2.2m ahead along current first-person view
          _forward.set(-Math.sin(fpYaw), Math.sin(fpPitch) * 0.4, -Math.cos(fpYaw)).normalize();
          controls.target.copy(camera.position).addScaledVector(_forward, 2.2);
          controls.enabled = true;
          controls.update();
          transitionActive = false;
        }
        lastTime = performance.now();
        requestRender();
      },
      setLightingMood: (mood) => {
        if (mood === 'daylight') {
          scene.background = new THREE.Color(0x14171d);
          (scene.fog as THREE.FogExp2).color.setHex(0x14171d);
          (scene.fog as THREE.FogExp2).density = 0.015;
          sunKeyLight.color.setHex(0xfff1dc);
          sunKeyLight.intensity = 2.05;
          hemiLight.color.setHex(0xdbe8f8);
          hemiLight.groundColor.setHex(0x6b5644);
          hemiLight.intensity = 0.78;
          rimFillLight.intensity = 0.58;
          ceilingBulbLight.intensity = 1.05;
          corridorFillLight.intensity = 0.55;
          room.ceilingLightEmissiveMat.emissiveIntensity = 0.35;
          room.windowGlassMat.emissive.setHex(0x9ec4de);
          room.windowGlassMat.emissiveIntensity = 0.05;
          room.doorGapGlowMat.opacity = 0.85;
          if (windowRectLight) {
            windowRectLight.color.setHex(0xeef6ff);
            windowRectLight.intensity = 4.2;
          }
          renderer.toneMappingExposure = 1.04;
        } else if (mood === 'overcast') {
          scene.background = new THREE.Color(0x191d24);
          (scene.fog as THREE.FogExp2).color.setHex(0x191d24);
          (scene.fog as THREE.FogExp2).density = 0.017;
          sunKeyLight.color.setHex(0xdfe8f2);
          sunKeyLight.intensity = 1.15;
          hemiLight.color.setHex(0xcfdce8);
          hemiLight.groundColor.setHex(0x5c534a);
          hemiLight.intensity = 0.88;
          rimFillLight.intensity = 0.65;
          ceilingBulbLight.intensity = 1.35;
          corridorFillLight.intensity = 0.65;
          room.ceilingLightEmissiveMat.emissiveIntensity = 0.55;
          room.windowGlassMat.emissive.setHex(0x9cb3c4);
          room.windowGlassMat.emissiveIntensity = 0.04;
          room.doorGapGlowMat.opacity = 0.55;
          if (windowRectLight) {
            windowRectLight.color.setHex(0xd6e4f0);
            windowRectLight.intensity = 2.8;
          }
          renderer.toneMappingExposure = 1.0;
        } else {
          // Night Bulb
          scene.background = new THREE.Color(0x0c0e13);
          (scene.fog as THREE.FogExp2).color.setHex(0x0c0e13);
          (scene.fog as THREE.FogExp2).density = 0.021;
          sunKeyLight.color.setHex(0x526a8f);
          sunKeyLight.intensity = 0.34;
          hemiLight.color.setHex(0x586882);
          hemiLight.groundColor.setHex(0x3a2f27);
          hemiLight.intensity = 0.42;
          rimFillLight.intensity = 0.25;
          ceilingBulbLight.color.setHex(0xffe7c2);
          ceilingBulbLight.intensity = 2.95;
          corridorFillLight.intensity = 1.25;
          room.ceilingLightEmissiveMat.emissiveIntensity = 1.6;
          room.windowGlassMat.emissive.setHex(0x1c2838);
          room.windowGlassMat.emissiveIntensity = 0.02;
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
      setAllDoorsOpen: (open) => {
        entryDoorGoalOpen = open;
        lockerDoorsGoalOpen.fill(open);
        lastTime = performance.now();
        requestRender();
      },
      startRecording: startRecordingInternal,
      stopRecording: stopRecordingInternal,
      requestRender,
    };

    requestRender();

    return () => {
      disposed = true;
      if (mediaRecorder && mediaRecorder.state !== 'inactive') {
        try {
          mediaRecorder.stop();
        } catch {
          // ignore
        }
      }
      cleanupStreamTracks();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      controls.removeEventListener('change', onControlsChange);
      controls.removeEventListener('start', onControlsStart);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointercancel', onPointerCancel);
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
      sceneControllerRef.current.setCameraGoal(
        preset.position,
        preset.target,
        preset.eyeLevel ? 'firstperson' : 'orbit'
      );
    }
  }, [activePreset]);

  // Sync manual POV mode toggles (only when no preset triggered the change)
  const prevPovRef = useRef<PovMode>(povMode);
  useEffect(() => {
    if (prevPovRef.current === povMode) return;
    prevPovRef.current = povMode;
    if (!activePreset && sceneControllerRef.current) {
      sceneControllerRef.current.setPovMode(povMode);
    }
  }, [povMode, activePreset]);

  // Sync cutaway walls
  useEffect(() => {
    sceneControllerRef.current?.requestRender();
  }, [cutawayWalls]);

  useEffect(() => {
    sceneControllerRef.current?.setLightingMood(lightingMood);
  }, [lightingMood]);

  useEffect(() => {
    sceneControllerRef.current?.setMeasurementsVisible(showMeasurements);
  }, [showMeasurements]);

  useEffect(() => {
    if (doorsCommand.nonce === 0) return;
    sceneControllerRef.current?.setAllDoorsOpen(doorsCommand.open);
  }, [doorsCommand]);

  useEffect(() => {
    if (recordingCommand.nonce === 0 || !sceneControllerRef.current) return;
    if (recordingCommand.action === 'start') {
      sceneControllerRef.current.startRecording();
    } else {
      sceneControllerRef.current.stopRecording();
    }
  }, [recordingCommand]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#111317]">
      {/* Dedicated isolated WebGL canvas mount */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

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
