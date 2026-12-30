import * as THREE from 'three';
import { TextureLibrary } from './textures';
import { BoxCollider, InteractableItem, MinimapRect, MissionDef } from './types';
import { CharacterRig, createHanifCharacter } from './character';

export interface TrafficVehicle {
  group: THREE.Group;
  wheels: THREE.Object3D[];
  dir: 1 | -1;
  speed: number;
  currentSpeed: number;
  stopped: boolean;
  hornCooldown: number;
  minX: number;
  maxX: number;
  z: number;
}

export interface InteractiveNpc {
  id: string;
  name: string;
  role: string;
  greeting: string;
  rig: CharacterRig;
  x: number;
  z: number;
  color: string;
  xpDelta: number;
  moodDelta: number;
  isWalker?: boolean;
  walkerRef?: WalkingNpc;
}

export interface WalkingNpc {
  id: string;
  name: string;
  rig: CharacterRig;
  waypoints: Array<[number, number]>;
  targetIdx: number;
  speed: number;
  x: number;
  z: number;
  yaw: number;
  groundY: number;
  pauseTimer: number;
  exprTimer: number;
}

export interface WorldInstance {
  group: THREE.Group;
  colliders: BoxCollider[];
  interactables: InteractableItem[];
  missions: MissionDef[];
  mapRects: MinimapRect[];
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  spawn: { x: number; y: number; z: number; yaw: number };
  cutawayGroups: { mesh: THREE.Object3D; zone: BoxCollider }[];
  animatedFans: THREE.Object3D[];
  nightLights: THREE.PointLight[];
  lampBulbs: THREE.MeshStandardMaterial[];
  npcs: CharacterRig[];
  walkingNpcs: WalkingNpc[];
  interactiveNpcs: InteractiveNpc[];
  traffic: TrafficVehicle[];
  flagMesh?: THREE.Mesh;
  flagBasePos?: Float32Array;
  basketball?: {
    mesh: THREE.Mesh;
    pos: THREE.Vector3;
    vel: THREE.Vector3;
    shooting: boolean;
    restPos: THREE.Vector3;
    hoopTarget: THREE.Vector3;
  };
  surfaceAt: (x: number, z: number) => 'tile' | 'grass' | 'asphalt';
  groundHeightAt: (x: number, z: number) => number;
  beaconMeshes: Map<string, THREE.Group>;
}

// Helper: build road traffic vehicles (Sedan, Angkot Indonesia, SUV)
function createTrafficCar(kind: 'sedan' | 'angkot' | 'suv', color: number): { group: THREE.Group; wheels: THREE.Object3D[] } {
  const g = new THREE.Group();
  const wheels: THREE.Object3D[] = [];
  const bodyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.34, metalness: 0.42 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.16, metalness: 0.72 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x141618, roughness: 0.92 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.3, metalness: 0.8 });
  const headMat = new THREE.MeshBasicMaterial({ color: 0xfff7cc });
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

  const isAngkot = kind === 'angkot';
  const isSuv = kind === 'suv';
  const len = isAngkot ? 3.55 : isSuv ? 3.9 : 3.7;
  const width = isAngkot ? 1.56 : 1.66;
  const lowerH = isAngkot ? 0.85 : isSuv ? 0.72 : 0.62;
  const cabinH = isAngkot ? 0.95 : isSuv ? 0.72 : 0.56;
  const cabinLen = isAngkot ? 2.85 : isSuv ? 2.45 : 1.95;

  // Chassis
  const lower = new THREE.Mesh(new THREE.BoxGeometry(len, lowerH, width), bodyMat);
  lower.position.set(0, 0.34 + lowerH / 2, 0);
  lower.castShadow = true;
  lower.receiveShadow = true;
  g.add(lower);

  // Cabin
  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(cabinLen, cabinH, width - 0.12),
    isAngkot ? bodyMat : bodyMat
  );
  cabin.position.set(isAngkot ? -0.15 : -0.18, 0.34 + lowerH + cabinH / 2 - 0.04, 0);
  cabin.castShadow = true;
  g.add(cabin);

  // Windows band
  const win = new THREE.Mesh(new THREE.BoxGeometry(cabinLen + 0.04, cabinH * 0.56, width - 0.08), glassMat);
  win.position.set(isAngkot ? -0.15 : -0.18, 0.34 + lowerH + cabinH * 0.48, 0);
  g.add(win);

  // Angkot yellow/orange stripe
  if (isAngkot) {
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(len + 0.03, 0.16, width + 0.02),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b })
    );
    stripe.position.set(0, 0.72, 0);
    g.add(stripe);
  }

  // Headlights (+X front) & Taillights (-X rear)
  [-0.52, 0.52].forEach((lz) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.28), headMat);
    hl.position.set(len / 2 + 0.01, 0.68, lz);
    g.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.28), tailMat);
    tl.position.set(-len / 2 - 0.01, 0.68, lz);
    g.add(tl);
  });

  // Wheels
  const wGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 12);
  wGeo.rotateX(Math.PI / 2);
  const rGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.24, 10);
  rGeo.rotateX(Math.PI / 2);
  [len * 0.32, -len * 0.32].forEach((wx) => {
    [-width / 2 + 0.02, width / 2 - 0.02].forEach((wz) => {
      const wg = new THREE.Group();
      wg.position.set(wx, 0.32, wz);
      wg.add(new THREE.Mesh(wGeo, tireMat));
      wg.add(new THREE.Mesh(rGeo, rimMat));
      g.add(wg);
      wheels.push(wg);
    });
  });

  return { group: g, wheels };
}

// Helper: build a detailed Indonesian commuter scooter (Motor Matic)
function createMotorMatic(color: number, tex: TextureLibrary): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.28,
    metalness: 0.45,
  });
  const blackMat = new THREE.MeshStandardMaterial({ color: 0x1a1c1f, roughness: 0.85 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xbcc3c9, roughness: 0.25, metalness: 0.85 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x16181a, roughness: 0.92 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x222020, roughness: 0.78 });
  const lightMat = new THREE.MeshStandardMaterial({
    color: 0xfff3cc,
    emissive: 0xffe49e,
    emissiveIntensity: 0.35,
    roughness: 0.2,
  });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xc92a2a, emissive: 0x8a1111, emissiveIntensity: 0.3 });

  // Contact shadow
  const sh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 2.2),
    new THREE.MeshBasicMaterial({ map: tex.contactShadow, transparent: true, depthWrite: false, opacity: 0.55 })
  );
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.02;
  g.add(sh);

  // Wheels
  [-0.62, 0.62].forEach((wz) => {
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.075, 10, 20), tireMat);
    tire.rotation.y = Math.PI / 2;
    tire.position.set(0, 0.31, wz);
    tire.castShadow = true;
    g.add(tire);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.08, 12), metalMat);
    rim.rotation.z = Math.PI / 2;
    rim.position.set(0, 0.31, wz);
    g.add(rim);
  });

  // Floorboard & lower chassis
  const floor = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.95), blackMat);
  floor.position.set(0, 0.36, -0.05);
  floor.castShadow = true;
  g.add(floor);

  // Rear body fairing
  const rear = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.38, 0.85), bodyMat);
  rear.position.set(0, 0.6, -0.45);
  rear.castShadow = true;
  g.add(rear);

  // Seat
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.13, 0.72), seatMat);
  seat.position.set(0, 0.84, -0.38);
  seat.castShadow = true;
  g.add(seat);

  // Front shield apron
  const shield = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.24), bodyMat);
  shield.position.set(0, 0.72, 0.44);
  shield.rotation.x = -0.22;
  shield.castShadow = true;
  g.add(shield);

  // Steering neck & handlebar
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.36, 8), blackMat);
  neck.position.set(0, 0.96, 0.48);
  neck.rotation.x = -0.2;
  g.add(neck);
  const headUnit = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.18, 0.18), bodyMat);
  headUnit.position.set(0, 1.12, 0.47);
  headUnit.castShadow = true;
  g.add(headUnit);
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.78, 8), metalMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 1.12, 0.42);
  g.add(bar);

  // Mirrors
  [-0.3, 0.3].forEach((mx) => {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 6), blackMat);
    stem.position.set(mx, 1.24, 0.44);
    stem.rotation.z = mx < 0 ? 0.2 : -0.2;
    g.add(stem);
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.075, 0.025), blackMat);
    mirror.position.set(mx * 1.18, 1.34, 0.44);
    g.add(mirror);
  });

  // Headlight, taillight, exhaust
  const headlight = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.04), lightMat);
  headlight.position.set(0, 0.85, 0.59);
  headlight.rotation.x = -0.2;
  g.add(headlight);
  const taillight = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 0.04), tailMat);
  taillight.position.set(0, 0.68, -0.89);
  g.add(taillight);
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.78, 10), metalMat);
  exhaust.rotation.x = Math.PI / 2 - 0.18;
  exhaust.position.set(0.26, 0.36, -0.45);
  g.add(exhaust);

  return g;
}

// Helper: tropical Indonesian tree (Pohon Mangga / Peneduh)
function createTropicalTree(scale = 1, tex: TextureLibrary): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c422e, roughness: 0.94 });
  const leafDark = new THREE.MeshStandardMaterial({ color: 0x2f632e, roughness: 0.85 });
  const leafMid = new THREE.MeshStandardMaterial({ color: 0x3f7a38, roughness: 0.82 });
  const leafLight = new THREE.MeshStandardMaterial({ color: 0x589444, roughness: 0.78 });

  const sh = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4 * scale, 4.4 * scale),
    new THREE.MeshBasicMaterial({ map: tex.contactShadow, transparent: true, depthWrite: false, opacity: 0.4 })
  );
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.025;
  g.add(sh);

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22 * scale, 0.34 * scale, 2.7 * scale, 8), trunkMat);
  trunk.position.y = 1.35 * scale;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  const clusters = [
    { x: 0, y: 3.3, z: 0, r: 1.55, m: leafMid },
    { x: -1.0, y: 2.9, z: 0.5, r: 1.15, m: leafDark },
    { x: 1.05, y: 3.0, z: -0.4, r: 1.1, m: leafLight },
    { x: 0.2, y: 4.15, z: 0.35, r: 1.05, m: leafLight },
    { x: -0.5, y: 3.5, z: -0.85, r: 1.05, m: leafDark },
  ];
  clusters.forEach((c) => {
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(c.r * scale, 1), c.m);
    crown.position.set(c.x * scale, c.y * scale, c.z * scale);
    crown.castShadow = true;
    crown.receiveShadow = true;
    g.add(crown);
  });

  return g;
}

// Helper: potted Bougainvillea / tropical plant
function createBougainvilleaPot(withFlowers = true): THREE.Group {
  const g = new THREE.Group();
  const potMat = new THREE.MeshStandardMaterial({ color: 0xa65a38, roughness: 0.88 });
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.96 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3b7434, roughness: 0.8 });
  const flowerMat = new THREE.MeshStandardMaterial({ color: 0xd9488b, roughness: 0.72 });

  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.22, 0.44, 10), potMat);
  pot.position.y = 0.22;
  pot.castShadow = true;
  g.add(pot);
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 10), soilMat);
  soil.position.y = 0.43;
  g.add(soil);

  for (let i = 0; i < 3; i++) {
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28 - i * 0.04, 0), leafMat);
    bush.position.set((i - 1) * 0.14, 0.68 + i * 0.09, (i % 2 === 0 ? 1 : -1) * 0.08);
    bush.castShadow = true;
    g.add(bush);
  }
  if (withFlowers) {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const fl = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 0), flowerMat);
      fl.position.set(Math.cos(a) * 0.23, 0.78 + (i % 2) * 0.14, Math.sin(a) * 0.2);
      g.add(fl);
    }
  }
  return g;
}

// Helper: ceiling fan (Kipas Angin Gantung)
function createCeilingFan(): { group: THREE.Group; rotor: THREE.Group } {
  const group = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: 0xe6e4de, roughness: 0.35, metalness: 0.4 });
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.45, 8), metal);
  rod.position.y = -0.22;
  group.add(rod);

  const rotor = new THREE.Group();
  rotor.position.y = -0.45;
  group.add(rotor);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.12, 12), metal);
  rotor.add(hub);

  const bladeMat = new THREE.MeshStandardMaterial({ color: 0x5c3d24, roughness: 0.65 });
  for (let i = 0; i < 4; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.025, 0.14), bladeMat);
    const angle = (i * Math.PI) / 2;
    blade.position.set(Math.cos(angle) * 0.48, 0, Math.sin(angle) * 0.48);
    blade.rotation.y = -angle;
    blade.rotation.x = 0.08;
    rotor.add(blade);
  }
  return { group, rotor };
}

// Helper: subtle floating GTA-style interaction ring marker on ground
function createInteractBeacon(colorHex: string): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(colorHex),
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.72, 24), mat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;
  g.add(ring);

  const marker = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 0.36, 4),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(colorHex), transparent: true, opacity: 0.9 })
  );
  marker.rotation.x = Math.PI;
  marker.position.y = 1.9;
  marker.name = 'beaconCone';
  g.add(marker);
  return g;
}

// Helper: distant Indonesian neighborhood house silhouette for natural horizon perimeter
function createDistantHouse(x: number, z: number, rotY: number, wallColor: number, tex: TextureLibrary): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(8.5, 4.2, 7.5),
    new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.9 })
  );
  body.position.y = 2.1;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);
  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(6.9, 2.9, 4),
    new THREE.MeshStandardMaterial({ map: tex.clayRoof, bumpMap: tex.clayRoofBump, bumpScale: 0.08, roughness: 0.78 })
  );
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 5.6;
  roof.castShadow = true;
  g.add(roof);
  return g;
}

// Helper: Indonesian street lamp pole
function createStreetLamp(x: number, z: number, nightLights: THREE.PointLight[], lampBulbs: THREE.MeshStandardMaterial[]): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x3b4248, roughness: 0.5, metalness: 0.65 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 5.2, 8), poleMat);
  pole.position.y = 2.6;
  pole.castShadow = true;
  g.add(pole);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.09, 0.1), poleMat);
  arm.position.set(0.45, 5.1, 0);
  g.add(arm);
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff3d1,
    emissive: 0xffd27a,
    emissiveIntensity: 0.15,
    roughness: 0.25,
  });
  lampBulbs.push(bulbMat);
  const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.22), bulbMat);
  bulb.position.set(0.95, 5.02, 0);
  g.add(bulb);
  const pt = new THREE.PointLight(0xffd288, 0, 14, 1.8);
  pt.position.set(0.95, 4.7, 0);
  nightLights.push(pt);
  g.add(pt);
  return g;
}

function makeCollidableBox(
  parent: THREE.Group,
  colliders: BoxCollider[],
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  opts?: { castShadow?: boolean; receiveShadow?: boolean; noCollide?: boolean; label?: string }
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = opts?.castShadow ?? true;
  m.receiveShadow = opts?.receiveShadow ?? true;
  parent.add(m);
  if (!opts?.noCollide) {
    colliders.push({
      minX: x - w / 2,
      maxX: x + w / 2,
      minZ: z - d / 2,
      maxZ: z + d / 2,
      minY: y - h / 2,
      maxY: y + h / 2,
      label: opts?.label,
    });
  }
  return m;
}

/* =========================================================================
   MODE 1: RUMAH (Cozy Indonesian Suburban Home + Interior + Street)
   ========================================================================= */
export function buildHomeWorld(tex: TextureLibrary): WorldInstance {
  const group = new THREE.Group();
  const colliders: BoxCollider[] = [];
  const cutawayGroups: { mesh: THREE.Object3D; zone: BoxCollider }[] = [];
  const animatedFans: THREE.Object3D[] = [];
  const nightLights: THREE.PointLight[] = [];
  const lampBulbs: THREE.MeshStandardMaterial[] = [];
  const beaconMeshes = new Map<string, THREE.Group>();
  const mapRects: MinimapRect[] = [];

  // Shared PBR Materials
  const creamMat = new THREE.MeshStandardMaterial({ map: tex.plasterCream, roughness: 0.88 });
  const warmMat = new THREE.MeshStandardMaterial({ map: tex.plasterWarm, roughness: 0.88 });
  const sageMat = new THREE.MeshStandardMaterial({ map: tex.plasterSage, roughness: 0.88 });
  const stoneMat = new THREE.MeshStandardMaterial({ map: tex.stoneWall, roughness: 0.9 });
  const woodMat = new THREE.MeshStandardMaterial({ map: tex.woodTeak, roughness: 0.65 });
  const roofMat = new THREE.MeshStandardMaterial({
    map: tex.clayRoof,
    bumpMap: tex.clayRoofBump,
    bumpScale: 0.14,
    roughness: 0.78,
  });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x202428, roughness: 0.42, metalness: 0.78 });
  const ceramicMat = new THREE.MeshStandardMaterial({ map: tex.ceramicTile, roughness: 0.25, metalness: 0.05 });
  const terraceMat = new THREE.MeshStandardMaterial({ map: tex.terraceTile, roughness: 0.42 });

  // Natural expansive grass ground extending into horizon fog
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 180),
    new THREE.MeshStandardMaterial({ map: tex.grassField, roughness: 0.96 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  // Neighborhood Asphalt Street in front (z = 11.5 to 19)
  const roadTex = tex.asphaltRoad.clone();
  roadTex.needsUpdate = true;
  roadTex.rotation = Math.PI / 2;
  roadTex.center.set(0.5, 0.5);
  roadTex.repeat.set(1, 14);
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(160, 7.6),
    new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -1 })
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.02, 15.2);
  road.receiveShadow = true;
  group.add(road);
  mapRects.push({ x: 0, z: 15.2, w: 60, d: 7.6, color: '#3b4248' });

  // Paving block yard & driveway
  const yard = new THREE.Mesh(
    new THREE.BoxGeometry(15.6, 0.05, 8.2),
    new THREE.MeshStandardMaterial({ map: tex.pavingBlock, roughness: 0.86 })
  );
  yard.position.set(0, 0.025, 7.0);
  yard.receiveShadow = true;
  group.add(yard);
  mapRects.push({ x: 0, z: 7.0, w: 15.6, d: 8.2, color: '#91897d' });

  // Subtle drain curb along road
  makeCollidableBox(group, colliders, 15.6, 0.12, 0.3, 0, 0.06, 11.2, stoneMat, { noCollide: true });

  // Main House Platform (Interior ceramic floor)
  const houseFloor = new THREE.Mesh(new THREE.BoxGeometry(12.4, 0.24, 9.6), ceramicMat);
  houseFloor.position.set(-1.2, 0.12, -2.0);
  houseFloor.receiveShadow = true;
  group.add(houseFloor);
  mapRects.push({ x: -1.2, z: -2.0, w: 12.4, d: 9.6, color: '#dfd6c5' });

  // Decorative Front Terrace (Teras Rumah)
  const terrace = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.22, 3.0), terraceMat);
  terrace.position.set(-2.6, 0.11, 4.1);
  terrace.receiveShadow = true;
  group.add(terrace);
  mapRects.push({ x: -2.6, z: 4.1, w: 8.8, d: 3.0, color: '#c47b59' });

  // Carport side floor next to terrace
  const carport = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 0.06, 6.2),
    new THREE.MeshStandardMaterial({ map: tex.pavingBlock, roughness: 0.82 })
  );
  carport.position.set(4.6, 0.03, 5.2);
  carport.receiveShadow = true;
  group.add(carport);

  // Outer House Walls (height 3.4m)
  const wallH = 3.4;
  const wallY = 0.24 + wallH / 2;
  // Back wall
  makeCollidableBox(group, colliders, 12.4, wallH, 0.26, -1.2, wallY, -6.7, creamMat);
  // Left wall
  makeCollidableBox(group, colliders, 0.26, wallH, 9.6, -7.27, wallY, -2.0, creamMat);
  // Right wall
  makeCollidableBox(group, colliders, 0.26, wallH, 9.6, 4.87, wallY, -2.0, creamMat);
  // Front wall split for wide open doorway at x = -2.2..-0.4
  makeCollidableBox(group, colliders, 4.9, wallH, 0.26, -4.95, wallY, 2.7, creamMat);
  makeCollidableBox(group, colliders, 5.0, wallH, 0.26, 2.45, wallY, 2.7, creamMat);
  // Door header
  makeCollidableBox(group, colliders, 2.5, 0.95, 0.28, -1.3, 3.16, 2.7, creamMat, { noCollide: true });

  // Front wooden double door panels (open inward invitingly!)
  const doorFrameL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.5, 0.3), woodMat);
  doorFrameL.position.set(-2.5, 1.49, 2.7);
  group.add(doorFrameL);
  const doorFrameR = doorFrameL.clone();
  doorFrameR.position.x = -0.08;
  group.add(doorFrameR);
  const doorLeafL = new THREE.Mesh(new THREE.BoxGeometry(1.05, 2.4, 0.08), woodMat);
  doorLeafL.position.set(-2.45, 1.44, 2.15);
  doorLeafL.rotation.y = Math.PI / 2 - 0.15;
  group.add(doorLeafL);

  // Front Windows with frames
  [-5.2, 2.4].forEach((wx) => {
    const winMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.9, 1.45),
      new THREE.MeshStandardMaterial({ map: tex.windowGlass, roughness: 0.18, metalness: 0.35 })
    );
    winMesh.position.set(wx, 1.9, 2.84);
    group.add(winMesh);
  });

  // Interior Partition Walls (Low enough / open walkways for smooth camera & movement)
  // Divide Bedroom (left back) from Living Room (center-right)
  makeCollidableBox(group, colliders, 0.22, 2.8, 4.4, -2.5, 1.64, -4.4, sageMat);
  // Divide Kitchen (right back) from Living Room
  makeCollidableBox(group, colliders, 0.22, 2.8, 4.2, 1.8, 1.64, -4.5, warmMat);

  // Terrace Pillars (Natural stone base + cream shaft)
  [-6.6, -2.8, 1.5].forEach((px) => {
    makeCollidableBox(group, colliders, 0.42, 1.1, 0.42, px, 0.77, 5.35, stoneMat);
    makeCollidableBox(group, colliders, 0.3, 2.0, 0.3, px, 2.32, 5.35, creamMat, { noCollide: true });
  });

  // Main Roof Group (fades out cleanly when Hanif enters the house!)
  const roofGroup = new THREE.Group();
  const mainRoof = new THREE.Mesh(new THREE.ConeGeometry(10.6, 3.3, 4), roofMat);
  mainRoof.rotation.y = Math.PI / 4;
  mainRoof.scale.set(1.06, 1, 0.92);
  mainRoof.position.set(-1.2, 5.32, -1.6);
  mainRoof.castShadow = true;
  roofGroup.add(mainRoof);
  // Terrace canopy roof
  const terraceRoof = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.22, 3.5), roofMat);
  terraceRoof.position.set(-2.6, 3.45, 4.2);
  terraceRoof.rotation.x = 0.2;
  terraceRoof.castShadow = true;
  roofGroup.add(terraceRoof);
  group.add(roofGroup);
  cutawayGroups.push({
    mesh: roofGroup,
    zone: { minX: -7.5, maxX: 5.0, minZ: -6.9, maxZ: 3.1 },
  });

  // Carport canopy over Motor Matic
  const cpFrame = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.14, 5.2), new THREE.MeshStandardMaterial({ color: 0x3b4952, roughness: 0.45, metalness: 0.6 }));
  cpFrame.position.set(5.4, 2.95, 4.8);
  cpFrame.rotation.z = -0.06;
  cpFrame.castShadow = true;
  group.add(cpFrame);
  makeCollidableBox(group, colliders, 0.14, 2.95, 0.14, 7.1, 1.47, 7.1, ironMat);
  makeCollidableBox(group, colliders, 0.14, 2.95, 0.14, 7.1, 1.47, 2.5, ironMat);

  // Park Hanif's Red Motor Matic in Carport
  const motor = createMotorMatic(0xc9302c, tex);
  motor.position.set(5.5, 0.04, 5.4);
  motor.rotation.y = 0.22;
  group.add(motor);
  colliders.push({ minX: 4.8, maxX: 6.2, minZ: 4.3, maxZ: 6.4 });

  // Living Room Furniture (Ruang Tamu)
  // Batik Rug
  const rug = new THREE.Mesh(
    new THREE.PlaneGeometry(3.6, 2.4),
    new THREE.MeshStandardMaterial({ map: tex.batikAccent, roughness: 0.92 })
  );
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(-0.3, 0.255, -0.3);
  group.add(rug);

  // Sage Green Sofa
  const sofaMat = new THREE.MeshStandardMaterial({ color: 0x456b5b, roughness: 0.88 });
  const cushionMat = new THREE.MeshStandardMaterial({ map: tex.batikAccent, roughness: 0.85 });
  makeCollidableBox(group, colliders, 2.6, 0.42, 0.95, -0.3, 0.45, -1.65, sofaMat);
  makeCollidableBox(group, colliders, 2.6, 0.65, 0.25, -0.3, 0.86, -2.02, sofaMat, { noCollide: true });
  makeCollidableBox(group, colliders, 0.22, 0.6, 0.95, -1.5, 0.72, -1.65, sofaMat, { noCollide: true });
  makeCollidableBox(group, colliders, 0.22, 0.6, 0.95, 0.9, 0.72, -1.65, sofaMat, { noCollide: true });
  [-1.0, 0.4].forEach((cx) => {
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.14), cushionMat);
    pillow.position.set(cx, 0.84, -1.78);
    pillow.rotation.z = cx < 0 ? 0.12 : -0.12;
    group.add(pillow);
  });

  // Coffee table + tea cup
  makeCollidableBox(group, colliders, 1.45, 0.42, 0.78, -0.3, 0.45, -0.45, woodMat);
  const teaCup = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.11, 10), new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.3 }));
  teaCup.position.set(-0.05, 0.72, -0.42);
  group.add(teaCup);

  // TV Stand & Flat-Screen TV
  makeCollidableBox(group, colliders, 2.2, 0.55, 0.55, -0.3, 0.52, 2.2, woodMat);
  const tvBody = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.98, 0.08), new THREE.MeshStandardMaterial({ color: 0x15181c, roughness: 0.35, metalness: 0.5 }));
  tvBody.position.set(-0.3, 1.32, 2.28);
  group.add(tvBody);
  const tvDisp = new THREE.Mesh(
    new THREE.PlaneGeometry(1.62, 0.88),
    new THREE.MeshBasicMaterial({ map: tex.tvScreen })
  );
  tvDisp.position.set(-0.3, 1.32, 2.235);
  tvDisp.rotation.y = Math.PI;
  group.add(tvDisp);

  // Ceiling fan in Living Room
  const livingFan = createCeilingFan();
  livingFan.group.position.set(-0.3, 3.55, -0.4);
  group.add(livingFan.group);
  animatedFans.push(livingFan.rotor);

  // Warm interior ceiling light for night time
  const livingLight = new THREE.PointLight(0xffdfb0, 0.45, 11, 1.6);
  livingLight.position.set(-0.3, 3.0, -0.4);
  nightLights.push(livingLight);
  group.add(livingLight);

  // Hanif's Bedroom (Left back room: x = -7..-2.6, z = -6.5..-2.2)
  // Bed (Kasur)
  makeCollidableBox(group, colliders, 1.75, 0.48, 2.25, -5.9, 0.48, -5.3, woodMat);
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.22, 2.1), new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.9 }));
  mattress.position.set(-5.9, 0.78, -5.3);
  group.add(mattress);
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.16, 1.35), new THREE.MeshStandardMaterial({ color: 0x2d6a6b, roughness: 0.88 }));
  blanket.position.set(-5.9, 0.84, -4.92);
  group.add(blanket);
  const pillowBed = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.18, 0.42), new THREE.MeshStandardMaterial({ color: 0xe6e0d4, roughness: 0.9 }));
  pillowBed.position.set(-5.9, 0.94, -6.05);
  group.add(pillowBed);

  // Study Desk + Interactive Laptop (Browser, VMware Player, Test OS, Sandbox)
  makeCollidableBox(group, colliders, 1.5, 0.76, 0.75, -3.55, 0.62, -5.95, woodMat);
  const laptopBase = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.032, 0.4), new THREE.MeshStandardMaterial({ color: 0x2b313a, metalness: 0.72, roughness: 0.28 }));
  laptopBase.position.set(-3.55, 1.02, -5.9);
  group.add(laptopBase);
  const laptopLid = new THREE.Mesh(
    new THREE.BoxGeometry(0.54, 0.36, 0.025),
    new THREE.MeshStandardMaterial({ color: 0x20252d, metalness: 0.65, roughness: 0.35 })
  );
  laptopLid.position.set(-3.55, 1.2, -6.08);
  laptopLid.rotation.x = -0.2;
  group.add(laptopLid);
  const laptopScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.5, 0.31),
    new THREE.MeshBasicMaterial({ map: tex.laptopDesktop })
  );
  laptopScreen.position.set(-3.55, 1.2, -6.064);
  laptopScreen.rotation.x = -0.2;
  group.add(laptopScreen);
  // Desk chair
  makeCollidableBox(group, colliders, 0.52, 0.45, 0.52, -3.55, 0.46, -5.15, new THREE.MeshStandardMaterial({ color: 0x2a3138, roughness: 0.7 }));

  // Wardrobe (Lemari Pakaian)
  makeCollidableBox(group, colliders, 1.0, 2.1, 1.5, -6.55, 1.29, -2.5, woodMat);

  // Kitchen (Right back room: x = 2.0..4.7, z = -6.5..-2.2)
  const counterMat = new THREE.MeshStandardMaterial({ color: 0xd9d4c7, roughness: 0.38 });
  makeCollidableBox(group, colliders, 2.6, 0.88, 0.8, 3.35, 0.68, -6.1, counterMat);
  // Gas stove
  const stove = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 0.58), new THREE.MeshStandardMaterial({ color: 0x222629, metalness: 0.7, roughness: 0.32 }));
  stove.position.set(3.2, 1.16, -6.08);
  group.add(stove);
  // Blue Indonesian Water Gallon (Galon Aqua-style)
  const gallon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.19, 0.52, 12),
    new THREE.MeshStandardMaterial({ color: 0x2b82c9, roughness: 0.25, transparent: true, opacity: 0.86 })
  );
  gallon.position.set(4.25, 1.38, -6.05);
  group.add(gallon);
  // Fridge (Kulkas 2 Pintu)
  makeCollidableBox(group, colliders, 0.82, 1.95, 0.8, 4.28, 1.21, -4.4, new THREE.MeshStandardMaterial({ color: 0xcfd6dc, metalness: 0.5, roughness: 0.3 }));
  // Dining table
  makeCollidableBox(group, colliders, 1.4, 0.76, 0.9, 3.2, 0.62, -1.6, woodMat);

  // Terrace Potted Plants & Bench
  const pot1 = createBougainvilleaPot(true);
  pot1.position.set(-5.8, 0.22, 4.65);
  group.add(pot1);
  const pot2 = createBougainvilleaPot(true);
  pot2.position.set(1.0, 0.22, 4.65);
  group.add(pot2);
  makeCollidableBox(group, colliders, 1.6, 0.48, 0.55, -4.5, 0.46, 3.3, woodMat);

  // Front Fence & Pillars with House Number NO. 17
  makeCollidableBox(group, colliders, 5.2, 1.45, 0.24, -5.2, 0.72, 10.95, creamMat);
  makeCollidableBox(group, colliders, 5.0, 1.45, 0.24, 5.3, 0.72, 10.95, creamMat);
  // Natural stone gate pillars
  makeCollidableBox(group, colliders, 0.65, 1.95, 0.65, -2.35, 0.97, 10.95, stoneMat);
  makeCollidableBox(group, colliders, 0.65, 1.95, 0.65, 2.55, 0.97, 10.95, stoneMat);
  // House plaque on left pillar + Perumahan Griya Tanjung Wahid Gandus gate sign
  const plaque = new THREE.Mesh(
    new THREE.PlaneGeometry(0.54, 0.28),
    new THREE.MeshBasicMaterial({ map: tex.houseNumber })
  );
  plaque.position.set(-2.35, 1.45, 11.29);
  group.add(plaque);

  const housingArchL = makeCollidableBox(group, colliders, 0.48, 3.6, 0.48, -3.9, 1.8, 11.0, stoneMat);
  const housingArchR = makeCollidableBox(group, colliders, 0.48, 3.6, 0.48, 4.1, 1.8, 11.0, stoneMat);
  void housingArchL;
  void housingArchR;
  const housingBanner = new THREE.Mesh(
    new THREE.BoxGeometry(8.6, 1.35, 0.28),
    new THREE.MeshStandardMaterial({ map: tex.housingSign, roughness: 0.45 })
  );
  housingBanner.position.set(0.1, 3.85, 11.0);
  housingBanner.castShadow = true;
  group.add(housingBanner);
  // Open wrought iron gate panels
  const gateL = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.45, 0.08), ironMat);
  gateL.position.set(-2.35, 0.75, 9.7);
  gateL.rotation.y = Math.PI / 2 - 0.15;
  group.add(gateL);
  const gateR = gateL.clone();
  gateR.position.set(2.55, 0.75, 9.7);
  gateR.rotation.y = -Math.PI / 2 + 0.15;
  group.add(gateR);

  // Side yard fences
  makeCollidableBox(group, colliders, 0.26, 1.8, 22.0, -7.8, 0.9, 0.0, creamMat);
  makeCollidableBox(group, colliders, 0.26, 1.8, 22.0, 7.8, 0.9, 0.0, creamMat);
  makeCollidableBox(group, colliders, 15.8, 1.8, 0.26, 0.0, 0.9, -10.9, creamMat);

  // Lush Tropical Trees & Street Lamps
  const treeCoords = [
    [-11.5, 4.5, 1.15],
    [11.8, 3.0, 1.25],
    [-12.5, -6.5, 1.3],
    [12.5, -8.5, 1.2],
    [-5.5, 22.5, 1.1],
    [10.5, 22.8, 1.18],
    [-19.5, 21.5, 1.25],
    [22.0, -2.0, 1.35],
    [-21.0, -3.0, 1.25],
    [0, -18.5, 1.4],
  ];
  treeCoords.forEach(([tx, tz, sc]) => {
    const tr = createTropicalTree(sc, tex);
    tr.position.set(tx, 0, tz);
    group.add(tr);
  });

  // Distant Indonesian neighbor houses so outer world feels alive and natural
  group.add(createDistantHouse(-18.5, -1.5, 0, 0xe8d8c0, tex));
  group.add(createDistantHouse(18.5, -2.0, 0, 0xc7d6c3, tex));
  group.add(createDistantHouse(-12, 27.5, Math.PI, 0xe5c9b3, tex));
  group.add(createDistantHouse(4, 28.0, Math.PI, 0xd8dfd0, tex));
  group.add(createDistantHouse(20, 27.5, Math.PI, 0xe8dec8, tex));

  // Street lamps along the Indonesian road
  group.add(createStreetLamp(-7.8, 11.4, nightLights, lampBulbs));
  group.add(createStreetLamp(7.8, 11.4, nightLights, lampBulbs));

  // Interactive Stations for Mode Rumah
  const interactables: InteractableItem[] = [
    {
      id: 'home_plants',
      label: 'Tanaman Bougenville',
      actionText: 'Siram Tanaman',
      x: -5.3,
      y: 0.22,
      z: 5.1,
      radius: 2.0,
      color: '#22c55e',
      type: 'activity',
      moodDelta: 12,
      xpDelta: 25,
      message: 'Tanaman teras jadi segar dan bermekaran! Mood +12, XP +25',
      animation: 'interact',
    },
    {
      id: 'home_motor',
      label: 'Motor Matic Merah',
      actionText: 'Cek & Klakson Motor',
      x: 4.3,
      y: 0.05,
      z: 5.4,
      radius: 2.3,
      color: '#f59e0b',
      type: 'vehicle',
      moodDelta: 10,
      xpDelta: 20,
      message: 'Tin tin! Mesin motor matic siap dipakai jalan sore. Mood +10',
      animation: 'wave',
    },
    {
      id: 'home_tv',
      label: 'Sofa & TV Ruang Tamu',
      actionText: 'Nonton TV Santai',
      x: -0.3,
      y: 0.25,
      z: -0.9,
      radius: 2.1,
      color: '#38bdf8',
      type: 'rest',
      energyDelta: 18,
      moodDelta: 18,
      xpDelta: 20,
      message: 'Asyik nonton berita pagi & hiburan di TV! Energy +18, Mood +18',
      animation: 'sit',
    },
    {
      id: 'home_kitchen',
      label: 'Dapur Keluarga',
      actionText: 'Bikin Es Teh & Mie',
      x: 3.1,
      y: 0.25,
      z: -4.9,
      radius: 2.1,
      color: '#f97316',
      type: 'activity',
      energyDelta: 35,
      moodDelta: 15,
      moneyDelta: -5000,
      xpDelta: 25,
      message: 'Segarnya es teh manis & mie instan hangat! Energy +35, -Rp5.000',
      animation: 'interact',
    },
    {
      id: 'home_laptop',
      label: 'Laptop Kamar Hanif',
      actionText: 'Buka Laptop (Browser & VM)',
      x: -3.55,
      y: 0.25,
      z: -4.6,
      radius: 2.0,
      color: '#a855f7',
      type: 'activity',
      energyDelta: -10,
      moodDelta: 12,
      moneyDelta: 15000,
      xpDelta: 55,
      message: 'Laptop aktif! Coba Browser, VMware Player, Test OS & Sandbox Aman.',
      animation: 'interact',
    },
    {
      id: 'home_bed',
      label: 'Kasur Hanif',
      actionText: 'Rebahan / Istirahat',
      x: -4.6,
      y: 0.25,
      z: -4.9,
      radius: 2.0,
      color: '#ec4899',
      type: 'rest',
      energyDelta: 100,
      moodDelta: 20,
      xpDelta: 15,
      message: 'Tidur siang sebentar bikin tenaga Hanif kembali 100%!',
      animation: 'sit',
    },
  ];

  interactables.forEach((item) => {
    const b = createInteractBeacon(item.color);
    b.position.set(item.x, item.y, item.z);
    group.add(b);
    beaconMeshes.set(item.id, b);
  });

  const missions: MissionDef[] = [
    { id: 'm_h1', interactId: 'home_plants', title: 'Siram bougenville di teras', done: false },
    { id: 'm_h2', interactId: 'home_tv', title: 'Santai nonton TV di sofa', done: false },
    { id: 'm_h3', interactId: 'home_kitchen', title: 'Bikin es teh manis di dapur', done: false },
    { id: 'm_h4', interactId: 'home_laptop', title: 'Belajar di meja laptop', done: false },
    { id: 'm_h5', interactId: 'home_motor', title: 'Cek motor matic di carport', done: false },
  ];

  // Hanif's Family (2 Ortu: Ayah Solihin & Ibu Aminah, 2 Saudara: Kakak Rizal & Adik Nadia)
  const homeNpcs: CharacterRig[] = [];
  const homeInteractiveNpcs: InteractiveNpc[] = [];
  const familyDefs: Array<{
    id: string;
    name: string;
    role: string;
    outfit: 'family_dad' | 'family_mom' | 'family_bro' | 'family_sis';
    x: number;
    y: number;
    z: number;
    yaw: number;
    skin: number;
    scale?: number;
    expr: 'senang' | 'santai' | 'semangat';
    color: string;
    greeting: string;
  }> = [
    {
      id: 'fam_ayah',
      name: 'Ayah Solihin',
      role: 'Orang Tua',
      outfit: 'family_dad',
      x: -3.2,
      y: 0.22,
      z: 3.65,
      yaw: 0.3,
      skin: 0xb68158,
      expr: 'santai',
      color: '#d97706',
      greeting: 'Ayah: "Assalamualaikum Hanif! Hati-hati kalau menyeberang jalan depan perumahan ya."',
    },
    {
      id: 'fam_ibu',
      name: 'Ibu Aminah',
      role: 'Orang Tua',
      outfit: 'family_mom',
      x: 2.85,
      y: 0.24,
      z: -3.4,
      yaw: -0.5,
      skin: 0xc9966f,
      expr: 'senang',
      color: '#ec4899',
      greeting: 'Ibu: "Sudah makan belum nak? Ibu baru bikin es teh manis & lauk hangat di dapur."',
    },
    {
      id: 'fam_kakak',
      name: 'Kakak Rizal',
      role: 'Kakak',
      outfit: 'family_bro',
      x: 1.45,
      y: 0.24,
      z: 0.35,
      yaw: -1.1,
      skin: 0xbf8a62,
      expr: 'semangat',
      color: '#38bdf8',
      greeting: 'Kakak: "Keren nih Hanif belajar VMware & YouTube Gaming di laptop kamar!"',
    },
    {
      id: 'fam_adik',
      name: 'Adik Nadia',
      role: 'Adik',
      outfit: 'family_sis',
      x: -1.5,
      y: 0.05,
      z: 7.1,
      yaw: 0.65,
      skin: 0xd4a481,
      scale: 0.85,
      expr: 'senang',
      color: '#facc15',
      greeting: 'Adik: "Kak Hanif! Main bareng dong, nanti Nadia mau nonton video YouTube Kakak!"',
    },
  ];
  familyDefs.forEach((f) => {
    const rig = createHanifCharacter(f.outfit, tex.contactShadow, {
      skinColor: f.skin,
      scale: f.scale,
      initialExpression: f.expr,
    });
    rig.root.position.set(f.x, f.y, f.z);
    rig.root.rotation.y = f.yaw;
    group.add(rig.root);
    homeNpcs.push(rig);
    homeInteractiveNpcs.push({
      id: f.id,
      name: f.name,
      role: f.role,
      greeting: f.greeting,
      rig,
      x: f.x,
      z: f.z,
      color: f.color,
      xpDelta: 20,
      moodDelta: 15,
    });
  });

  // Live Traffic in front of Perumahan Griya Tanjung Wahid Gandus (z = 13.5 eastbound, z = 16.9 westbound)
  const homeTraffic: TrafficVehicle[] = [];
  const homeCarDefs: Array<{ kind: 'sedan' | 'angkot' | 'suv'; color: number; x: number; z: number; dir: 1 | -1; speed: number }> = [
    { kind: 'angkot', color: 0x2563eb, x: -32, z: 13.5, dir: 1, speed: 6.2 },
    { kind: 'sedan', color: 0xdc2626, x: -4, z: 13.5, dir: 1, speed: 7.4 },
    { kind: 'suv', color: 0xe5e7eb, x: 26, z: 13.5, dir: 1, speed: 6.8 },
    { kind: 'sedan', color: 0x16a34a, x: 30, z: 16.9, dir: -1, speed: 7.0 },
    { kind: 'angkot', color: 0x0284c7, x: -16, z: 16.9, dir: -1, speed: 5.8 },
  ];
  homeCarDefs.forEach((cd) => {
    const built = createTrafficCar(cd.kind, cd.color);
    built.group.position.set(cd.x, 0.02, cd.z);
    built.group.rotation.y = cd.dir === 1 ? 0 : Math.PI;
    group.add(built.group);
    homeTraffic.push({
      group: built.group,
      wheels: built.wheels,
      dir: cd.dir,
      speed: cd.speed,
      currentSpeed: cd.speed,
      stopped: false,
      hornCooldown: 0,
      minX: -48,
      maxX: 48,
      z: cd.z,
    });
  });

  return {
    group,
    colliders,
    interactables,
    missions,
    mapRects,
    bounds: { minX: -14, maxX: 14, minZ: -9.8, maxZ: 18.2 },
    spawn: { x: 0.1, y: 0.05, z: 8.4, yaw: Math.PI },
    cutawayGroups,
    animatedFans,
    nightLights,
    lampBulbs,
    npcs: homeNpcs,
    walkingNpcs: [],
    interactiveNpcs: homeInteractiveNpcs,
    traffic: homeTraffic,
    surfaceAt: (x, z) => {
      if (z > 11.4) return 'asphalt';
      if (x > -7.3 && x < 5.0 && z > -6.8 && z < 5.6) return 'tile';
      if (Math.abs(x) < 7.8 && z > 5.0 && z <= 11.4) return 'tile';
      return 'grass';
    },
    groundHeightAt: (x, z) => {
      if (x > -7.2 && x < 4.9 && z > -6.7 && z < 2.8) return 0.24;
      if (x > -7.0 && x < 1.8 && z >= 2.8 && z < 5.6) return 0.22;
      if (Math.abs(x) < 7.8 && z >= 5.6 && z <= 11.2) return 0.05;
      return 0.0;
    },
    beaconMeshes,
  };
}

/* =========================================================================
   MODE 2: SEKOLAH (SMA IT Izzuddin — Courtyard, Flagpole, Class, Teacher, Students)
   ========================================================================= */
export function buildSchoolWorld(tex: TextureLibrary): WorldInstance {
  const group = new THREE.Group();
  const colliders: BoxCollider[] = [];
  const cutawayGroups: { mesh: THREE.Object3D; zone: BoxCollider }[] = [];
  const animatedFans: THREE.Object3D[] = [];
  const nightLights: THREE.PointLight[] = [];
  const lampBulbs: THREE.MeshStandardMaterial[] = [];
  const npcs: CharacterRig[] = [];
  const beaconMeshes = new Map<string, THREE.Group>();
  const mapRects: MinimapRect[] = [];

  const creamMat = new THREE.MeshStandardMaterial({ map: tex.plasterCream, roughness: 0.88 });
  const sageMat = new THREE.MeshStandardMaterial({ map: tex.plasterSage, roughness: 0.86 });
  const roofMat = new THREE.MeshStandardMaterial({
    map: tex.clayRoof,
    bumpMap: tex.clayRoofBump,
    bumpScale: 0.14,
    roughness: 0.78,
  });
  const woodMat = new THREE.MeshStandardMaterial({ map: tex.woodTeak, roughness: 0.68 });
  const clsFloorMat = new THREE.MeshStandardMaterial({ map: tex.classroomTile, roughness: 0.34 });
  const stoneMat = new THREE.MeshStandardMaterial({ map: tex.stoneWall, roughness: 0.9 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x3b4248, roughness: 0.4, metalness: 0.75 });
  const whiteMetalMat = new THREE.MeshStandardMaterial({ color: 0xe6e9ec, roughness: 0.3, metalness: 0.72 });

  // Expansive grass ground
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(200, 200),
    new THREE.MeshStandardMaterial({ map: tex.grassField, roughness: 0.96 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  // School Courtyard Paving Block Base
  const courtyard = new THREE.Mesh(
    new THREE.BoxGeometry(36, 0.05, 29),
    new THREE.MeshStandardMaterial({ map: tex.pavingBlock, roughness: 0.85 })
  );
  courtyard.position.set(0, 0.025, 1.5);
  courtyard.receiveShadow = true;
  group.add(courtyard);
  mapRects.push({ x: 0, z: 1.5, w: 36, d: 29, color: '#8f877b' });

  // Road in front of School Gate
  const roadTex = tex.asphaltRoad.clone();
  roadTex.needsUpdate = true;
  roadTex.rotation = Math.PI / 2;
  roadTex.center.set(0.5, 0.5);
  roadTex.repeat.set(1, 16);
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 7.8),
    new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -1 })
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.02, 20.5);
  road.receiveShadow = true;
  group.add(road);
  mapRects.push({ x: 0, z: 20.5, w: 60, d: 7.8, color: '#3b4248' });

  // Painted Concrete Basketball Court (Lapangan Basket & Upacara)
  const courtMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(18.5, 10.2),
    new THREE.MeshStandardMaterial({ map: tex.basketballCourt, roughness: 0.78, polygonOffset: true, polygonOffsetFactor: -1 })
  );
  courtMesh.rotation.x = -Math.PI / 2;
  courtMesh.position.set(0.5, 0.06, 4.2);
  courtMesh.receiveShadow = true;
  group.add(courtMesh);
  mapRects.push({ x: 0.5, z: 4.2, w: 18.5, d: 10.2, color: '#b95a3d' });

  // Two Basketball Hoops (Ring Basket Sekolah)
  const buildHoop = (hx: number, hz: number, facing: 1 | -1) => {
    const hg = new THREE.Group();
    hg.position.set(hx, 0.05, hz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 3.6, 10), metalMat);
    pole.position.y = 1.8;
    pole.castShadow = true;
    hg.add(pole);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.14, 0.14), metalMat);
    arm.position.set(facing * 0.52, 3.45, 0);
    hg.add(arm);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 1.15, 1.65),
      new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.28, metalness: 0.1 })
    );
    board.position.set(facing * 1.05, 3.35, 0);
    board.castShadow = true;
    hg.add(board);
    const boardInner = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 0.45, 0.58),
      new THREE.MeshBasicMaterial({ color: 0xe6492d })
    );
    boardInner.position.set(facing * 1.05, 3.22, 0);
    hg.add(boardInner);
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.27, 0.032, 8, 18),
      new THREE.MeshStandardMaterial({ color: 0xe8590c, metalness: 0.65, roughness: 0.3 })
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.set(facing * 1.38, 3.05, 0);
    hg.add(rim);
    const net = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.16, 0.42, 10, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true })
    );
    net.position.set(facing * 1.38, 2.84, 0);
    hg.add(net);
    group.add(hg);
    colliders.push({ minX: hx - 0.3, maxX: hx + 0.3, minZ: hz - 0.3, maxZ: hz + 0.3 });
  };
  buildHoop(-9.2, 4.2, 1);
  buildHoop(10.2, 4.2, -1);

  // Interactive 3D Basketball
  const ballRest = new THREE.Vector3(7.4, 0.28, 4.2);
  const ballMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 16, 16),
    new THREE.MeshStandardMaterial({ color: 0xe66b22, roughness: 0.58 })
  );
  ballMesh.position.copy(ballRest);
  ballMesh.castShadow = true;
  group.add(ballMesh);

  // Tall Flagpole + Animated Waving Merah Putih Flag!
  const fpX = 0.5;
  const fpZ = -2.2;
  makeCollidableBox(group, colliders, 2.2, 0.35, 2.2, fpX, 0.18, fpZ, stoneMat);
  const fpStep = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.28, 1.4), new THREE.MeshStandardMaterial({ color: 0xd9d4c9, roughness: 0.7 }));
  fpStep.position.set(fpX, 0.48, fpZ);
  group.add(fpStep);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.095, 10.6, 12), whiteMetalMat);
  pole.position.set(fpX, 5.7, fpZ);
  pole.castShadow = true;
  group.add(pole);
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), new THREE.MeshStandardMaterial({ color: 0xd9b24c, metalness: 0.9, roughness: 0.2 }));
  finial.position.set(fpX, 11.05, fpZ);
  group.add(finial);

  const flagGeo = new THREE.PlaneGeometry(2.6, 1.72, 16, 8);
  flagGeo.translate(1.3, 0, 0);
  const flagBasePos = new Float32Array(flagGeo.attributes.position.array);
  const flagMesh = new THREE.Mesh(
    flagGeo,
    new THREE.MeshStandardMaterial({ map: tex.merahPutih, side: THREE.DoubleSide, roughness: 0.8 })
  );
  flagMesh.position.set(fpX, 9.95, fpZ);
  flagMesh.castShadow = true;
  group.add(flagMesh);

  // MAIN SCHOOL BUILDING (Gedung Kelas 2 Lantai + Koridor Terbuka)
  const bldgZ = -9.6;
  // Floor & Corridor Deck
  const floorDeck = new THREE.Mesh(new THREE.BoxGeometry(28.0, 0.26, 8.8), clsFloorMat);
  floorDeck.position.set(0, 0.13, bldgZ);
  floorDeck.receiveShadow = true;
  group.add(floorDeck);
  mapRects.push({ x: 0, z: bldgZ, w: 28, d: 8.8, color: '#cbd5c0' });

  // Open Classroom XI IPA 1 on the ground floor (center: x = -6..6)
  // Back wall
  makeCollidableBox(group, colliders, 28.0, 4.0, 0.3, 0, 2.26, bldgZ - 4.2, creamMat);
  // Left & Right side walls of open classroom
  makeCollidableBox(group, colliders, 0.3, 4.0, 6.2, -13.85, 2.26, bldgZ - 1.1, creamMat);
  makeCollidableBox(group, colliders, 0.3, 4.0, 6.2, 13.85, 2.26, bldgZ - 1.1, creamMat);
  // Inner room partitions leaving wide open XI IPA 1 front corridor!
  makeCollidableBox(group, colliders, 0.26, 3.8, 6.0, -6.4, 2.16, bldgZ - 1.1, sageMat);
  makeCollidableBox(group, colliders, 0.26, 3.8, 6.0, 6.4, 2.16, bldgZ - 1.1, sageMat);
  // Low front classroom side walls (leaving wide entrance x = -2.2..2.2)
  makeCollidableBox(group, colliders, 4.2, 1.35, 0.22, -4.3, 0.94, bldgZ + 1.85, sageMat);
  makeCollidableBox(group, colliders, 4.2, 1.35, 0.22, 4.3, 0.94, bldgZ + 1.85, sageMat);
  // Windows on left/right wings
  [-10.2, 10.2].forEach((wx) => {
    makeCollidableBox(group, colliders, 6.8, 3.8, 0.28, wx, 2.16, bldgZ + 1.85, creamMat);
    const win = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 1.65),
      new THREE.MeshStandardMaterial({ map: tex.windowGlass, roughness: 0.2, metalness: 0.35 })
    );
    win.position.set(wx, 2.35, bldgZ + 2.0);
    group.add(win);
  });

  // Corridor Sage-Green Pillars
  for (let px = -13.2; px <= 13.2; px += 4.4) {
    makeCollidableBox(group, colliders, 0.42, 4.0, 0.42, px, 2.26, bldgZ + 4.15, sageMat);
  }

  // Classroom Props: Green Chalkboard, Garuda Emblem, Teacher Desk, Student Desks & Chairs!
  const boardMesh = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 2.1, 0.1),
    new THREE.MeshStandardMaterial({ map: tex.chalkboard, roughness: 0.85 })
  );
  boardMesh.position.set(0, 2.25, bldgZ - 3.98);
  group.add(boardMesh);
  const garudaMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.92, 0.92),
    new THREE.MeshBasicMaterial({ map: tex.garudaWall })
  );
  garudaMesh.position.set(0, 3.72, bldgZ - 4.0);
  group.add(garudaMesh);

  // Teacher desk
  makeCollidableBox(group, colliders, 1.7, 0.78, 0.82, 2.8, 0.65, bldgZ - 2.85, woodMat);
  // Student desks (2 rows of 3)
  [-3.8, -1.2, 1.4].forEach((dx) => {
    [-0.95, 0.55].forEach((dz) => {
      makeCollidableBox(group, colliders, 1.25, 0.72, 0.58, dx, 0.62, bldgZ + dz, woodMat);
      makeCollidableBox(group, colliders, 0.95, 0.42, 0.42, dx, 0.47, bldgZ + dz + 0.56, woodMat, { noCollide: true });
    });
  });

  // Ceiling Fans inside classroom
  [-2.5, 2.5].forEach((fx) => {
    const f = createCeilingFan();
    f.group.position.set(fx, 4.05, bldgZ - 0.8);
    group.add(f.group);
    animatedFans.push(f.rotor);
  });

  // Classroom interior light
  const clsLight = new THREE.PointLight(0xfff1d6, 0.45, 16, 1.5);
  clsLight.position.set(0, 3.6, bldgZ - 1.0);
  nightLights.push(clsLight);
  group.add(clsLight);

  // Second Floor & Clay Tile Roof (fades cleanly when Hanif walks inside classroom!)
  const upperFloorGroup = new THREE.Group();
  const floor2 = new THREE.Mesh(new THREE.BoxGeometry(28.4, 0.34, 9.2), creamMat);
  floor2.position.set(0, 4.35, bldgZ);
  floor2.castShadow = true;
  upperFloorGroup.add(floor2);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(28.2, 0.95, 0.2), sageMat);
  rail.position.set(0, 4.98, bldgZ + 4.4);
  upperFloorGroup.add(rail);
  const wall2 = new THREE.Mesh(new THREE.BoxGeometry(28.0, 3.4, 6.2), creamMat);
  wall2.position.set(0, 6.2, bldgZ - 1.2);
  wall2.castShadow = true;
  upperFloorGroup.add(wall2);
  for (let wx = -10.5; wx <= 10.5; wx += 5.25) {
    const w2 = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 1.45),
      new THREE.MeshStandardMaterial({ map: tex.windowGlass, roughness: 0.22 })
    );
    w2.position.set(wx, 6.2, bldgZ + 1.92);
    upperFloorGroup.add(w2);
  }
  // Long Indonesian clay-tile roof (prism via rotated box slopes)
  const roofSlopeF = new THREE.Mesh(new THREE.BoxGeometry(30.2, 0.28, 6.2), roofMat);
  roofSlopeF.position.set(0, 8.95, bldgZ + 2.1);
  roofSlopeF.rotation.x = 0.44;
  roofSlopeF.castShadow = true;
  upperFloorGroup.add(roofSlopeF);
  const roofSlopeB = new THREE.Mesh(new THREE.BoxGeometry(30.2, 0.28, 6.2), roofMat);
  roofSlopeB.position.set(0, 8.95, bldgZ - 2.1);
  roofSlopeB.rotation.x = -0.44;
  roofSlopeB.castShadow = true;
  upperFloorGroup.add(roofSlopeB);
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(30.4, 0.35, 0.45), roofMat);
  ridge.position.set(0, 10.22, bldgZ);
  upperFloorGroup.add(ridge);
  group.add(upperFloorGroup);
  cutawayGroups.push({
    mesh: upperFloorGroup,
    zone: { minX: -6.4, maxX: 6.4, minZ: bldgZ - 4.2, maxZ: bldgZ + 3.0 },
  });

  // Kantin Sekolah (Right side: x = 14.0, z = 4.2)
  const kantinX = 14.2;
  const kantinZ = 3.2;
  makeCollidableBox(group, colliders, 5.2, 3.0, 0.28, kantinX + 2.2, 1.5, kantinZ - 3.6, creamMat);
  makeCollidableBox(group, colliders, 0.28, 3.0, 7.6, kantinX + 4.7, 1.5, kantinZ, creamMat);
  makeCollidableBox(group, colliders, 1.2, 1.0, 5.8, kantinX + 1.8, 0.5, kantinZ, woodMat);
  const canteenBannerMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 1.25, 6.6),
    new THREE.MeshStandardMaterial({ map: tex.canteenBanner, roughness: 0.55 })
  );
  canteenBannerMesh.position.set(kantinX + 1.15, 2.95, kantinZ);
  canteenBannerMesh.rotation.y = Math.PI;
  group.add(canteenBannerMesh);
  const kantinRoof = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.22, 8.2), roofMat);
  kantinRoof.position.set(kantinX + 2.4, 3.55, kantinZ);
  kantinRoof.rotation.z = 0.16;
  kantinRoof.castShadow = true;
  group.add(kantinRoof);
  mapRects.push({ x: kantinX + 2.4, z: kantinZ, w: 4.8, d: 8.2, color: '#c84b31' });
  // Bench in front of canteen
  makeCollidableBox(group, colliders, 0.55, 0.45, 3.2, kantinX - 0.1, 0.23, kantinZ, woodMat);

  // Papan Mading Sekolah (Left side corridor: x = -13.2, z = 1.0)
  makeCollidableBox(group, colliders, 0.18, 2.2, 0.18, -14.2, 1.1, 1.0, metalMat);
  makeCollidableBox(group, colliders, 0.18, 2.2, 0.18, -14.2, 1.1, 3.2, metalMat);
  const madingMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 1.65, 2.3),
    new THREE.MeshStandardMaterial({ map: tex.madingBoard, roughness: 0.7 })
  );
  madingMesh.position.set(-14.2, 1.55, 2.1);
  group.add(madingMesh);

  // Parkiran Motor Siswa (Left yard)
  [-14.6, -12.8].forEach((mx, i) => {
    const m = createMotorMatic(i === 0 ? 0x1e3a5f : 0x2f5e41, tex);
    m.position.set(mx, 0.04, 11.2);
    m.rotation.y = Math.PI - 0.1;
    group.add(m);
    colliders.push({ minX: mx - 0.65, maxX: mx + 0.65, minZ: 10.2, maxZ: 12.2 });
  });

  // Grand School Gate ("SMA NEGERI 1 NUSANTARA")
  makeCollidableBox(group, colliders, 12.5, 1.85, 0.45, -11.5, 0.92, 16.0, creamMat);
  makeCollidableBox(group, colliders, 12.5, 1.85, 0.45, 11.5, 0.92, 16.0, creamMat);
  // Gate pillars
  makeCollidableBox(group, colliders, 1.1, 4.4, 1.1, -4.8, 2.2, 16.0, stoneMat);
  makeCollidableBox(group, colliders, 1.1, 4.4, 1.1, 4.8, 2.2, 16.0, stoneMat);
  // Overhead School Sign Banner
  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(11.4, 2.2, 0.38),
    new THREE.MeshStandardMaterial({ map: tex.schoolSign, roughness: 0.45 })
  );
  signBoard.position.set(0, 4.9, 16.0);
  signBoard.castShadow = true;
  group.add(signBoard);

  // Perimeter Walls
  makeCollidableBox(group, colliders, 0.4, 2.1, 31.0, -17.9, 1.05, 1.0, creamMat);
  makeCollidableBox(group, colliders, 0.4, 2.1, 31.0, 17.9, 1.05, 1.0, creamMat);
  makeCollidableBox(group, colliders, 36.2, 2.1, 0.4, 0, 1.05, -14.2, creamMat);

  // Shady Tropical Trees inside & around School
  [
    [-14.8, -3.5, 1.25],
    [12.5, -2.5, 1.15],
    [-22.5, 8.0, 1.35],
    [22.5, 7.0, 1.3],
    [-22.5, -6.5, 1.4],
    [22.5, -8.5, 1.35],
    [-11.5, 27.5, 1.25],
    [11.5, 27.5, 1.28],
    [0, -21.0, 1.45],
  ].forEach(([tx, tz, sc]) => {
    const tr = createTropicalTree(sc, tex);
    tr.position.set(tx, 0, tz);
    group.add(tr);
  });

  // Distant Indonesian buildings for natural horizon
  group.add(createDistantHouse(-24, 28, Math.PI, 0xe8dec8, tex));
  group.add(createDistantHouse(-6, 29, Math.PI, 0xcad6c2, tex));
  group.add(createDistantHouse(18, 28, Math.PI, 0xe4ceb7, tex));

  // School Yard Lamps
  group.add(createStreetLamp(-6.2, 15.2, nightLights, lampBulbs));
  group.add(createStreetLamp(6.2, 15.2, nightLights, lampBulbs));

  // NPC Schoolmates wearing Seragam Putih Abu-Abu + Pak Guru in classroom!
  const schoolInteractiveNpcs: InteractiveNpc[] = [];
  const npcConfigs: {
    id: string;
    name: string;
    role: string;
    outfit: 'npc_boy' | 'npc_girl' | 'teacher';
    x: number;
    z: number;
    yaw: number;
    skin: number;
    expr: 'senang' | 'santai' | 'semangat';
    greeting: string;
  }[] = [
    {
      id: 'stu_raka',
      name: 'Raka',
      role: 'Siswa XI IPA 1',
      outfit: 'npc_boy',
      x: -3.2,
      z: -3.2,
      yaw: 0.45,
      skin: 0xc28b63,
      expr: 'semangat',
      greeting: 'Raka: "Gas Hanif! Abis pelajaran nanti kita main basket di lapangan ya!"',
    },
    {
      id: 'stu_siti',
      name: 'Siti',
      role: 'Siswa XI IPA 1',
      outfit: 'npc_girl',
      x: -1.9,
      z: -3.8,
      yaw: -0.35,
      skin: 0xd1a17b,
      expr: 'senang',
      greeting: 'Siti: "Assalamualaikum Hanif! Jangan lupa tugas Matematika dikumpul ya."',
    },
    {
      id: 'stu_fajar',
      name: 'Fajar',
      role: 'Siswa XI IPA 2',
      outfit: 'npc_boy',
      x: 12.2,
      z: 3.4,
      yaw: -Math.PI / 2,
      skin: 0xb9825c,
      expr: 'santai',
      greeting: 'Fajar: "Bakso di Kantin Sehat enak banget hari ini, cobain deh!"',
    },
    {
      id: 'stu_dina',
      name: 'Dina',
      role: 'Siswa XI IPA 1',
      outfit: 'npc_girl',
      x: -1.2,
      z: bldgZ - 0.1,
      yaw: Math.PI,
      skin: 0xd4a481,
      expr: 'senang',
      greeting: 'Dina: "Aku udah subscribe channel YouTube Hanif lho! Seru banget konten Limbo PC-nya!"',
    },
    // Pak Guru standing in front of chalkboard inside XI IPA 1
    {
      id: 'teacher_ahmad',
      name: 'Pak Ahmad',
      role: 'Guru XI IPA 1',
      outfit: 'teacher',
      x: 2.1,
      z: bldgZ - 2.25,
      yaw: -0.25,
      skin: 0xc08a62,
      expr: 'senang',
      greeting: 'Pak Ahmad: "Selamat pagi Hanif! Siap belajar bersama di SMA IT Izzuddin?"',
    },
  ];
  npcConfigs.forEach((cfg) => {
    const npc = createHanifCharacter(cfg.outfit, tex.contactShadow, {
      skinColor: cfg.skin,
      initialExpression: cfg.expr,
    });
    npc.root.position.set(cfg.x, cfg.z < bldgZ + 4.3 ? 0.26 : 0.05, cfg.z);
    npc.root.rotation.y = cfg.yaw;
    group.add(npc.root);
    npcs.push(npc);
    if (cfg.outfit !== 'teacher') {
      schoolInteractiveNpcs.push({
        id: cfg.id,
        name: cfg.name,
        role: cfg.role,
        greeting: cfg.greeting,
        rig: npc,
        x: cfg.x,
        z: cfg.z,
        color: '#38bdf8',
        xpDelta: 15,
        moodDelta: 12,
      });
    }
  });

  // Walking Student NPCs strolling around SMA IT Izzuddin!
  const walkingNpcs: WalkingNpc[] = [];
  const walkerDefs: Array<{
    id: string;
    name: string;
    outfit: 'npc_boy' | 'npc_girl';
    skin: number;
    speed: number;
    groundY: number;
    expr: 'senang' | 'santai' | 'semangat';
    greeting: string;
    waypoints: Array<[number, number]>;
  }> = [
    {
      id: 'walk_dimas',
      name: 'Dimas',
      outfit: 'npc_boy',
      skin: 0xbf8961,
      speed: 2.15,
      groundY: 0.05,
      expr: 'semangat',
      greeting: 'Dimas: "Eh Hanif! Tadi lihat aku upload GTA 5 juga gak?"',
      waypoints: [
        [-11.5, 11.2],
        [-3.5, 11.2],
        [4.5, 11.2],
        [11.2, 8.2],
        [11.2, -1.5],
        [-10.5, -1.5],
      ],
    },
    {
      id: 'walk_alya',
      name: 'Alya',
      outfit: 'npc_girl',
      skin: 0xd4a580,
      speed: 1.9,
      groundY: 0.05,
      expr: 'senang',
      greeting: 'Alya: "Suasana SMA IT Izzuddin pagi ini adem banget ya!"',
      waypoints: [
        [10.8, 10.6],
        [1.5, 10.8],
        [-9.2, 10.8],
        [-10.6, 5.2],
        [-10.6, -2.2],
      ],
    },
    {
      id: 'walk_bima',
      name: 'Bima',
      outfit: 'npc_boy',
      skin: 0xb67e55,
      speed: 2.35,
      groundY: 0.26,
      expr: 'santai',
      greeting: 'Bima: "Abis ini pelajaran Informatika, asyik!"',
      waypoints: [
        [-11.8, bldgZ + 3.2],
        [11.8, bldgZ + 3.2],
      ],
    },
    {
      id: 'walk_zahra',
      name: 'Zahra',
      outfit: 'npc_girl',
      skin: 0xcf9b74,
      speed: 2.0,
      groundY: 0.26,
      expr: 'senang',
      greeting: 'Zahra: "Halo Hanif! Semangat terus belajar dan ngontennya ya."',
      waypoints: [
        [10.5, bldgZ + 2.8],
        [-10.5, bldgZ + 2.8],
      ],
    },
    {
      id: 'walk_farhan',
      name: 'Farhan',
      outfit: 'npc_boy',
      skin: 0xc7916a,
      speed: 2.05,
      groundY: 0.05,
      expr: 'semangat',
      greeting: 'Farhan: "Bro, ajarin dong cara setting Limbo PC Emulator di HP!"',
      waypoints: [
        [12.0, 6.2],
        [12.0, -3.6],
        [4.0, -3.8],
        [11.8, -0.5],
      ],
    },
    {
      id: 'walk_putri',
      name: 'Putri',
      outfit: 'npc_girl',
      skin: 0xd8aa85,
      speed: 1.8,
      groundY: 0.05,
      expr: 'santai',
      greeting: 'Putri: "Kalau mau nyebrang jalan hati-hati ya, mobilnya lagi ramai!"',
      waypoints: [
        [-6.5, 13.8],
        [6.5, 13.8],
      ],
    },
  ];
  walkerDefs.forEach((wd) => {
    const rig = createHanifCharacter(wd.outfit, tex.contactShadow, {
      skinColor: wd.skin,
      initialExpression: wd.expr,
    });
    const [sx, sz] = wd.waypoints[0];
    rig.root.position.set(sx, wd.groundY, sz);
    group.add(rig.root);
    const wObj: WalkingNpc = {
      id: wd.id,
      name: wd.name,
      rig,
      waypoints: wd.waypoints,
      targetIdx: 1 % wd.waypoints.length,
      speed: wd.speed,
      x: sx,
      z: sz,
      yaw: 0,
      groundY: wd.groundY,
      pauseTimer: 0,
      exprTimer: 2 + Math.random() * 4,
    };
    walkingNpcs.push(wObj);
    schoolInteractiveNpcs.push({
      id: wd.id,
      name: wd.name,
      role: 'Siswa SMA IT Izzuddin',
      greeting: wd.greeting,
      rig,
      x: sx,
      z: sz,
      color: '#38bdf8',
      xpDelta: 15,
      moodDelta: 12,
      isWalker: true,
      walkerRef: wObj,
    });
  });

  // Live Road Traffic outside SMA IT Izzuddin Gate (z = 18.7 eastbound, z = 22.3 westbound)
  const schoolTraffic: TrafficVehicle[] = [];
  const schoolCarDefs: Array<{ kind: 'sedan' | 'angkot' | 'suv'; color: number; x: number; z: number; dir: 1 | -1; speed: number }> = [
    { kind: 'sedan', color: 0xeab308, x: -38, z: 18.7, dir: 1, speed: 8.2 },
    { kind: 'angkot', color: 0x0ea5e9, x: -8, z: 18.7, dir: 1, speed: 6.4 },
    { kind: 'suv', color: 0x334155, x: 24, z: 18.7, dir: 1, speed: 7.5 },
    { kind: 'angkot', color: 0x10b981, x: 40, z: 22.3, dir: -1, speed: 6.2 },
    { kind: 'sedan', color: 0xef4444, x: 8, z: 22.3, dir: -1, speed: 8.0 },
    { kind: 'suv', color: 0xf8fafc, x: -24, z: 22.3, dir: -1, speed: 7.1 },
  ];
  schoolCarDefs.forEach((cd) => {
    const built = createTrafficCar(cd.kind, cd.color);
    built.group.position.set(cd.x, 0.02, cd.z);
    built.group.rotation.y = cd.dir === 1 ? 0 : Math.PI;
    group.add(built.group);
    schoolTraffic.push({
      group: built.group,
      wheels: built.wheels,
      dir: cd.dir,
      speed: cd.speed,
      currentSpeed: cd.speed,
      stopped: false,
      hornCooldown: 0,
      minX: -54,
      maxX: 54,
      z: cd.z,
    });
  });

  // Interactive Stations for Mode Sekolah
  const interactables: InteractableItem[] = [
    {
      id: 'school_flag',
      label: 'Tiang Bendera Merah Putih',
      actionText: 'Hormat Bendera',
      x: 0.5,
      y: 0.05,
      z: 0.2,
      radius: 2.3,
      color: '#ef4444',
      type: 'activity',
      moodDelta: 15,
      xpDelta: 35,
      message: 'Siap gerak! Hormat kepada Sang Saka Merah Putih. XP +35, Mood +15',
      animation: 'salute',
    },
    {
      id: 'school_basket',
      label: 'Lapangan & Ring Basket',
      actionText: 'Lempar Bola Basket',
      x: 7.4,
      y: 0.05,
      z: 4.2,
      radius: 2.6,
      color: '#f97316',
      type: 'sport',
      energyDelta: -10,
      moodDelta: 22,
      xpDelta: 40,
      message: 'SWISH! Lemparan 3-poin Hanif melesat ke ring basket!',
      animation: 'shoot',
    },
    {
      id: 'school_class',
      label: 'Pak Guru & Kelas XI IPA 1',
      actionText: 'Belajar dengan Guru',
      x: 1.6,
      y: 0.26,
      z: bldgZ - 1.9,
      radius: 2.6,
      color: '#22c55e',
      type: 'npc',
      energyDelta: -8,
      moodDelta: 12,
      xpDelta: 40,
      message: 'Pak Guru: "Ayo Hanif, kita mulai sesi belajar SMA IT Izzuddin!"',
      animation: 'interact',
    },
    {
      id: 'school_canteen',
      label: 'Kantin Sehat & Jujur',
      actionText: 'Jajan Bakso & Es Jeruk',
      x: 13.0,
      y: 0.05,
      z: 3.2,
      radius: 2.4,
      color: '#f59e0b',
      type: 'rest',
      energyDelta: 40,
      moodDelta: 22,
      moneyDelta: -15000,
      xpDelta: 20,
      message: 'Nikmatnya bakso urat & es jeruk kantin sekolah! Energy +40, -Rp15.000',
      animation: 'interact',
    },
    {
      id: 'school_friend',
      label: 'Raka & Siti (Teman Kelas)',
      actionText: 'Ngobrol Santai',
      x: -2.5,
      y: 0.05,
      z: -2.6,
      radius: 2.4,
      color: '#38bdf8',
      type: 'npc',
      moodDelta: 18,
      xpDelta: 25,
      message: 'Raka: "Wih Hanif, PR Matematika nomor 3 udah belum? Habis ini basket yuk!"',
      animation: 'wave',
    },
    {
      id: 'school_mading',
      label: 'Papan Mading Sekolah',
      actionText: 'Baca Info OSIS',
      x: -12.8,
      y: 0.05,
      z: 2.1,
      radius: 2.2,
      color: '#a855f7',
      type: 'activity',
      moodDelta: 8,
      xpDelta: 30,
      message: 'Info OSIS: Turnamen Classmeeting Basket digelar Jumat minggu ini!',
      animation: 'interact',
    },
  ];

  interactables.forEach((item) => {
    const b = createInteractBeacon(item.color);
    b.position.set(item.x, item.y, item.z);
    group.add(b);
    beaconMeshes.set(item.id, b);
  });

  const missions: MissionDef[] = [
    { id: 'm_s1', interactId: 'school_flag', title: 'Hormat bendera Merah Putih', done: false },
    { id: 'm_s2', interactId: 'school_basket', title: 'Lempar bola di ring basket', done: false },
    { id: 'm_s3', interactId: 'school_class', title: 'Belajar bersama Pak Guru di kelas', done: false },
    { id: 'm_s4', interactId: 'school_friend', title: 'Sapa & ngobrol dengan teman', done: false },
    { id: 'm_s5', interactId: 'school_canteen', title: 'Jajan bakso di Kantin Sehat', done: false },
  ];

  return {
    group,
    colliders,
    interactables,
    missions,
    mapRects,
    bounds: { minX: -16.8, maxX: 16.8, minZ: -13.0, maxZ: 22.8 },
    spawn: { x: 0.0, y: 0.05, z: 12.8, yaw: Math.PI },
    cutawayGroups,
    animatedFans,
    nightLights,
    lampBulbs,
    npcs,
    walkingNpcs,
    interactiveNpcs: schoolInteractiveNpcs,
    traffic: schoolTraffic,
    flagMesh,
    flagBasePos,
    basketball: {
      mesh: ballMesh,
      pos: ballRest.clone(),
      vel: new THREE.Vector3(),
      shooting: false,
      restPos: ballRest.clone(),
      hoopTarget: new THREE.Vector3(8.82, 3.05, 4.2),
    },
    surfaceAt: (x, z) => {
      if (z > 16.4) return 'asphalt';
      if (z < bldgZ + 4.4 && Math.abs(x) < 14) return 'tile';
      if (Math.abs(x) < 18 && z >= -13 && z <= 16.4) return 'tile';
      return 'grass';
    },
    groundHeightAt: (x, z) => {
      if (Math.abs(x) < 14.0 && z > bldgZ - 4.4 && z < bldgZ + 4.4) return 0.26;
      if (Math.abs(x) < 18.0 && z >= -13.5 && z <= 16.0) return 0.05;
      return 0.0;
    },
    beaconMeshes,
  };
}
