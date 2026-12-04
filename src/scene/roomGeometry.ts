import * as THREE from 'three';
import { ROOM_DIMENSIONS } from './roomData';
import { RoomTextureSet } from './textures';

export interface BuiltRoomScene {
  root: THREE.Group;
  wallGroups: {
    front: THREE.Group;
    back: THREE.Group;
    left: THREE.Group;
    right: THREE.Group;
    ceiling: THREE.Group;
    exteriorCorridorWall: THREE.Group;
    exteriorCeiling: THREE.Group;
  };
  clickableMeshes: THREE.Object3D[];
  doorPivots: {
    entry: THREE.Group;
    lockers: { pivot: THREE.Group; maxAngle: number }[];
  };
  measurementGroup: THREE.Group;
  disposables: {
    geometries: THREE.BufferGeometry[];
    materials: THREE.Material[];
  };
  ceilingLightEmissiveMat: THREE.MeshStandardMaterial;
  windowGlassMat: THREE.MeshPhysicalMaterial;
  doorGapGlowMat: THREE.MeshBasicMaterial;
}

export function buildDormRoomScene(
  textures: RoomTextureSet,
  isSoftwareGl: boolean
): BuiltRoomScene {
  const { width: W, length: L, height: H, wallThickness: T } = ROOM_DIMENSIONS;
  const halfW = W / 2;
  const halfL = L / 2;

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const clickableMeshes: THREE.Object3D[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const lockerDoorPivots: { pivot: THREE.Group; maxAngle: number }[] = [];

  const tagDoorToggle = (obj: THREE.Object3D, doorToggle: 'entry' | 'lockers') => {
    obj.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.layers.enable(1);
        child.userData.doorToggle = doorToggle;
        if (!clickableMeshes.includes(child)) {
          clickableMeshes.push(child);
        }
      }
    });
  };

  const addContactShadow = (parent: THREE.Group, w: number, d: number, x = 0, z = 0) => {
    const mat = trackMat(
      new THREE.MeshBasicMaterial({
        map: textures.contactShadow,
        transparent: true,
        opacity: 0.48,
        depthWrite: false,
      })
    );
    const plane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, d)), mat);
    plane.rotation.x = -Math.PI / 2;
    plane.position.set(x, 0.004, z);
    parent.add(plane);
  };

  const root = new THREE.Group();

  // Shared calibrated PBR materials
  const plasterMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.plasterBase,
      roughness: 0.9,
      metalness: 0.0,
    })
  );
  const rightWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.rightWallGraffiti,
      roughness: 0.88,
      metalness: 0.0,
    })
  );
  const floorMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.concreteFloor,
      roughness: 0.84,
      metalness: 0.04,
    })
  );
  const ceilingMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.ceilingPanels,
      roughness: 0.92,
      metalness: 0.0,
    })
  );
  const beamMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe3e4e2,
      roughness: 0.86,
      metalness: 0.0,
    })
  );
  const darkSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.darkSteel,
      roughness: 0.44,
      metalness: 0.72,
    })
  );
  const frameBlackMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1c1d20,
      roughness: 0.38,
      metalness: 0.75,
    })
  );
  const tealLockerMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.tealMetal,
      roughness: 0.36,
      metalness: 0.55,
    })
  );
  const dustyTopMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x626761,
      roughness: 0.78,
      metalness: 0.25,
    })
  );
  const woodDeskMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.woodDesk,
      roughness: 0.56,
      metalness: 0.05,
    })
  );
  const woodDeskStainedMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.woodDeskStained,
      roughness: 0.58,
      metalness: 0.05,
    })
  );
  const chairWoodMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb9773b,
      roughness: 0.62,
      metalness: 0.04,
    })
  );
  const wornChairSeatMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9c8870,
      roughness: 0.75,
      metalness: 0.02,
    })
  );
  const ethioFoamMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.ethioFoamMattress,
      bumpMap: textures.fabricCreaseBump,
      bumpScale: 0.014,
      roughness: 0.92,
      metalness: 0.0,
    })
  );
  const pinkSheetMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.pinkFloralSheet,
      bumpMap: textures.fabricCreaseBump,
      bumpScale: 0.013,
      roughness: 0.94,
      metalness: 0.0,
    })
  );
  const turquoiseBlanketMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.turquoiseBlanket,
      bumpMap: textures.fabricCreaseBump,
      bumpScale: 0.018,
      roughness: 0.95,
      metalness: 0.0,
    })
  );
  const yellowDamaskMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.yellowOchreDamask,
      bumpMap: textures.fabricCreaseBump,
      bumpScale: 0.014,
      roughness: 0.92,
      metalness: 0.0,
    })
  );
  const windowGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: textures.frostedGlass,
      color: 0xdbeaf4,
      roughness: 0.14,
      metalness: 0.0,
      transparent: true,
      opacity: 0.22,
      emissive: 0x9ec4de,
      emissiveIntensity: 0.05,
      ior: 1.5,
      reflectivity: 0.6,
      clearcoat: 0.75,
      clearcoatRoughness: 0.12,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const ceilingLightEmissiveMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf8f9fa,
      emissive: 0xfff5e4,
      emissiveIntensity: 0.4,
      roughness: 0.25,
    })
  );
  const doorGapGlowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xeaf4ff,
      transparent: true,
      opacity: 0.85,
    })
  );

  // =========================================================
  // 1. FLOOR SLAB
  // =========================================================
  const floorGroup = new THREE.Group();
  const floorSlab = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(W + T * 2, 0.1, L + T * 2)),
    floorMat
  );
  floorSlab.position.set(0, -0.05, 0);
  floorSlab.receiveShadow = true;
  floorGroup.add(floorSlab);
  root.add(floorGroup);

  // =========================================================
  // 2. WALLS & CEILING (Grouped per face for Dollhouse Cutaway)
  // =========================================================
  const wallGroups = {
    front: new THREE.Group(),
    back: new THREE.Group(),
    left: new THREE.Group(),
    right: new THREE.Group(),
    ceiling: new THREE.Group(),
    exteriorCorridorWall: new THREE.Group(),
    exteriorCeiling: new THREE.Group(),
  };

  // Back wall (-Z = -halfL)
  const backWallMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(W + T * 2, H, T)),
    plasterMat
  );
  backWallMesh.position.set(0, H / 2, -halfL - T / 2);
  backWallMesh.receiveShadow = true;
  backWallMesh.castShadow = true;
  wallGroups.back.add(backWallMesh);

  // Wall outlet between the 2 back chairs
  const outletMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xebe6dc, roughness: 0.45 }));
  const backOutlet = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.038, 0.038, 0.02, 16)), outletMat);
  backOutlet.rotation.x = Math.PI / 2;
  backOutlet.position.set(-0.56, 0.68, -halfL + 0.01);
  wallGroups.back.add(backOutlet);

  // Front wall (+Z = +halfL)
  const frontWallMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(W + T * 2, H, T)),
    plasterMat
  );
  frontWallMesh.position.set(0, H / 2, halfL + T / 2);
  frontWallMesh.receiveShadow = true;
  frontWallMesh.castShadow = true;
  wallGroups.front.add(frontWallMesh);

  const frontWallDecalMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.frontWallDecal,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const frontWallDecalMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(2.2, 1.3)),
    frontWallDecalMat
  );
  frontWallDecalMesh.rotation.y = Math.PI;
  frontWallDecalMesh.position.set(0.4, 2.02, halfL - 0.004);
  wallGroups.front.add(frontWallDecalMesh);

  // Wall outlet behind lower bunk #1 with black phone charger plugged in
  const frontOutlet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.08, 0.02)), outletMat);
  frontOutlet.position.set(0.32, 0.62, halfL - 0.01);
  wallGroups.front.add(frontOutlet);
  const chargerBrick = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.036, 0.045, 0.045)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x16171a, roughness: 0.4 }))
  );
  chargerBrick.position.set(0.32, 0.62, halfL - 0.038);
  wallGroups.front.add(chargerBrick);

  // Right wall (+X = +halfW) with authentic sketches texture
  const rightWallMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(T, H, L)),
    rightWallMat
  );
  rightWallMesh.position.set(halfW + T / 2, H / 2, 0);
  rightWallMesh.receiveShadow = true;
  rightWallMesh.castShadow = true;
  wallGroups.right.add(rightWallMesh);

  // Left wall (-X = -halfW) built via ExtrudeGeometry with real Window + Door/Transom holes
  // Shape local coords: x = Z_world (-halfL .. +halfL), y = Y_world (0 .. H)
  const leftWallShape = new THREE.Shape();
  leftWallShape.moveTo(-halfL, 0);
  leftWallShape.lineTo(halfL, 0);
  leftWallShape.lineTo(halfL, H);
  leftWallShape.lineTo(-halfL, H);
  leftWallShape.closePath();

  // Window hole: z in [0.85, 2.13], y in [0.86, 2.24]
  const winHole = new THREE.Path();
  winHole.moveTo(0.85, 0.86);
  winHole.lineTo(2.13, 0.86);
  winHole.lineTo(2.13, 2.24);
  winHole.lineTo(0.85, 2.24);
  winHole.closePath();
  leftWallShape.holes.push(winHole);

  // Door + transom hole: z in [-0.96, -0.06], y in [0, 2.62]
  const doorHole = new THREE.Path();
  doorHole.moveTo(-0.96, 0);
  doorHole.lineTo(-0.06, 0);
  doorHole.lineTo(-0.06, 2.62);
  doorHole.lineTo(-0.96, 2.62);
  doorHole.closePath();
  leftWallShape.holes.push(doorHole);

  const leftWallGeo = trackGeo(
    new THREE.ExtrudeGeometry(leftWallShape, {
      depth: T,
      bevelEnabled: false,
    })
  );
  // Rotate so local +X -> -Z (Wait: rotateY(-PI/2) maps local X->+Z, local Z->-X!)
  // Let's verify: rotateY(Math.PI / 2): (x, y, z) -> (z, y, -x). So if shape uses z_world as -x, or rotateY(-PI/2): (x, y, z) -> (-z, y, x).
  // With rotateY(-Math.PI / 2): local x maps to world +z, local z (extrude 0..T) maps to world -x!
  const leftWallMesh = new THREE.Mesh(leftWallGeo, plasterMat);
  leftWallMesh.rotation.y = -Math.PI / 2;
  leftWallMesh.position.set(-halfW, 0, 0);
  leftWallMesh.receiveShadow = true;
  leftWallMesh.castShadow = true;
  wallGroups.left.add(leftWallMesh);

  // Structural Concrete Column / Pilaster between Desk #2 and Door (z in [0.00, 0.34])
  const pilaster = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.18, H, 0.34)),
    plasterMat
  );
  pilaster.position.set(-halfW + 0.09, H / 2, 0.17);
  pilaster.castShadow = true;
  pilaster.receiveShadow = true;
  wallGroups.left.add(pilaster);

  // Interior Left-Wall Pencil Writing above Desk #2 between Window (0.85) & Pilaster (0.34):
  // "Boom! No more tension!" (photo_3)
  const boomDecalMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.leftBoomDecal,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const boomDecalMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.46, 0.34)), boomDecalMat);
  boomDecalMesh.rotation.y = Math.PI / 2;
  boomDecalMesh.position.set(-halfW + 0.004, 1.01, 0.595);
  wallGroups.left.add(boomDecalMesh);

  // Interior Left-Wall Light Switch & "Jabaadha! / * Power Protection" Wall Writing (photo_2)
  const switchWallDecalMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.switchWallDecal,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const switchDecalMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.5, 0.75)), switchWallDecalMat);
  switchDecalMesh.rotation.y = Math.PI / 2;
  switchDecalMesh.position.set(-halfW + 0.004, 1.575, 0.595);
  wallGroups.left.add(switchDecalMesh);

  const switchHousing = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.022, 0.075, 0.075)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xe6e3dc, roughness: 0.48 }))
  );
  switchHousing.position.set(-halfW + 0.011, 1.38, 0.7);
  const switchRocker = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.012, 0.042, 0.038)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xf4f2ed, roughness: 0.38 }))
  );
  switchRocker.position.set(-halfW + 0.02, 1.38, 0.7);
  wallGroups.left.add(switchHousing, switchRocker);

  // Interior Pilaster Decal ("2 / 2" & "...is ok / ...w will be / ...more! / No") (photo_2, 16921, 16922)
  const pilasterDecalMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.pilasterWallDecal,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const pilasterDecalMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.33, 0.76)), pilasterDecalMat);
  pilasterDecalMesh.rotation.y = Math.PI / 2;
  pilasterDecalMesh.position.set(-halfW + 0.183, 1.72, 0.17);
  wallGroups.left.add(pilasterDecalMesh);

  // Exterior Cladding on -X face of Left Wall: Pebble-Dash Window Bay + Two-Tone Corridor Door Surround
  const extStuccoMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.exteriorStucco,
      roughness: 0.96,
      metalness: 0.0,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const extTwoTonePlainMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.exteriorTwoTonePlain,
      roughness: 0.88,
      metalness: 0.0,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const extWindowCornerMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.exteriorWindowCornerWall,
      roughness: 0.88,
      metalness: 0.0,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const extWallX = -halfW - T - 0.003;

  // Rough stucco around the window bay (z in [0.24, halfL + T], framing window z:[0.85,2.13], y:[0.86,2.24])
  const stuccoPanels: [number, number, number, number][] = [
    [0.545, 0.43, 0.61, 0.86], // door-side lower strip (z: 0.24..0.85, y: 0..0.86)
    [0.545, 1.55, 0.61, 1.38], // door-side mid strip
    [0.545, 2.495, 0.61, 0.51], // door-side top strip
    [1.49, 0.43, 1.28, 0.86], // under window sill
    [1.49, 2.495, 1.28, 0.51], // above window header
    [2.535, H / 2, 0.81, H], // front corner bay (z: 2.13..2.94)
  ];
  stuccoPanels.forEach(([pz, py, pw, ph]) => {
    const m = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(pw, ph)), extStuccoMat);
    m.rotation.y = -Math.PI / 2;
    m.position.set(extWallX, py, pz);
    m.receiveShadow = true;
    wallGroups.left.add(m);
  });

  // Smooth two-tone corridor paint (peach upper / teal dado) flanking the entry door on exterior -X face
  const doorLeftTrim = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.98, H)), extTwoTonePlainMat);
  doorLeftTrim.rotation.y = -Math.PI / 2;
  doorLeftTrim.position.set(extWallX, H / 2, -1.95); // z: -2.94..-0.96
  doorLeftTrim.receiveShadow = true;
  wallGroups.left.add(doorLeftTrim);

  // Pencil loop doodle left of Door #54 jamb (photo_67, photo_69)
  const doorLeftLoopMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.exteriorDoorLeftLoopDecal,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const doorLeftLoopMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.28, 0.28)), doorLeftLoopMat);
  doorLeftLoopMesh.rotation.y = -Math.PI / 2;
  doorLeftLoopMesh.position.set(extWallX - 0.002, 1.44, -1.16);
  wallGroups.left.add(doorLeftLoopMesh);

  // Pillar beside window (z: -0.06..0.24) with exterior window-corner writing ("©_Torr_YT. / Paro...", photo_63)
  const doorRightTrim = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.30, H)), extWindowCornerMat);
  doorRightTrim.rotation.y = -Math.PI / 2;
  doorRightTrim.position.set(extWallX, H / 2, 0.09); // z: -0.06..0.24
  doorRightTrim.receiveShadow = true;
  wallGroups.left.add(doorRightTrim);

  const doorHeaderTrim = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.90, 0.13)), extTwoTonePlainMat);
  doorHeaderTrim.rotation.y = -Math.PI / 2;
  doorHeaderTrim.position.set(extWallX, 2.685, -0.51);
  wallGroups.left.add(doorHeaderTrim);

  // --- 4-Pane Steel Casement Window (Composite Group) ---
  const windowGroup = new THREE.Group();
  const winFrameMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x7b8085, roughness: 0.45, metalness: 0.65 })
  );
  const sillMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x9aa09c, roughness: 0.75, metalness: 0.05 })
  );
  const winZCenter = (0.85 + 2.13) / 2; // 1.49
  const winYCenter = (0.86 + 2.24) / 2; // 1.55
  const winW = 1.28;
  const winH = 1.38;

  // Concrete window sill
  const sill = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.045, winW + 0.06)), sillMat);
  sill.position.set(-halfW - 0.05, 0.87, winZCenter);
  sill.receiveShadow = true;
  windowGroup.add(sill);

  // Outer perimeter steel bars
  const frameDepth = 0.055;
  const barThick = 0.038;
  const topBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(frameDepth, barThick, winW)), winFrameMat);
  topBar.position.set(-halfW - 0.06, 2.22, winZCenter);
  const botBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(frameDepth, barThick, winW)), winFrameMat);
  botBar.position.set(-halfW - 0.06, 0.90, winZCenter);
  const leftJamb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(frameDepth, winH, barThick)), winFrameMat);
  leftJamb.position.set(-halfW - 0.06, winYCenter, 2.11);
  const rightJamb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(frameDepth, winH, barThick)), winFrameMat);
  rightJamb.position.set(-halfW - 0.06, winYCenter, 0.87);

  // Interior vertical & horizontal mullions (narrow front pane + wide rear pane; upper awning + lower fixed)
  const vMullion = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(frameDepth, winH, 0.036)), winFrameMat);
  vMullion.position.set(-halfW - 0.06, winYCenter, 1.72);
  const hMullion = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(frameDepth, 0.036, winW)), winFrameMat);
  hMullion.position.set(-halfW - 0.06, 1.76, winZCenter);
  windowGroup.add(topBar, botBar, leftJamb, rightJamb, vMullion, hMullion);

  // 3 Fixed frosted glass panes
  const paneFrontTop = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.39, 0.44)), windowGlassMat);
  paneFrontTop.rotation.y = Math.PI / 2;
  paneFrontTop.position.set(-halfW - 0.06, 1.99, 1.92);
  const paneFrontBot = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.39, 0.84)), windowGlassMat);
  paneFrontBot.rotation.y = Math.PI / 2;
  paneFrontBot.position.set(-halfW - 0.06, 1.33, 1.92);
  const paneRearBot = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.84, 0.84)), windowGlassMat);
  paneRearBot.rotation.y = Math.PI / 2;
  paneRearBot.position.set(-halfW - 0.06, 1.33, 1.29);
  windowGroup.add(paneFrontTop, paneFrontBot, paneRearBot);

  // Window handle latch on lower-right pane
  const latch = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.015, 0.015)), frameBlackMat);
  latch.position.set(-halfW - 0.01, 1.44, 1.70);
  latch.rotation.y = -0.35;
  windowGroup.add(latch);

  // Upper-right awning sash tilted outward (~24 degrees) + stay arm
  const awningPivot = new THREE.Group();
  awningPivot.position.set(-halfW - 0.06, 2.21, 1.29);
  awningPivot.rotation.z = -0.38;
  const awningGlass = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.82, 0.42)), windowGlassMat);
  awningGlass.rotation.y = Math.PI / 2;
  awningGlass.position.set(0, -0.22, 0);
  const awningBotRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.03, 0.03, 0.84)), winFrameMat);
  awningBotRail.position.set(0, -0.43, 0);
  awningPivot.add(awningGlass, awningBotRail);
  windowGroup.add(awningPivot);

  const stayArm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 0.012, 0.012)), winFrameMat);
  stayArm.position.set(-halfW - 0.14, 1.82, 1.29);
  stayArm.rotation.z = -0.25;
  windowGroup.add(stayArm);

  wallGroups.left.add(windowGroup);

  // --- Charcoal Ribbed Steel Door + Yellow Louvered Transom (Hinged at -Z jamb to open inward +X) ---
  const doorGroup = new THREE.Group();
  const doorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2b3036,
      roughness: 0.42,
      metalness: 0.68,
    })
  );
  const louverMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc99c3c,
      roughness: 0.55,
      metalness: 0.12,
    })
  );
  const extDoorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x4b4244,
      roughness: 0.52,
      metalness: 0.45,
    })
  );
  const doorZ = -0.51;
  const doorW = 0.88;
  const doorH = 2.04;
  const hingeZ = doorZ - doorW / 2; // -0.95
  const hingeX = -halfW - 0.02;

  const entryDoorPivot = new THREE.Group();
  entryDoorPivot.position.set(hingeX, 0, hingeZ);
  const localDoorZ = doorW / 2;

  // Main door leaf (raised 2 cm off floor for daylight gap)
  const doorSlab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, doorH, doorW)), doorMat);
  doorSlab.position.set(-0.03, 0.02 + doorH / 2, localDoorZ);
  doorSlab.castShadow = true;
  doorSlab.receiveShadow = true;
  entryDoorPivot.add(doorSlab);

  // Vertical ribbed metal flutes on interior door face
  for (let i = -3; i <= 3; i++) {
    const rib = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.015, doorH - 0.08, 0.025)), doorMat);
    rib.position.set(-0.002, 0.02 + doorH / 2, localDoorZ + i * 0.11);
    entryDoorPivot.add(rib);
  }
  // Horizontal embossed security bars near latch height
  for (const yBar of [0.84, 0.98]) {
    const hBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.025, 0.045, doorW - 0.02)), doorMat);
    hBar.position.set(0.002, yBar, localDoorZ);
    entryDoorPivot.add(hBar);
  }
  // Chrome latch plate & lever
  const latchPlate = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.015, 0.16, 0.06)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xb9bec4, roughness: 0.25, metalness: 0.85 }))
  );
  latchPlate.position.set(0.01, 0.91, localDoorZ + 0.36);
  entryDoorPivot.add(latchPlate);

  // Exterior Door Face Details: weathered brown-grey vertical ribs, torn "5" sticker & "this dorm" (photo_71)
  const extDoorPanel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.014, doorH, doorW)), extDoorMat);
  extDoorPanel.position.set(-0.062, 0.02 + doorH / 2, localDoorZ);
  extDoorPanel.castShadow = true;
  extDoorPanel.receiveShadow = true;
  entryDoorPivot.add(extDoorPanel);

  for (let i = -3; i <= 3; i++) {
    const extRib = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.014, doorH - 0.08, 0.026)), extDoorMat);
    extRib.position.set(-0.07, 0.02 + doorH / 2, localDoorZ + i * 0.11);
    entryDoorPivot.add(extRib);
  }

  const extDoorDecalMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.exteriorDoorDecal,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const extDoorDecal = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(doorW, doorH)), extDoorDecalMat);
  extDoorDecal.rotation.y = -Math.PI / 2;
  extDoorDecal.position.set(-0.078, 0.02 + doorH / 2, localDoorZ);
  entryDoorPivot.add(extDoorDecal);

  // Interior Door #54 faint chalk/pencil markings (16922)
  const intDoorDecalMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.interiorDoorDecal,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const intDoorDecal = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(doorW, doorH)), intDoorDecalMat);
  intDoorDecal.rotation.y = Math.PI / 2;
  intDoorDecal.position.set(0.008, 0.02 + doorH / 2, localDoorZ);
  entryDoorPivot.add(intDoorDecal);

  doorGroup.add(entryDoorPivot);

  // Fixed steel hinge barrels along -Z jamb
  const doorHingeGeo = trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.08, 10));
  for (const hy of [0.36, 1.05, 1.74]) {
    const hingePin = new THREE.Mesh(doorHingeGeo, darkSteelMat);
    hingePin.position.set(hingeX, hy, hingeZ + 0.008);
    doorGroup.add(hingePin);
  }

  // Bright daylight gap under door threshold (fixed)
  const underGap = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.18, doorW)), doorGapGlowMat);
  underGap.rotation.x = -Math.PI / 2;
  underGap.position.set(-halfW - 0.02, 0.006, doorZ);
  doorGroup.add(underGap);

  // Yellow horizontal louvers in transom above door (y in [2.08, 2.60], fixed)
  for (let i = 0; i < 8; i++) {
    const slat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.014, doorW)), louverMat);
    slat.position.set(-halfW - 0.05, 2.12 + i * 0.064, doorZ);
    slat.rotation.z = 0.45;
    doorGroup.add(slat);
  }

  const transom54Mat = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.transom54Decal,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const transom54Mesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.46, 0.11)), transom54Mat);
  transom54Mesh.rotation.y = -Math.PI / 2;
  transom54Mesh.position.set(-halfW - 0.095, 2.095, doorZ);
  doorGroup.add(transom54Mesh);

  tagDoorToggle(entryDoorPivot, 'entry');
  wallGroups.left.add(doorGroup);

  // --- Ceiling & Transverse Concrete Beam ---
  const ceilingSlab = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(W + T * 2, 0.08, L + T * 2)),
    ceilingMat
  );
  ceilingSlab.position.set(0, H + 0.04, 0);
  ceilingSlab.receiveShadow = true;
  wallGroups.ceiling.add(ceilingSlab);

  const ceilingBeamBack = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(W, 0.26, 0.24)),
    beamMat
  );
  ceilingBeamBack.position.set(0, H - 0.13, -1.08);
  ceilingBeamBack.castShadow = true;
  ceilingBeamBack.receiveShadow = true;
  wallGroups.ceiling.add(ceilingBeamBack);

  const ceilingBeamFront = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(W, 0.26, 0.24)),
    beamMat
  );
  ceilingBeamFront.position.set(0, H - 0.13, 0.86);
  ceilingBeamFront.castShadow = true;
  ceilingBeamFront.receiveShadow = true;
  wallGroups.ceiling.add(ceilingBeamFront);

  // Fluorescent batten fixture + hanging white paper diffuser sheets
  const fixtureGroup = new THREE.Group();
  fixtureGroup.position.set(0.05, H - 0.03, -0.22);
  const battenBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.18, 0.045, 0.08)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xe2e4e6, roughness: 0.4, metalness: 0.35 }))
  );
  const tube = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 1.12, 12)),
    ceilingLightEmissiveMat
  );
  tube.rotation.z = Math.PI / 2;
  tube.position.y = -0.032;
  fixtureGroup.add(battenBase, tube);

  // 3 Hanging white paper sheets taped to light fixture (seen in 16835, 16913)
  const paperMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf4f4f2,
      roughness: 0.88,
      side: THREE.DoubleSide,
    })
  );
  const paperConfigs = [
    { x: -0.34, w: 0.24, h: 0.14, rot: 0.08 },
    { x: 0.02, w: 0.26, h: 0.16, rot: -0.05 },
    { x: 0.34, w: 0.28, h: 0.28, rot: 0.12 },
  ];
  paperConfigs.forEach((p) => {
    const sheet = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(p.w, p.h)), paperMat);
    sheet.position.set(p.x, -p.h / 2 - 0.01, 0.045);
    sheet.rotation.x = p.rot;
    fixtureGroup.add(sheet);
  });
  wallGroups.ceiling.add(fixtureGroup);

  root.add(
    wallGroups.front,
    wallGroups.back,
    wallGroups.left,
    wallGroups.right,
    wallGroups.ceiling
  );

  // =========================================================
  // 3. SCULPTED ORGANIC & RIDGED PROP GEOMETRY HELPERS
  // =========================================================

  const _outPos = new THREE.Vector3();
  function deformWatertightBox(
    geo: THREE.BufferGeometry,
    fn: (x: number, y: number, z: number, out: THREE.Vector3) => void
  ): THREE.BufferGeometry {
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      fn(x, y, z, _outPos);
      pos.setXYZ(i, _outPos.x, _outPos.y, _outPos.z);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
    return trackGeo(geo);
  }

  function createRidgedMattressGeometry(
    mw: number,
    mThick: number,
    md: number,
    variant: 'ethio' | 'sheet' | 'bunk2Top'
  ): THREE.BufferGeometry {
    const geo = new THREE.BoxGeometry(mw, mThick, md, 40, 6, 18);
    const hw = mw / 2;
    const hh = mThick / 2;
    const hd = md / 2;

    return deformWatertightBox(geo, (x, y, z, out) => {
      const ux = x / hw;
      const uy = y / hh;
      const uz = z / hd;

      // Smooth rounded corner pull-in
      const cornerAmt = Math.pow(Math.max(0, Math.abs(ux) - 0.82) / 0.18, 2) *
        Math.pow(Math.max(0, Math.abs(uz) - 0.78) / 0.22, 2);
      let nx = x * (1 - cornerAmt * 0.035);
      let nz = z * (1 - cornerAmt * 0.045);

      // Soft foam edge bevel + slight crown puff
      const edgeMask = Math.max(Math.abs(ux), Math.abs(uz));
      const bevelScale = 1 - 0.24 * Math.pow(edgeMask, 6);
      let ny = y * bevelScale + 0.008 * uy * (1 - ux * ux * 0.5) * (1 - uz * uz * 0.4);

      // Raised seam / piping welt along top and bottom borders
      const seamBand = Math.exp(-Math.pow(edgeMask - 0.94, 2) * 320);
      if (Math.abs(uy) > 0.65) {
        ny += Math.sign(uy) * 0.0065 * seamBand;
      }

      if (variant === 'ethio' || variant === 'bunk2Top') {
        // Transverse Ethio Foam pleats & ripples (stronger along top & exposed sides, matching 16851)
        const pleat =
          0.0105 * Math.sin(x * 23.0 + z * 2.4) +
          0.0055 * Math.sin(x * 45.0 - z * 3.1);
        const sideFactor = 0.45 + 0.55 * Math.pow(Math.abs(uz), 1.5);
        ny += pleat * sideFactor * (0.4 + 0.6 * Math.abs(uy));
        nz += pleat * 0.65 * Math.sign(uz || 1) * Math.pow(Math.abs(uz), 2);

        // Gentle center sleeping hollow on top face
        if (uy > 0) {
          ny -= 0.013 * Math.exp(-(ux * ux * 2.8 + uz * uz * 2.2));
        }
        // Bunk #2 upper mattress curls slightly up against rear headboard (matching 16838)
        if (variant === 'bunk2Top' && ux < -0.74) {
          const curl = Math.pow(Math.max(0, (-ux - 0.74) / 0.26), 1.8);
          ny += 0.055 * curl;
          nx += 0.018 * curl;
        }
      } else {
        // Fitted pink bedsheet diagonal tension ridges & tucked skirt ripples (matching 16867)
        const crease =
          0.0085 * Math.sin(x * 11.5 + z * 15.0) +
          0.005 * Math.cos(x * 19.0 - z * 11.5) +
          0.003 * Math.sin(x * 32.0 + z * 7.0);
        if (uy > 0.2) {
          ny += crease * (1 - 0.25 * edgeMask);
          ny -= 0.011 * Math.exp(-(ux * ux * 3.0 + uz * uz * 2.4));
        }
        if (Math.abs(uz) > 0.88) {
          nz += Math.sign(uz) * 0.005 * Math.sin(x * 18.0 + uy * 2.0);
        }
      }

      out.set(nx, ny, nz);
    });
  }

  function createRumpledBlanketGeometry(): THREE.BufferGeometry {
    const bLen = 1.26;
    const bThick = 0.065;
    const bWid = 0.48;
    const geo = new THREE.BoxGeometry(bLen, bThick, bWid, 48, 4, 22);
    const hw = bLen / 2;
    const hh = bThick / 2;
    const hd = bWid / 2;

    return deformWatertightBox(geo, (x, y, z, out) => {
      const ux = x / hw;
      const uy = y / hh;
      const uz = z / hd;

      // S-curved serpentine spine across bed + bunched waist pinches
      const spineZ = 0.055 * Math.sin(ux * 2.7 + 0.4) + 0.018 * Math.cos(ux * 5.2);
      const waistWidth = 0.8 + 0.22 * Math.cos(ux * 4.4 - 0.5);
      const endPinch = Math.sqrt(Math.max(0.14, 1 - Math.pow(ux, 6) * 0.86));
      const sidePinch = Math.sqrt(Math.max(0.1, 1 - Math.pow(uz, 4) * 0.88));

      const nx = x;
      const nz = z * waistWidth * endPinch + spineZ + 0.018 * Math.sin(x * 10.5 + y * 8.0);

      // Multi-frequency billowing cloth fold ridges rising cleanly above y = -hh
      const foldWave =
        0.036 * (0.5 + 0.5 * Math.sin(x * 11.2 + z * 7.5)) +
        0.021 * (0.5 + 0.5 * Math.cos(x * 18.5 - z * 12.0)) +
        0.011 * (0.5 + 0.5 * Math.sin(x * 29.0 + z * 15.0));

      const baseY = y * sidePinch * endPinch;
      const ny =
        uy > 0
          ? baseY + foldWave * sidePinch * (0.55 + 0.45 * endPinch)
          : Math.max(-hh * 0.85, baseY + foldWave * 0.18 * sidePinch);

      out.set(nx, ny, nz);
    });
  }

  function createFoldedClothGeometry(w: number, h: number, d: number): THREE.BufferGeometry {
    const geo = new THREE.BoxGeometry(w, h, d, 22, 6, 18);
    const hw = w / 2;
    const hh = h / 2;
    const hd = d / 2;
    return deformWatertightBox(geo, (x, y, z, out) => {
      const ux = x / hw;
      const uy = y / hh;
      const uz = z / hd;
      const edgeTaper = Math.sqrt(Math.max(0.25, (1 - Math.pow(ux, 4) * 0.65) * (1 - Math.pow(uz, 4) * 0.65)));
      const foldStep = uz > 0.15 ? 0.012 : 0;
      const wrinkle = 0.0085 * Math.sin(x * 18.0 + z * 14.0) + 0.005 * Math.cos(x * 29.0 - z * 9.0);
      const ny = y * edgeTaper + (uy > 0 ? foldStep + wrinkle : wrinkle * 0.25);
      const nx = x + 0.008 * Math.sin(z * 16.0);
      const nz = z + 0.006 * Math.cos(x * 14.0);
      out.set(nx, ny, nz);
    });
  }

  function createSculptedPillowGeometry(
    w: number,
    h: number,
    d: number,
    seed = 0
  ): THREE.BufferGeometry {
    const geo = new THREE.BoxGeometry(w, h, d, 24, 8, 22);
    const hw = w / 2;
    const hd = d / 2;

    return deformWatertightBox(geo, (x, y, z, out) => {
      const ux = x / hw;
      const uz = z / hd;

      // Pinched pillow perimeter seam + soft corner ear flare
      const envX = Math.max(0, 1 - Math.pow(Math.abs(ux), 2.35));
      const envZ = Math.max(0, 1 - Math.pow(Math.abs(uz), 2.35));
      const puff = Math.pow(envX * envZ, 0.52);

      const cornerFlare = Math.pow(Math.abs(ux) * Math.abs(uz), 2.2);
      const nx = x + Math.sign(ux) * 0.016 * cornerFlare;
      const nz = z + Math.sign(uz) * 0.016 * cornerFlare;

      // Sewn flange ridge near perimeter
      const edgeDist = Math.max(Math.abs(ux), Math.abs(uz));
      const seamRidge = 0.0045 * Math.exp(-Math.pow(edgeDist - 0.94, 2) * 320);

      // Soft head indentation + radiating fabric crease ridges
      const headDent = y > 0 ? -0.022 * Math.exp(-(ux * ux * 3.4 + uz * uz * 2.8)) : 0;
      const crease =
        (0.0085 * Math.sin((Math.abs(ux) - Math.abs(uz)) * 13.5 + seed) +
          0.0045 * Math.cos(ux * 16.0 + uz * 11.0 - seed)) *
        (1 - 0.35 * puff);

      const ny = y * (0.14 + 0.88 * puff) + Math.sign(y || 1) * (seamRidge + crease) + headDent;
      out.set(nx, ny, nz);
    });
  }

  function createSculptedBackpack(): THREE.Group {
    const packGroup = new THREE.Group();
    const packMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.backpackCanvas,
        bumpMap: textures.fabricCreaseBump,
        bumpScale: 0.016,
        roughness: 0.88,
        metalness: 0.02,
      })
    );
    const strapMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x93a7b4,
        bumpMap: textures.fabricCreaseBump,
        bumpScale: 0.012,
        roughness: 0.86,
      })
    );
    const yellowLiningMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xe3c24b, roughness: 0.85 })
    );

    // Main slumped canvas shell (rounded crown toward -Z, squared base toward +Z, straps toward +X)
    const bodyW = 0.34;
    const bodyH = 0.125;
    const bodyD = 0.42;
    const bodyGeo = deformWatertightBox(
      new THREE.BoxGeometry(bodyW, bodyH, bodyD, 24, 8, 24),
      (x, y, z, out) => {
        const ux = x / (bodyW / 2);
        const uy = y / (bodyH / 2);
        const uz = z / (bodyD / 2);

        // Rounded top (-Z) tapering slightly in width
        const topTaper = uz < 0 ? 1 - 0.16 * Math.pow(-uz, 2) : 1 - 0.05 * Math.pow(uz, 3);
        const cornerRound = Math.pow(Math.abs(ux), 3.2) * Math.pow(Math.abs(uz), 3.2);
        const nx = x * topTaper * (1 - 0.06 * cornerRound);
        const nz = z * (1 - 0.03 * cornerRound);

        // Flat resting back on desk, puffy ridged front shell on top
        const doming = Math.sqrt(Math.max(0.22, (1 - Math.pow(ux, 4) * 0.72) * (1 - Math.pow(uz, 4) * 0.72)));
        const sag = uy > 0 ? -0.016 * Math.exp(-(ux * ux * 2.5 + uz * uz * 2.2)) : 0;
        const clothRidges =
          uy > -0.2
            ? 0.0095 * Math.sin(x * 24.0 - z * 17.0) +
              0.0065 * Math.cos(x * 15.0 + z * 23.0) +
              0.004 * Math.sin(z * 38.0)
            : 0;
        const piping =
          Math.abs(uy) < 0.35 && Math.max(Math.abs(ux), Math.abs(uz)) > 0.86
            ? 0.005 * Math.sign(ux || 1)
            : 0;

        const ny =
          uy >= 0
            ? (y * doming + sag + clothRidges) + bodyH * 0.36
            : Math.max(0.002, (y * 0.35 + bodyH * 0.36));

        out.set(nx + piping, ny, nz);
      }
    );
    const packBody = new THREE.Mesh(bodyGeo, packMat);
    packBody.castShadow = true;
    packBody.receiveShadow = true;
    packGroup.add(packBody);

    // Sculpted zippered front pocket panel with diagonal canvas folds
    const pocketGeo = deformWatertightBox(
      new THREE.BoxGeometry(0.24, 0.038, 0.25, 18, 4, 18),
      (x, y, z, out) => {
        const ux = x / 0.12;
        const uz = z / 0.125;
        const env = Math.sqrt(Math.max(0.2, (1 - Math.pow(ux, 4) * 0.75) * (1 - Math.pow(uz, 4) * 0.75)));
        const fold = 0.006 * Math.sin(x * 28.0 + z * 19.0) + 0.0035 * Math.cos(z * 34.0);
        out.set(x * (uz < 0 ? 1 - 0.1 * Math.pow(-uz, 2) : 1), y * env + (y > 0 ? fold : 0), z);
      }
    );
    const frontPocket = new THREE.Mesh(pocketGeo, packMat);
    frontPocket.position.set(0.01, 0.102, 0.04);
    frontPocket.castShadow = true;
    packGroup.add(frontPocket);

    // Stitched zipper welt ridge arcing over pocket
    const zipCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.11, 0.095, 0.13),
      new THREE.Vector3(-0.11, 0.11, -0.05),
      new THREE.Vector3(0.01, 0.115, -0.085),
      new THREE.Vector3(0.12, 0.105, -0.04),
      new THREE.Vector3(0.12, 0.09, 0.13),
    ]);
    const zipWelt = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(zipCurve, 24, 0.0065, 6, false)),
      strapMat
    );
    packGroup.add(zipWelt);

    // Partially unzipped bright yellow inner lining peeking from the upper-right curve (from 16869)
    const yellowCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.145, 0.075, -0.04),
      new THREE.Vector3(-0.125, 0.09, -0.15),
      new THREE.Vector3(-0.02, 0.092, -0.195),
    ]);
    const yellowTrim = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(yellowCurve, 16, 0.015, 7, false)),
      yellowLiningMat
    );
    packGroup.add(yellowTrim);

    // Two padded ribbed shoulder straps extending off the front edge (+X)
    for (const sz of [-0.085, 0.085]) {
      const strapGeo = deformWatertightBox(
        new THREE.BoxGeometry(0.12, 0.026, 0.064, 12, 4, 8),
        (x, y, z, out) => {
          const ux = x / 0.06;
          const uz = z / 0.032;
          const rib = 0.0025 * Math.sin(x * 70.0);
          const round = Math.sqrt(Math.max(0.25, 1 - Math.pow(uz, 4) * 0.72));
          out.set(x, y * round + (y > 0 ? rib : 0) - 0.008 * Math.max(0, ux), z * (1 - 0.1 * Math.pow(ux, 2)));
        }
      );
      const strap = new THREE.Mesh(strapGeo, strapMat);
      strap.position.set(bodyW / 2 + 0.035, 0.018, sz);
      strap.rotation.y = sz < 0 ? 0.12 : -0.12;
      strap.castShadow = true;
      packGroup.add(strap);
    }

    // Black webbing haul loop at top (-Z)
    const loopCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.04, 0.055, -bodyD / 2 + 0.02),
      new THREE.Vector3(-0.02, 0.06, -bodyD / 2 - 0.045),
      new THREE.Vector3(0.03, 0.055, -bodyD / 2 - 0.042),
      new THREE.Vector3(0.04, 0.05, -bodyD / 2 + 0.02),
    ]);
    const haulLoop = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(loopCurve, 16, 0.008, 6, false)),
      frameBlackMat
    );
    packGroup.add(haulLoop);

    return packGroup;
  }

  function createSculptedClog(isLeft: boolean): THREE.Group {
    const clog = new THREE.Group();
    const foamMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x5c7682,
        bumpMap: textures.fabricCreaseBump,
        bumpScale: 0.006,
        roughness: 0.72,
        metalness: 0.02,
      })
    );
    const holeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x263138, roughness: 0.85 }));

    // Footbed outline shape (length along local X: -0.13 heel to +0.13 toe, width along Z)
    const s = isLeft ? 1 : -1;
    const soleShape = new THREE.Shape();
    soleShape.moveTo(-0.125, -0.024 * s);
    soleShape.bezierCurveTo(-0.135, 0.028 * s, -0.07, 0.044 * s, 0.0, 0.046 * s);
    soleShape.bezierCurveTo(0.075, 0.052 * s, 0.132, 0.038 * s, 0.132, -0.002 * s);
    soleShape.bezierCurveTo(0.132, -0.042 * s, 0.07, -0.052 * s, 0.0, -0.042 * s);
    soleShape.bezierCurveTo(-0.07, -0.04 * s, -0.12, -0.042 * s, -0.125, -0.024 * s);

    const soleGeo = trackGeo(
      new THREE.ExtrudeGeometry(soleShape, {
        depth: 0.022,
        bevelEnabled: true,
        bevelThickness: 0.004,
        bevelSize: 0.004,
        bevelSegments: 2,
      })
    );
    soleGeo.rotateX(-Math.PI / 2);
    const sole = new THREE.Mesh(soleGeo, foamMat);
    sole.position.y = 0.004;
    sole.castShadow = true;
    sole.receiveShadow = true;
    clog.add(sole);

    // Sculpted midsole collar band + side tread/vent ridges (matches 16851)
    const rimCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.12, 0.028, 0),
      new THREE.Vector3(-0.08, 0.028, 0.04 * s),
      new THREE.Vector3(0.04, 0.026, 0.048 * s),
      new THREE.Vector3(0.125, 0.024, 0),
      new THREE.Vector3(0.04, 0.026, -0.046 * s),
      new THREE.Vector3(-0.08, 0.028, -0.038 * s),
    ], true);
    const midsoleCollar = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(rimCurve, 32, 0.0065, 6, true)),
      foamMat
    );
    clog.add(midsoleCollar);

    // 7 Molded side sole ribs + ventilation ports along outer midsole
    const ribGeo = trackGeo(new THREE.BoxGeometry(0.008, 0.018, 0.006));
    const portGeo = trackGeo(new THREE.BoxGeometry(0.009, 0.008, 0.004));
    for (let i = 0; i < 7; i++) {
      const rx = -0.08 + i * 0.028;
      for (const sideSign of [-1, 1]) {
        const rz = sideSign * (0.043 - Math.abs(rx - 0.02) * 0.04);
        const rib = new THREE.Mesh(ribGeo, foamMat);
        rib.position.set(rx, 0.016, rz);
        rib.rotation.z = 0.18;
        clog.add(rib);
        if (i >= 2 && i <= 5) {
          const port = new THREE.Mesh(portGeo, holeMat);
          port.position.set(rx + 0.014, 0.031, rz);
          clog.add(port);
        }
      }
    }

    // Domed toe-box vamp upper shell with longitudinal molded ridges
    const vampGeo = new THREE.SphereGeometry(1, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5);
    const vPos = vampGeo.attributes.position;
    for (let i = 0; i < vPos.count; i++) {
      let vx = vPos.getX(i);
      let vy = vPos.getY(i);
      let vz = vPos.getZ(i);
      // Flatten back instep opening & sculpt toe ridges
      if (vx < -0.25) vx = -0.25 - (vx + 0.25) * 0.25;
      const vampRidge = 0.04 * Math.sin(vz * 16.0) * Math.max(0, vx + 0.3);
      vPos.setXYZ(i, vx * 0.095, vy * 0.056 + vampRidge * 0.08, vz * 0.047);
    }
    vPos.needsUpdate = true;
    vampGeo.computeVertexNormals();
    const vamp = new THREE.Mesh(trackGeo(vampGeo), foamMat);
    vamp.position.set(0.045, 0.025, 0);
    vamp.castShadow = true;
    clog.add(vamp);

    // Toe ventilation perforations
    const holeDotGeo = trackGeo(new THREE.CylinderGeometry(0.004, 0.004, 0.005, 8));
    const holeOffsets: [number, number][] = [
      [0.06, 0.0],
      [0.085, 0.015],
      [0.085, -0.015],
      [0.105, 0.0],
      [0.05, 0.022],
      [0.05, -0.022],
    ];
    holeOffsets.forEach(([hx, hz]) => {
      const hDot = new THREE.Mesh(holeDotGeo, holeMat);
      const yLift = 0.072 - Math.abs(hx - 0.055) * 0.22 - Math.abs(hz) * 0.35;
      hDot.position.set(hx, yLift, hz);
      hDot.rotation.z = -0.25;
      clog.add(hDot);
    });

    // Heel strap wrapping over instep/heel
    const strapCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.02, 0.044, 0.046),
      new THREE.Vector3(-0.085, 0.058, 0.04),
      new THREE.Vector3(-0.122, 0.058, 0),
      new THREE.Vector3(-0.085, 0.058, -0.04),
      new THREE.Vector3(-0.02, 0.044, -0.046),
    ]);
    const heelStrap = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(strapCurve, 18, 0.008, 6, false)),
      foamMat
    );
    heelStrap.castShadow = true;
    clog.add(heelStrap);

    return clog;
  }

  function createRidgedWaterBottle(): THREE.Group {
    const bottle = new THREE.Group();
    const plasticMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xd9eef7,
        roughness: 0.16,
        metalness: 0.02,
        transparent: true,
        opacity: 0.74,
        clearcoat: 0.65,
      })
    );
    const labelMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1668b3, roughness: 0.38, metalness: 0.05 })
    );
    const capMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x0b6bcb, roughness: 0.35 })
    );

    // Lathe contour with crisp horizontal grip ridges, waist, ribbed shoulder, and neck ring
    const pts: THREE.Vector2[] = [
      new THREE.Vector2(0.0, 0.004),
      new THREE.Vector2(0.022, 0.002),
      new THREE.Vector2(0.036, 0.0),
      new THREE.Vector2(0.04, 0.008),
      new THREE.Vector2(0.04, 0.038),
      new THREE.Vector2(0.0365, 0.043), // lower groove
      new THREE.Vector2(0.04, 0.048),
      new THREE.Vector2(0.039, 0.062),
      new THREE.Vector2(0.037, 0.066), // waist inset for label
      new THREE.Vector2(0.037, 0.132),
      new THREE.Vector2(0.0395, 0.137),
      // 5 horizontal structural grip ridges
      new THREE.Vector2(0.0345, 0.144),
      new THREE.Vector2(0.0395, 0.151),
      new THREE.Vector2(0.0345, 0.158),
      new THREE.Vector2(0.0395, 0.165),
      new THREE.Vector2(0.0345, 0.172),
      new THREE.Vector2(0.0395, 0.179),
      new THREE.Vector2(0.0345, 0.186),
      new THREE.Vector2(0.0395, 0.193),
      new THREE.Vector2(0.0355, 0.2),
      // Tapered ribbed shoulder
      new THREE.Vector2(0.037, 0.208),
      new THREE.Vector2(0.031, 0.222),
      new THREE.Vector2(0.028, 0.226),
      new THREE.Vector2(0.022, 0.238),
      new THREE.Vector2(0.0155, 0.246),
      new THREE.Vector2(0.0185, 0.249), // neck collar ring
      new THREE.Vector2(0.015, 0.252),
      new THREE.Vector2(0.015, 0.262),
    ];
    const shell = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(pts, 28)), plasticMat);
    shell.castShadow = true;
    bottle.add(shell);

    // Internal partial water fill
    const water = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.0345, 0.0355, 0.135, 16)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xaad4eb,
          roughness: 0.15,
          transparent: true,
          opacity: 0.45,
        })
      )
    );
    water.position.y = 0.075;
    bottle.add(water);

    // Blue plastic waist wrapper label
    const label = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.0382, 0.0382, 0.064, 24, 1, true)),
      labelMat
    );
    label.position.y = 0.099;
    bottle.add(label);

    // Ribbed screw cap
    const cap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.0165, 0.0168, 0.02, 16)), capMat);
    cap.position.y = 0.262;
    bottle.add(cap);

    return bottle;
  }

  // =========================================================
  // 4. COMPOSITE FURNITURE BUILDERS (3-12+ Parts Each)
  // =========================================================

  function createBunkBed(options: {
    isFrontBunk: boolean;
  }): THREE.Group {
    const group = new THREE.Group();
    const bLen = 1.94;
    const bWid = 0.92;
    const bH = 1.66;
    const postW = 0.035;

    // 4 Corner steel upright posts (grounded at y = 0)
    const corners = [
      [-bLen / 2 + postW / 2, -bWid / 2 + postW / 2],
      [bLen / 2 - postW / 2, -bWid / 2 + postW / 2],
      [-bLen / 2 + postW / 2, bWid / 2 - postW / 2],
      [bLen / 2 - postW / 2, bWid / 2 - postW / 2],
    ];
    const postGeo = trackGeo(new THREE.BoxGeometry(postW, bH, postW));
    corners.forEach(([cx, cz]) => {
      const post = new THREE.Mesh(postGeo, darkSteelMat);
      post.position.set(cx, bH / 2, cz);
      post.castShadow = true;
      post.receiveShadow = true;
      group.add(post);
    });

    // Lower & Upper deck angle-iron frames (y = 0.38 and y = 1.26)
    const deckHeights = [0.38, 1.26];
    const railSideGeo = trackGeo(new THREE.BoxGeometry(bLen, 0.045, 0.025));
    const railEndGeo = trackGeo(new THREE.BoxGeometry(0.025, 0.045, bWid));
    const meshGridGeo = trackGeo(new THREE.BoxGeometry(bLen - 0.08, 0.012, bWid - 0.08));
    const springMeshMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x3b3d40, roughness: 0.4, metalness: 0.8 })
    );

    deckHeights.forEach((dy) => {
      const fRail = new THREE.Mesh(railSideGeo, darkSteelMat);
      fRail.position.set(0, dy, bWid / 2 - 0.015);
      const bRail = new THREE.Mesh(railSideGeo, darkSteelMat);
      bRail.position.set(0, dy, -bWid / 2 + 0.015);
      const lRail = new THREE.Mesh(railEndGeo, darkSteelMat);
      lRail.position.set(-bLen / 2 + 0.015, dy, 0);
      const rRail = new THREE.Mesh(railEndGeo, darkSteelMat);
      rRail.position.set(bLen / 2 - 0.015, dy, 0);
      const deckBase = new THREE.Mesh(meshGridGeo, springMeshMat);
      deckBase.position.set(0, dy - 0.01, 0);
      fRail.castShadow = true;
      bRail.castShadow = true;
      group.add(fRail, bRail, lRail, rRail, deckBase);
    });

    // Headboard & footboard crossbars + small side safety loop
    for (const endX of [-bLen / 2 + 0.018, bLen / 2 - 0.018]) {
      for (const barY of [0.68, 1.48, bH - 0.02]) {
        const bar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.022, 0.022, bWid - 0.04)), darkSteelMat);
        bar.position.set(endX, barY, 0);
        group.add(bar);
      }
    }

    // Small tubular safety loop on lower side rail (matches 16872 & 16883)
    const loopRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.44, 0.02, 0.02)), darkSteelMat);
    loopRail.position.set(0.22, 0.5, -bWid / 2 + 0.015);
    group.add(loopRail);

    // Sculpted ridged mattresses
    const mw = bLen - 0.08;
    const md = bWid - 0.08;
    const mThick = 0.145;

    const upperMattress = new THREE.Mesh(
      createRidgedMattressGeometry(mw, mThick, md, options.isFrontBunk ? 'ethio' : 'bunk2Top'),
      ethioFoamMat
    );
    upperMattress.position.set(0, 1.275 + mThick / 2, 0);
    upperMattress.castShadow = true;
    upperMattress.receiveShadow = true;
    group.add(upperMattress);

    const lowerMattress = new THREE.Mesh(
      createRidgedMattressGeometry(mw, mThick, md, options.isFrontBunk ? 'sheet' : 'ethio'),
      options.isFrontBunk ? pinkSheetMat : ethioFoamMat
    );
    lowerMattress.position.set(0, 0.395 + mThick / 2, 0);
    lowerMattress.castShadow = true;
    lowerMattress.receiveShadow = true;
    group.add(lowerMattress);

    if (options.isFrontBunk) {
      // Sculpted blue bolster pillow on -X end
      const bolsterMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x82acc9,
          bumpMap: textures.fabricCreaseBump,
          bumpScale: 0.014,
          roughness: 0.92,
        })
      );
      const bolster = new THREE.Mesh(createSculptedPillowGeometry(0.36, 0.15, 0.56, 1.2), bolsterMat);
      bolster.position.set(-0.7, 0.59, 0);
      bolster.rotation.z = 0.14;
      bolster.castShadow = true;
      bolster.receiveShadow = true;
      group.add(bolster);

      // Sculpted rumpled turquoise blanket with lush cloth ridges
      const blanket = new THREE.Mesh(createRumpledBlanketGeometry(), turquoiseBlanketMat);
      blanket.position.set(0.04, 0.57, -0.02);
      blanket.rotation.y = 0.08;
      blanket.castShadow = true;
      blanket.receiveShadow = true;
      group.add(blanket);

      // Small black smartphone resting near wall charger + curved charger cable
      const phone = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.012, 0.075)), frameBlackMat);
      phone.position.set(0.24, 0.555, 0.24);
      phone.rotation.y = 0.3;
      group.add(phone);

      const cordCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.26, 0.62, 0.44),
        new THREE.Vector3(-0.14, 0.56, 0.39),
        new THREE.Vector3(0.05, 0.545, 0.31),
        new THREE.Vector3(0.18, 0.555, 0.26),
      ]);
      const cord = new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(cordCurve, 20, 0.003, 6, false)),
        frameBlackMat
      );
      group.add(cord);

      // Sculpted yellow pillow at +X head end + folded ochre damask garment
      const upperPillow = new THREE.Mesh(
        createSculptedPillowGeometry(0.32, 0.13, 0.62, 2.5),
        trackMat(
          new THREE.MeshStandardMaterial({
            color: 0xc9bc63,
            bumpMap: textures.fabricCreaseBump,
            bumpScale: 0.014,
            roughness: 0.92,
          })
        )
      );
      upperPillow.position.set(0.73, 1.465, 0);
      upperPillow.rotation.z = -0.08;
      upperPillow.castShadow = true;
      group.add(upperPillow);

      const yellowFold = new THREE.Mesh(
        createFoldedClothGeometry(0.46, 0.075, 0.42),
        yellowDamaskMat
      );
      yellowFold.position.set(0.22, 1.45, -0.05);
      yellowFold.rotation.y = -0.14;
      yellowFold.castShadow = true;
      group.add(yellowFold);
    } else {
      // Back bunk #2: twin sculpted floral pillows propped against rear headboard
      for (const [idx, pz] of ([-0.2, 0.2] as const).entries()) {
        const pil = new THREE.Mesh(
          createSculptedPillowGeometry(0.38, 0.14, 0.42, idx * 1.9 + 0.7),
          ethioFoamMat
        );
        pil.position.set(-0.6, 0.6, pz);
        pil.rotation.z = 0.28;
        pil.rotation.y = idx === 0 ? 0.14 : -0.12;
        pil.castShadow = true;
        pil.receiveShadow = true;
        group.add(pil);
      }

      // Ridged plastic water bottle with blue cap on lower mattress
      const bunkBottle = createRidgedWaterBottle();
      bunkBottle.rotation.z = Math.PI / 2;
      bunkBottle.rotation.y = 0.48;
      bunkBottle.position.set(-0.02, 0.57, -0.09);
      group.add(bunkBottle);

      // Wooden pole lashed with blue tape on front-left post
      const pole = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 1.62, 10)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0x9c7c58, roughness: 0.85 }))
      );
      pole.position.set(bLen / 2 - 0.02, 1.15, -bWid / 2 - 0.01);
      const tape = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.09, 10)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0x166bc4, roughness: 0.4 }))
      );
      tape.position.set(bLen / 2 - 0.02, 1.48, -bWid / 2 - 0.01);
      group.add(pole, tape);
    }

    addContactShadow(group, bLen + 0.15, bWid + 0.15);
    return group;
  }

  function createLocker(options: {
    hasTopCup?: boolean;
    hasLeaningBoard?: boolean;
    maxOpenAngle?: number;
  }): THREE.Group {
    const group = new THREE.Group();
    const lW = 0.88; // front face width (Z in local coords)
    const lD = 0.5; // depth
    const lH = 1.82; // total height
    const wallT = 0.018;
    const bodyH = lH - 0.05;
    const bodyMidY = 0.05 + bodyH / 2;

    const innerTealMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x116b55,
        roughness: 0.55,
        metalness: 0.42,
      })
    );

    // Hollow steel carcass: back panel, left/right side walls, floor panel, center divider & inner shelf
    const backPanel = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(wallT, bodyH, lW)),
      tealLockerMat
    );
    backPanel.position.set(lD / 2 - 0.01 - wallT / 2, bodyMidY, 0);
    backPanel.castShadow = true;
    backPanel.receiveShadow = true;
    group.add(backPanel);

    const sideGeo = trackGeo(new THREE.BoxGeometry(lD - 0.02, bodyH, wallT));
    for (const sz of [-lW / 2 + wallT / 2, lW / 2 - wallT / 2]) {
      const side = new THREE.Mesh(sideGeo, tealLockerMat);
      side.position.set(0, bodyMidY, sz);
      side.castShadow = true;
      side.receiveShadow = true;
      group.add(side);
    }

    const bottomPanel = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(lD - 0.02, wallT, lW - wallT * 2)),
      innerTealMat
    );
    bottomPanel.position.set(0, 0.05 + wallT / 2, 0);
    bottomPanel.receiveShadow = true;
    group.add(bottomPanel);

    // Middle divider shelf between lower & upper compartments + inner upper shelf
    for (const sy of [0.925, 1.44]) {
      const shelf = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(lD - 0.05, 0.016, lW - wallT * 2)),
        innerTealMat
      );
      shelf.position.set(0.01, sy, 0);
      shelf.receiveShadow = true;
      group.add(shelf);
    }

    // Center front mullion rail between upper and lower doors
    const midRail = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.024, 0.028, lW - wallT * 2)),
      tealLockerMat
    );
    midRail.position.set(-lD / 2 + 0.012, 0.925, 0);
    group.add(midRail);

    // Subtle interior items so opening the doors reveals realistic storage
    const innerFolder = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.24, 0.045, 0.3)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x3b4d63, roughness: 0.78 }))
    );
    innerFolder.position.set(0.03, 0.955, -0.14);
    innerFolder.rotation.y = 0.14;
    const innerShirt = new THREE.Mesh(
      createFoldedClothGeometry(0.26, 0.06, 0.32),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xd9d6ce, roughness: 0.92 }))
    );
    innerShirt.position.set(0.02, 1.48, 0.12);
    group.add(innerFolder, innerShirt);

    // Dusty steel top lid
    const topCap = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(lD, 0.024, lW + 0.008)),
      dustyTopMat
    );
    topCap.position.set(0, lH - 0.012, 0);
    topCap.receiveShadow = true;
    topCap.castShadow = true;
    group.add(topCap);

    // Upper & lower hinged door panels facing -X (hinges on +Z edge, opening outward away from bunks)
    const doorW = lW - 0.05;
    const hingeZ = lW / 2 - 0.025;
    const hingeX = -lD / 2;
    const hingeGeo = trackGeo(new THREE.CylinderGeometry(0.009, 0.009, 0.055, 8));
    const lockerDoorGroupList: THREE.Group[] = [];

    for (const dy of [0.5, 1.35]) {
      const doorPivot = new THREE.Group();
      doorPivot.position.set(hingeX, dy, hingeZ);

      const doorFrame = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.022, 0.78, doorW)),
        tealLockerMat
      );
      doorFrame.position.set(0, 0, -doorW / 2);
      doorFrame.castShadow = true;
      doorFrame.receiveShadow = true;
      doorPivot.add(doorFrame);

      // Door handle near -Z free edge
      const handle = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.026, 0.11, 0.02)),
        tealLockerMat
      );
      handle.position.set(-0.016, 0, -doorW + 0.055);
      doorPivot.add(handle);

      if (options.hasTopCup) {
        const lockerDecalMat = trackMat(
          new THREE.MeshBasicMaterial({
            map: dy > 1.0 ? textures.lockerUpperDecal : textures.lockerLowerDecal,
            transparent: true,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -1,
            polygonOffsetUnits: -1,
          })
        );
        const lockerDecal = new THREE.Mesh(
          trackGeo(new THREE.PlaneGeometry(doorW - 0.02, 0.74)),
          lockerDecalMat
        );
        lockerDecal.rotation.y = -Math.PI / 2;
        lockerDecal.position.set(-0.013, 0, -doorW / 2);
        doorPivot.add(lockerDecal);
      }

      group.add(doorPivot);
      lockerDoorGroupList.push(doorPivot);
      lockerDoorPivots.push({ pivot: doorPivot, maxAngle: options.maxOpenAngle ?? 1.48 });

      // Fixed door hinge barrels on +Z edge
      for (const hy of [dy - 0.24, dy + 0.24]) {
        const hinge = new THREE.Mesh(hingeGeo, darkSteelMat);
        hinge.position.set(-lD / 2 - 0.008, hy, lW / 2 - 0.02);
        group.add(hinge);
      }
    }

    // 4 short steel corner feet
    const footGeo = trackGeo(new THREE.BoxGeometry(0.04, 0.05, 0.04));
    for (const fx of [-lD / 2 + 0.03, lD / 2 - 0.03]) {
      for (const fz of [-lW / 2 + 0.03, lW / 2 - 0.03]) {
        const foot = new THREE.Mesh(footGeo, tealLockerMat);
        foot.position.set(fx, 0.025, fz);
        group.add(foot);
      }
    }

    if (options.hasTopCup) {
      const cup = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.032, 0.026, 0.055, 12)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0xe2dfd8, roughness: 0.8 }))
      );
      cup.position.set(-0.04, lH + 0.026, 0.1);
      group.add(cup);
    }

    if (options.hasLeaningBoard) {
      const paper = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.14, 0.004, 0.18)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0xefefef, roughness: 0.9 }))
      );
      paper.position.set(0.05, lH + 0.003, -0.15);
      paper.rotation.y = 0.25;
      group.add(paper);

      const leanBoard = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.38, 1.15, 0.025)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0x5c4f44, roughness: 0.85 }))
      );
      leanBoard.position.set(0.02, 0.58, lW / 2 + 0.03);
      leanBoard.rotation.x = -0.06;
      group.add(leanBoard);
    }

    addContactShadow(group, lD + 0.12, lW + 0.12);
    lockerDoorGroupList.forEach((p) => tagDoorToggle(p, 'lockers'));
    return group;
  }

  function createChair(variant: 'open' | 'hoop'): THREE.Group {
    const group = new THREE.Group();
    const sW = 0.4;
    const sD = 0.39;
    const seatY = 0.44;

    // 4 tubular legs
    const legGeo = trackGeo(new THREE.CylinderGeometry(0.011, 0.011, seatY, 10));
    const backPostGeo = trackGeo(new THREE.CylinderGeometry(0.011, 0.011, 0.79, 10));
    for (const lx of [-sW / 2 + 0.025, sW / 2 - 0.025]) {
      const frontLeg = new THREE.Mesh(legGeo, frameBlackMat);
      frontLeg.position.set(lx, seatY / 2, sD / 2 - 0.025);
      frontLeg.castShadow = true;
      group.add(frontLeg);

      const backLeg = new THREE.Mesh(backPostGeo, frameBlackMat);
      backLeg.position.set(lx, 0.395, -sD / 2 + 0.02);
      backLeg.rotation.x = -0.07;
      backLeg.castShadow = true;
      group.add(backLeg);

      // Side under-seat rail
      const sideBar = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.009, 0.009, sD - 0.04, 8)),
        frameBlackMat
      );
      sideBar.rotation.x = Math.PI / 2;
      sideBar.position.set(lx, seatY - 0.02, 0);
      group.add(sideBar);
    }

    if (variant === 'hoop') {
      const topHoop = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry((sW - 0.05) / 2, 0.011, 8, 16, Math.PI)),
        frameBlackMat
      );
      topHoop.position.set(0, 0.78, -sD / 2 - 0.008);
      group.add(topHoop);
    }

    // Plywood seat & backrest
    const seat = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(sW, 0.018, sD)),
      variant === 'open' ? wornChairSeatMat : chairWoodMat
    );
    seat.position.set(0, seatY, 0);
    seat.castShadow = true;
    seat.receiveShadow = true;
    group.add(seat);

    const backrest = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(sW - 0.01, variant === 'hoop' ? 0.25 : 0.18, 0.018)),
      chairWoodMat
    );
    backrest.position.set(0, variant === 'hoop' ? 0.67 : 0.72, -sD / 2 + 0.005);
    backrest.rotation.x = -0.07;
    backrest.castShadow = true;
    group.add(backrest);

    addContactShadow(group, sW + 0.08, sD + 0.08);
    return group;
  }

  function createDesk(options: { isMainDesk: boolean }): THREE.Group {
    const group = new THREE.Group();
    const dLen = options.isMainDesk ? 1.12 : 1.08;
    const dDep = options.isMainDesk ? 0.66 : 0.64;
    const dH = 0.75;

    // Tabletop
    const top = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(dDep, 0.028, dLen)),
      options.isMainDesk ? woodDeskMat : woodDeskStainedMat
    );
    top.position.set(0, dH - 0.014, 0);
    top.castShadow = true;
    top.receiveShadow = true;
    group.add(top);

    // Steel frame apron & legs
    const legGeo = trackGeo(new THREE.BoxGeometry(0.032, dH - 0.028, 0.032));
    for (const lx of [-dDep / 2 + 0.04, dDep / 2 - 0.04]) {
      for (const lz of [-dLen / 2 + 0.04, dLen / 2 - 0.04]) {
        const leg = new THREE.Mesh(legGeo, frameBlackMat);
        leg.position.set(lx, (dH - 0.028) / 2, lz);
        leg.castShadow = true;
        group.add(leg);
      }
      // Side stretcher bar
      const zStretcher = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.024, 0.024, dLen - 0.08)),
        frameBlackMat
      );
      zStretcher.position.set(lx, 0.2, 0);
      group.add(zStretcher);
    }
    for (const lz of [-dLen / 2 + 0.04, dLen / 2 - 0.04]) {
      const xStretcher = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(dDep - 0.08, 0.024, 0.024)),
        frameBlackMat
      );
      xStretcher.position.set(0, 0.2, lz);
      group.add(xStretcher);
    }

    if (options.isMainDesk) {
      // Bright red cloth mat + sticker laptop + book stack + pens
      const redCloth = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.38, 0.008, 0.44)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0xc92529, roughness: 0.92 }))
      );
      redCloth.position.set(-0.04, dH + 0.004, -0.25);
      redCloth.rotation.y = 0.08;
      redCloth.receiveShadow = true;
      group.add(redCloth);

      const laptop = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.24, 0.016, 0.34)),
        trackMat(new THREE.MeshStandardMaterial({ map: textures.laptopStickers, roughness: 0.35 }))
      );
      laptop.position.set(-0.02, dH + 0.016, -0.25);
      laptop.rotation.y = 0.26;
      laptop.castShadow = true;
      group.add(laptop);

      // Book stack
      const lowerBook = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.18, 0.024, 0.24)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0x354354, roughness: 0.78 }))
      );
      lowerBook.position.set(0.02, dH + 0.012, 0.24);
      lowerBook.rotation.y = -0.18;
      lowerBook.castShadow = true;

      const topBook = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.165, 0.022, 0.22)),
        trackMat(new THREE.MeshStandardMaterial({ map: textures.bookCover, roughness: 0.7 }))
      );
      topBook.position.set(0.02, dH + 0.035, 0.23);
      topBook.rotation.y = -0.34;
      topBook.castShadow = true;
      group.add(lowerBook, topBook);

      // Two pens beside the books
      const penGeo = trackGeo(new THREE.CylinderGeometry(0.004, 0.004, 0.14, 8));
      const pen1 = new THREE.Mesh(penGeo, frameBlackMat);
      pen1.rotation.z = Math.PI / 2;
      pen1.rotation.y = 0.25;
      pen1.position.set(-0.05, dH + 0.005, 0.09);
      const pen2 = new THREE.Mesh(
        penGeo,
        trackMat(new THREE.MeshStandardMaterial({ color: 0xd9a74a, roughness: 0.5 }))
      );
      pen2.rotation.z = Math.PI / 2;
      pen2.rotation.y = -0.15;
      pen2.position.set(0.02, dH + 0.005, 0.06);
      group.add(pen1, pen2);
    } else {
      // Sculpted light-blue canvas backpack with fabric ridges on Desk #2 (from 16869, 16843)
      const packGroup = createSculptedBackpack();
      packGroup.position.set(0.02, dH, 0.24);
      packGroup.rotation.y = 0.12;
      group.add(packGroup);
    }

    addContactShadow(group, dDep + 0.14, dLen + 0.14);
    return group;
  }

  // =========================================================
  // 4. PLACE FURNITURE IN EXACT ROOM COORDINATES
  // =========================================================

  // Bunk Bed #1 (Front-Right corner, running along X against Front wall +Z)
  const bunk1 = createBunkBed({ isFrontBunk: true });
  bunk1.position.set(0.58, 0, halfL - 0.48); // X in [-0.39, 1.55], Z in [1.84, 2.76]
  root.add(bunk1);

  // Bunk Bed #2 (Back-Right corner, running along Z against Right wall +X)
  const bunk2 = createBunkBed({ isFrontBunk: false });
  bunk2.rotation.y = -Math.PI / 2;
  bunk2.position.set(halfW - 0.48, 0, -halfL + 0.99); // X in [0.64, 1.56], Z in [-2.76, -0.82]
  root.add(bunk2);

  // Locker #1 (Right wall between Desk #1 and Bunk Bed #2, doors face -X into open room)
  const locker1 = createLocker({ hasTopCup: true, maxOpenAngle: 1.5 });
  locker1.position.set(halfW - 0.27, 0, -0.26); // Doors face -X
  root.add(locker1);

  // Locker #2 (Front-Left corner against Front wall +Z beside Bunk #1, doors face -Z into room away from Bunk #1)
  const locker2 = createLocker({ hasLeaningBoard: true, maxOpenAngle: 1.04 });
  locker2.rotation.y = -Math.PI / 2;
  locker2.position.set(-halfW + 0.57, 0, halfL - 0.27);
  root.add(locker2);

  // Desk #1 (Right wall, between Bunk Bed #1 and Locker #1)
  const desk1 = createDesk({ isMainDesk: true });
  desk1.position.set(halfW - 0.35, 0, 0.8);
  root.add(desk1);

  // Two study chairs tucked at Desk #1 (open-back + hoop-back)
  const deskChair1 = createChair('open');
  deskChair1.rotation.y = Math.PI / 2 + 0.14;
  deskChair1.position.set(0.84, 0, 0.48);
  const deskChair2 = createChair('hoop');
  deskChair2.rotation.y = Math.PI / 2 - 0.08;
  deskChair2.position.set(0.86, 0, 1.02);
  root.add(deskChair1, deskChair2);

  // Desk #2 (Left wall under Window)
  const desk2 = createDesk({ isMainDesk: false });
  desk2.position.set(-halfW + 0.34, 0, 0.98);
  root.add(desk2);

  // Two spare chairs against Back wall (-Z)
  const backChair1 = createChair('open');
  backChair1.position.set(-0.96, 0, -halfL + 0.32);
  backChair1.rotation.y = 0.08;
  const backChair2 = createChair('open');
  backChair2.position.set(-0.22, 0, -halfL + 0.33);
  backChair2.rotation.y = -0.14;
  root.add(backChair1, backChair2);

  // =========================================================
  // 5. ROOM PROPS (Clothesline + White Shirt, Broom, Bottles, Slippers)
  // =========================================================

  // Diagonal Clothesline + Draped White Shirt
  const clotheslineGroup = new THREE.Group();
  const ropeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-halfW + 0.12, 1.72, -0.05),
    new THREE.Vector3(-0.35, 1.54, 0.08),
    new THREE.Vector3(0.45, 1.52, 0.18),
    new THREE.Vector3(halfW - 0.08, 1.63, 0.28),
  ]);
  const ropeGeo = trackGeo(new THREE.TubeGeometry(ropeCurve, 32, 0.0055, 6, false));
  const ropeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc9b44f, roughness: 0.85 })
  );
  const ropeMesh = new THREE.Mesh(ropeGeo, ropeMat);
  ropeMesh.castShadow = true;
  clotheslineGroup.add(ropeMesh);

  // Draped white cloth/T-shirt hanging over the clothesline with vertical fold ridges
  const shirtMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf0f1ef,
      bumpMap: textures.fabricCreaseBump,
      bumpScale: 0.012,
      roughness: 0.95,
      side: THREE.DoubleSide,
    })
  );
  const shirtGeo = deformWatertightBox(
    new THREE.BoxGeometry(0.36, 0.36, 0.048, 20, 18, 4),
    (x, y, z, out) => {
      const uy = Math.min(1, Math.max(0, (0.18 - y) / 0.36)); // 0 at top rope, 1 at bottom hem
      const drapePleat = 0.018 * Math.sin(x * 38.0) * (0.25 + 0.75 * uy);
      const hemWave = -0.045 * Math.pow(uy, 1.4) * Math.abs(Math.sin(x * 16.0 + 0.4));
      const pinchTop = 1 - 0.55 * (1 - uy);
      out.set(x * (0.94 + 0.1 * uy), y + hemWave - 0.18, z * pinchTop + drapePleat);
    }
  );
  const drapedShirt = new THREE.Mesh(shirtGeo, shirtMat);
  drapedShirt.position.set(-0.35, 1.54, 0.06);
  drapedShirt.rotation.y = -0.12;
  drapedShirt.castShadow = true;
  clotheslineGroup.add(drapedShirt);
  root.add(clotheslineGroup);

  // Green broom + 2 ridged water bottles beside the steel door along left (-X) wall
  const cornerProps = new THREE.Group();
  const broomGroup = new THREE.Group();
  broomGroup.rotation.order = 'ZXY';

  const bristleGeo = deformWatertightBox(
    new THREE.BoxGeometry(0.054, 0.068, 0.29, 4, 8, 28),
    (x, y, z, out) => {
      const ty = Math.min(1, Math.max(0, (y + 0.034) / 0.068)); // 0 at floor, 1 at plastic cap
      const uz = z / 0.145;
      const flareZ = 1.0 + 0.14 * (1 - ty);
      const flareX = 1.0 + 0.16 * (1 - ty);
      const tuftRidge = Math.sin(z * 165.0) * 0.0042 * (0.4 + 0.6 * (1 - ty));
      const sideBevel = 1.0 - 0.12 * Math.pow(Math.min(1, Math.abs(uz)), 2) * ty;
      const bottomWave = ty < 0.08 ? Math.max(0, Math.sin(z * 120.0) * 0.0018) : 0;
      out.set(
        x * flareX + Math.sign(x || 1) * tuftRidge,
        y + 0.034 + bottomWave,
        z * flareZ * sideBevel
      );
    }
  );
  const broomBristles = new THREE.Mesh(
    bristleGeo,
    trackMat(new THREE.MeshStandardMaterial({ color: 0x1b7a58, roughness: 0.86 }))
  );
  broomBristles.castShadow = true;
  broomBristles.receiveShadow = true;

  const broomCapGeo = deformWatertightBox(
    new THREE.BoxGeometry(0.062, 0.056, 0.265, 6, 8, 20),
    (x, y, z, out) => {
      const ty = Math.min(1, Math.max(0, (y + 0.028) / 0.056));
      const uz = Math.min(1, Math.abs(z / 0.1325));
      const archCrown = (1 - Math.pow(uz, 1.8)) * 0.016 * ty;
      const shoulderTaper = 1.0 - 0.14 * ty * Math.pow(uz, 2);
      const xRound = 1.0 - 0.22 * ty;
      out.set(x * xRound, y + 0.086 + archCrown, z * shoulderTaper);
    }
  );
  const broomCap = new THREE.Mesh(
    broomCapGeo,
    trackMat(new THREE.MeshStandardMaterial({ color: 0x165d45, roughness: 0.46, metalness: 0.06 }))
  );
  broomCap.castShadow = true;
  broomCap.receiveShadow = true;

  const broomCollar = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.017, 0.024, 0.055, 14)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x165d45, roughness: 0.48, metalness: 0.05 }))
  );
  broomCollar.position.set(0, 0.125, 0);
  broomCollar.castShadow = true;

  const woodHandleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9e7a4e, roughness: 0.78 }));
  const broomHandle = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.011, 0.0125, 1.24, 12)),
    woodHandleMat
  );
  broomHandle.position.set(0, 0.735, 0); // Bottom anchored 2.5 cm inside collar at y = 0.115
  broomHandle.castShadow = true;

  const handleCap = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.011, 10, 8)),
    woodHandleMat
  );
  handleCap.position.set(0, 1.355, 0);

  broomGroup.add(broomBristles, broomCap, broomCollar, broomHandle, handleCap);
  broomGroup.rotation.set(-0.04, 0.18, 0.138);
  broomGroup.position.set(-halfW + 0.21, 0.008, -1.16);
  cornerProps.add(broomGroup);
  addContactShadow(cornerProps, 0.4, 0.42, -halfW + 0.21, -1.16);

  for (const [idx, [bx, bz]] of ([
    [-halfW + 0.14, -1.56],
    [-halfW + 0.21, -1.44],
  ] as const).entries()) {
    const cornerBottle = createRidgedWaterBottle();
    cornerBottle.position.set(bx, 0, bz);
    cornerBottle.rotation.y = idx * 0.7;
    cornerProps.add(cornerBottle);
  }
  root.add(cornerProps);

  // Pair of sculpted perforated clogs with sole & vamp ridges between Bunk #1 and Desk #1
  const clog1 = createSculptedClog(true);
  clog1.rotation.y = 0.25;
  clog1.position.set(0.84, 0, 1.57);
  const clog2 = createSculptedClog(false);
  clog2.rotation.y = -0.14;
  clog2.position.set(0.76, 0, 1.43);
  root.add(clog1, clog2);

  // =========================================================
  // 5b. EXTERIOR ENTRANCE CORRIDOR (Room + Entrance Corridor Only)
  // =========================================================
  const exteriorGroup = new THREE.Group();
  const corridorW = 1.48;
  const corridorOuterX = -halfW - T - corridorW; // -3.22
  const balconyEndZ = 0.24;
  const corridorStartZ = -1.42;
  const corridorWallLen = balconyEndZ - corridorStartZ; // 1.66
  const corridorMidZ = (corridorStartZ + balconyEndZ) / 2; // -0.59

  const corridorFloorMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.concreteFloor,
      color: 0x8e867c,
      roughness: 0.88,
      metalness: 0.03,
    })
  );
  const railMetalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7c7974,
      roughness: 0.44,
      metalness: 0.65,
    })
  );
  const lowerFacadeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc8c0ae,
      roughness: 0.9,
      metalness: 0.0,
    })
  );

  // Entrance Corridor Concrete Slab (x: -3.22..-1.74, z: -1.42..0.24)
  const balconySlab = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(corridorW + 0.06, 0.14, corridorWallLen)),
    corridorFloorMat
  );
  balconySlab.position.set(-halfW - T - corridorW / 2, -0.07, corridorMidZ);
  balconySlab.receiveShadow = true;
  balconySlab.castShadow = true;
  exteriorGroup.add(balconySlab);

  // Entrance corridor ceiling & edge beams (toggleable on high overhead cutaway)
  const corridorSoffit = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(corridorW + 0.16, 0.08, corridorWallLen + 0.08)),
    ceilingMat
  );
  corridorSoffit.position.set(-halfW - T - corridorW / 2 - 0.04, H + 0.04, corridorMidZ);
  corridorSoffit.receiveShadow = true;
  wallGroups.exteriorCeiling.add(corridorSoffit);

  for (const beamZ of [balconyEndZ - 0.06, corridorStartZ + 0.06]) {
    const corridorHeaderBeam = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(corridorW + 0.16, 0.24, 0.16)),
      lowerFacadeMat
    );
    corridorHeaderBeam.position.set(-halfW - T - corridorW / 2 - 0.04, H - 0.12, beamZ);
    corridorHeaderBeam.castShadow = true;
    wallGroups.exteriorCeiling.add(corridorHeaderBeam);
  }
  root.add(wallGroups.exteriorCeiling);

  // 4-Bar Horizontal Metal Guardrail on both open corridor ends
  const railGroup = new THREE.Group();
  const railSpan = corridorW - 0.04;
  for (const railZ of [balconyEndZ - 0.04, corridorStartZ + 0.04]) {
    for (const ry of [0.24, 0.49, 0.74, 0.99]) {
      const bar = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.017, 0.017, railSpan, 12)),
        railMetalMat
      );
      bar.rotation.z = Math.PI / 2;
      bar.position.set(-halfW - T - corridorW / 2, ry, railZ);
      bar.castShadow = true;
      railGroup.add(bar);
    }
    for (const postX of [-halfW - T - 0.03, corridorOuterX + 0.08]) {
      const strap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.025, 0.92, 0.035)), railMetalMat);
      strap.position.set(postX, 0.55, railZ);
      railGroup.add(strap);
    }
  }
  exteriorGroup.add(railGroup);

  // Opposite Two-Tone Corridor Wall with "Paradox Paper.", "Playing gu..... B", "EX" & Switch
  const corridorWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.exteriorCorridorTextWall,
      roughness: 0.88,
      metalness: 0.0,
    })
  );
  const corridorOuterWall = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.16, H, corridorWallLen)),
    corridorWallMat
  );
  corridorOuterWall.position.set(corridorOuterX - 0.08, H / 2, corridorMidZ);
  corridorOuterWall.castShadow = true;
  corridorOuterWall.receiveShadow = true;
  wallGroups.exteriorCorridorWall.add(corridorOuterWall);

  // Square corridor light switch & lower round cover plate aligned to exteriorCorridorTextWall
  const extSwitchBox = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.025, 0.085, 0.085)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xddd9cf, roughness: 0.55 }))
  );
  extSwitchBox.position.set(corridorOuterX + 0.012, 1.15, -0.22);
  const extSwitchBtn = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.014, 0.046, 0.046)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xc2beb4, roughness: 0.5 }))
  );
  extSwitchBtn.position.set(corridorOuterX + 0.022, 1.15, -0.22);
  const roundCover = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.042, 0.042, 0.014, 14)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xe6e4de, roughness: 0.65 }))
  );
  roundCover.rotation.z = Math.PI / 2;
  roundCover.position.set(corridorOuterX + 0.008, 0.36, -0.06);
  wallGroups.exteriorCorridorWall.add(extSwitchBox, extSwitchBtn, roundCover);

  root.add(wallGroups.exteriorCorridorWall);

  root.add(exteriorGroup);

  // =========================================================
  // 6. ARCHITECTURAL MEASUREMENT WIREFRAMES (Toggleable)
  // =========================================================
  const measurementGroup = new THREE.Group();
  measurementGroup.visible = false;
  const lineMat = trackMat(
    new THREE.LineBasicMaterial({ color: 0xdbe2ea, transparent: true, opacity: 0.72 })
  );

  const addDimLine = (a: [number, number, number], b: [number, number, number]) => {
    const geo = trackGeo(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...a), new THREE.Vector3(...b)])
    );
    measurementGroup.add(new THREE.Line(geo, lineMat));
  };

  // Floor perimeter bounding frame & height axis ticks
  addDimLine([-halfW, 0.015, -halfL], [halfW, 0.015, -halfL]);
  addDimLine([halfW, 0.015, -halfL], [halfW, 0.015, halfL]);
  addDimLine([halfW, 0.015, halfL], [-halfW, 0.015, halfL]);
  addDimLine([-halfW, 0.015, halfL], [-halfW, 0.015, -halfL]);

  // Meter grid ticks across floor
  for (let z = -2; z <= 2; z += 1) {
    addDimLine([-halfW, 0.012, z], [halfW, 0.012, z]);
  }
  for (let x = -1; x <= 1; x += 1) {
    addDimLine([x, 0.012, -halfL], [x, 0.012, halfL]);
  }
  // Vertical height guide at Front-Left corner
  addDimLine([-halfW - 0.1, 0, halfL + 0.1], [-halfW - 0.1, H, halfL + 0.1]);

  root.add(measurementGroup);

  return {
    root,
    wallGroups,
    clickableMeshes,
    doorPivots: {
      entry: entryDoorPivot,
      lockers: lockerDoorPivots,
    },
    measurementGroup,
    disposables: { geometries, materials },
    ceilingLightEmissiveMat,
    windowGlassMat,
    doorGapGlowMat,
  };
}
