import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createTextureLibrary, TextureLibrary } from './textures';
import { CharacterExpression, CharacterRig, createHanifCharacter } from './character';
import { buildHomeWorld, buildSchoolWorld, InteractiveNpc, WorldInstance } from './worlds';
import { soundEngine } from './audio';
import { GameMode, GameSettings, HudSnapshot, MissionDef, TimeOfDay } from './types';

// Reusable module-scope math objects (zero GC in loop)
const _camTarget = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _moveDir = new THREE.Vector3();

const TIME_CONFIG: Record<
  TimeOfDay,
  {
    label: string;
    clock: string;
    sky: number;
    sunColor: number;
    sunIntensity: number;
    sunPos: [number, number, number];
    hemiSky: number;
    hemiGround: number;
    hemiIntensity: number;
    fogDensity: number;
    nightFactor: number;
  }
> = {
  pagi: {
    label: 'Pagi Cerah',
    clock: '07:15',
    sky: 0x9cd0f0,
    sunColor: 0xfff0cc,
    sunIntensity: 1.9,
    sunPos: [26, 22, 18],
    hemiSky: 0xaad8ff,
    hemiGround: 0x7b6a4e,
    hemiIntensity: 0.72,
    fogDensity: 0.011,
    nightFactor: 0,
  },
  siang: {
    label: 'Siang Terik',
    clock: '12:30',
    sky: 0x76bbee,
    sunColor: 0xfff9ea,
    sunIntensity: 2.35,
    sunPos: [8, 38, 12],
    hemiSky: 0xbfe2ff,
    hemiGround: 0x8d7b5e,
    hemiIntensity: 0.85,
    fogDensity: 0.009,
    nightFactor: 0,
  },
  sore: {
    label: 'Sore Emas',
    clock: '16:45',
    sky: 0xe69f6b,
    sunColor: 0xffb36c,
    sunIntensity: 1.85,
    sunPos: [-28, 11, 14],
    hemiSky: 0xf4b68c,
    hemiGround: 0x5c4230,
    hemiIntensity: 0.62,
    fogDensity: 0.014,
    nightFactor: 0.35,
  },
  malam: {
    label: 'Malam Santai',
    clock: '20:10',
    sky: 0x0e1828,
    sunColor: 0x90b4e8,
    sunIntensity: 0.48,
    sunPos: [-16, 24, -14],
    hemiSky: 0x263954,
    hemiGround: 0x161b20,
    hemiIntensity: 0.38,
    fogDensity: 0.018,
    nightFactor: 1.0,
  },
};

export interface GameEngineHandle {
  loadMode: (mode: GameMode) => void;
  setSettings: (settings: GameSettings) => void;
  setPaused: (paused: boolean) => void;
  setActive: (active: boolean) => void;
  triggerInteract: () => void;
  triggerJump: () => void;
  toggleCameraMode: () => void;
  setTouchMove: (x: number, y: number, sprint?: boolean) => void;
  rotateCamera: (dx: number, dy: number) => void;
  setHoldingPhone: (holding: boolean) => void;
  grantReward: (xpDelta: number, moneyDelta: number, title: string, detail: string) => void;
  resetStats: () => void;
  dispose: () => void;
}

export function createGameEngine(
  container: HTMLDivElement,
  initialMode: GameMode,
  initialSettings: GameSettings,
  onHudUpdate: (snapshot: HudSnapshot) => void,
  onWebGLFallback?: () => void,
  onInteractSpecial?: (interactId: string) => void
): GameEngineHandle {
  // Software WebGL guard strictly for render cost & loop pacing
  const isSoftwareGl = (() => {
    try {
      const c = document.createElement('canvas');
      const gl = c.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      return true;
    }
  })();

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
  } catch {
    onWebGLFallback?.();
    return {
      loadMode: () => {},
      setSettings: () => {},
      setPaused: () => {},
      setActive: () => {},
      triggerInteract: () => {},
      triggerJump: () => {},
      toggleCameraMode: () => {},
      setTouchMove: () => {},
      rotateCamera: () => {},
      setHoldingPhone: () => {},
      grantReward: () => {},
      resetStats: () => {},
      dispose: () => {},
    };
  }

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = !isSoftwareGl && initialSettings.graphics !== 'low';
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

  const applyQuality = (q: GameSettings['graphics']) => {
    if (isSoftwareGl) {
      renderer.setPixelRatio(1);
      renderer.shadowMap.enabled = false;
      return;
    }
    const maxPr = q === 'high' ? Math.min(window.devicePixelRatio, 2) : q === 'medium' ? 1.25 : 0.85;
    renderer.setPixelRatio(maxPr);
    renderer.shadowMap.enabled = q !== 'low';
  };
  applyQuality(initialSettings.graphics);

  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const handleContextLost = (e: Event) => {
    e.preventDefault();
  };
  renderer.domElement.addEventListener('webglcontextlost', handleContextLost, false);

  const scene = new THREE.Scene();
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  pmremGenerator.dispose();

  const camera = new THREE.PerspectiveCamera(
    58,
    (container.clientWidth || window.innerWidth) / Math.max(container.clientHeight || window.innerHeight, 1),
    0.15,
    240
  );

  // Warm/Cool Lighting Rig
  const hemiLight = new THREE.HemisphereLight(0xaad8ff, 0x7b6a4e, 0.72);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff0cc, 1.9);
  sunLight.position.set(26, 22, 18);
  sunLight.castShadow = !isSoftwareGl;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 95;
  const sd = 26;
  sunLight.shadow.camera.left = -sd;
  sunLight.shadow.camera.right = sd;
  sunLight.shadow.camera.top = sd;
  sunLight.shadow.camera.bottom = -sd;
  sunLight.shadow.bias = -0.0006;
  sunLight.shadow.normalBias = 0.025;
  scene.add(sunLight);
  scene.add(sunLight.target);

  const rimLight = new THREE.DirectionalLight(0xbfd8f5, 0.35);
  rimLight.position.set(-18, 12, -22);
  scene.add(rimLight);

  scene.background = new THREE.Color(0x9cd0f0);
  scene.fog = new THREE.FogExp2(0x9cd0f0, 0.011);

  const textures: TextureLibrary = createTextureLibrary(renderer.capabilities.getMaxAnisotropy());

  // State
  let settings: GameSettings = { ...initialSettings };
  let mode: GameMode = initialMode;
  let world: WorldInstance | null = null;
  let player: CharacterRig | null = null;
  let active = false;
  let paused = false;

  // Player physics & progression
  const playerPos = new THREE.Vector3();
  const playerVel = new THREE.Vector3();
  let playerYaw = Math.PI;
  let targetYaw = Math.PI;
  let grounded = true;
  let energy = 92;
  let mood = 85;
  let money = 50000;
  let xp = 0;
  let basketballScore = 0;
  let toastSeq = 0;
  let activeToast: HudSnapshot['activeToast'] = null;
  let toastTimer = 0;
  const missionState: Record<GameMode, MissionDef[]> = {
    rumah: [],
    sekolah: [],
  };

  // Camera state
  let camYaw = 0;
  let camPitch = 0.34;
  let camDist = 6.8;
  let cameraMode: 'third' | 'close' = 'third';
  let isDragging = false;
  let lastPointerX = 0;
  let lastPointerY = 0;

  // Input state
  const keys = new Set<string>();
  const touchInput = { x: 0, y: 0, sprint: false };

  const applyTimeOfDay = (tod: TimeOfDay) => {
    const cfg = TIME_CONFIG[tod];
    scene.background = new THREE.Color(cfg.sky);
    scene.fog = new THREE.FogExp2(cfg.sky, cfg.fogDensity);
    sunLight.color.setHex(cfg.sunColor);
    sunLight.intensity = cfg.sunIntensity;
    sunLight.position.set(cfg.sunPos[0], cfg.sunPos[1], cfg.sunPos[2]);
    hemiLight.color.setHex(cfg.hemiSky);
    hemiLight.groundColor.setHex(cfg.hemiGround);
    hemiLight.intensity = cfg.hemiIntensity;
    if (world) {
      world.nightLights.forEach((l) => {
        l.intensity = cfg.nightFactor > 0 ? 1.8 * cfg.nightFactor : 0.2;
      });
      world.lampBulbs.forEach((m) => {
        m.emissiveIntensity = cfg.nightFactor > 0 ? 1.6 : 0.12;
      });
    }
  };

  const showToast = (title: string, detail: string, accent: string) => {
    toastSeq += 1;
    activeToast = { id: toastSeq, title, detail, accent };
    toastTimer = 3.6;
  };

  const NPC_EXPRESSIONS: CharacterExpression[] = [
    'senang',
    'senang',
    'santai',
    'santai',
    'semangat',
    'kaget',
    'sedih',
    'marah',
  ];

  const EXPR_LABEL: Record<CharacterExpression, string> = {
    senang: '😊 Senang',
    santai: '😌 Santai',
    semangat: '😄 Semangat',
    kaget: '😮 Kaget',
    sedih: '😢 Sedih',
    marah: '😠 Kesal',
  };

  let npcExprTimers: number[] = [];

  type NearestTarget =
    | { kind: 'item'; item: WorldInstance['interactables'][number] }
    | { kind: 'npc'; npc: InteractiveNpc; x: number; z: number };

  const getNearestTarget = (): NearestTarget | null => {
    if (!world) return null;
    let best: NearestTarget | null = null;
    let bestDist = Infinity;

    for (const item of world.interactables) {
      const dx = item.x - playerPos.x;
      const dz = item.z - playerPos.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= item.radius && dist < bestDist) {
        bestDist = dist;
        best = { kind: 'item', item };
      }
    }

    for (const npc of world.interactiveNpcs) {
      const nx = npc.walkerRef ? npc.walkerRef.x : npc.x;
      const nz = npc.walkerRef ? npc.walkerRef.z : npc.z;
      const dist = Math.hypot(nx - playerPos.x, nz - playerPos.z);
      if (dist <= 2.5 && dist < bestDist) {
        bestDist = dist;
        best = { kind: 'npc', npc, x: nx, z: nz };
      }
    }

    return best;
  };

  const getNearestInteract = () => {
    const t = getNearestTarget();
    if (!t) return null;
    if (t.kind === 'item') return t.item;
    return {
      id: t.npc.id,
      label: `${t.npc.name} (${t.npc.role})`,
      actionText: `Sapa ${t.npc.name}`,
      x: t.x,
      z: t.z,
      radius: 2.5,
      color: t.npc.color,
      message: t.npc.greeting,
    };
  };

  const emitHud = () => {
    if (!world) return;
    const nearby = getNearestInteract();
    const tCfg = TIME_CONFIG[settings.timeOfDay];
    const doneMap = new Map(missionState[mode].map((m) => [m.interactId, m.done]));
    const level = Math.floor(xp / 120) + 1;

    onHudUpdate({
      mode,
      playerX: playerPos.x,
      playerZ: playerPos.z,
      playerYaw,
      cameraYaw: camYaw,
      speed: Math.hypot(playerVel.x, playerVel.z),
      energy: Math.round(energy),
      mood: Math.round(mood),
      money,
      xp,
      level,
      timeLabel: tCfg.label,
      dayClock: tCfg.clock,
      nearbyInteract: nearby
        ? { id: nearby.id, label: nearby.label, actionText: nearby.actionText }
        : null,
      activeToast,
      missions: missionState[mode].map((m) => ({ ...m })),
      blips: world.interactables.map((i) => ({
        id: i.id,
        x: i.x,
        z: i.z,
        color: i.color,
        label: i.label,
        done: doneMap.get(i.id),
      })),
      mapRects: world.mapRects,
      worldBounds: world.bounds,
      paused,
      cameraMode,
      basketballScore,
    });
  };

  const loadMode = (nextMode: GameMode) => {
    mode = nextMode;
    if (world) {
      scene.remove(world.group);
    }
    if (player) {
      scene.remove(player.root);
    }

    world = nextMode === 'rumah' ? buildHomeWorld(textures) : buildSchoolWorld(textures);
    scene.add(world.group);
    npcExprTimers = world.npcs.map((_, i) => 2.5 + i * 1.1);

    if (missionState[nextMode].length === 0) {
      missionState[nextMode] = world.missions.map((m) => ({ ...m }));
    }

    // Create Hanif Solihin with the RIGHT outfit for the mode!
    player = createHanifCharacter(nextMode, textures.contactShadow);
    playerPos.set(world.spawn.x, world.spawn.y, world.spawn.z);
    playerVel.set(0, 0, 0);
    playerYaw = world.spawn.yaw;
    targetYaw = world.spawn.yaw;
    grounded = true;
    player.root.position.copy(playerPos);
    player.root.rotation.y = playerYaw;
    scene.add(player.root);

    // Orient camera behind Hanif smoothly
    camYaw = 0;
    camPitch = nextMode === 'rumah' ? 0.42 : 0.32;
    camDist = cameraMode === 'close' ? 4.4 : 6.8;
    _camTarget.set(playerPos.x, playerPos.y + 1.35, playerPos.z);
    camera.position.set(playerPos.x, playerPos.y + 4.2, playerPos.z + camDist);
    camera.lookAt(_camTarget);

    applyTimeOfDay(settings.timeOfDay);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    showToast(
      nextMode === 'rumah' ? 'Mode Rumah' : 'Mode Sekolah',
      nextMode === 'rumah'
        ? 'Hanif di Perumahan Griya Tanjung Wahid Gandus.'
        : 'Hanif berseragam putih abu-abu di SMA IT Izzuddin.',
      nextMode === 'rumah' ? '#22c55e' : '#f59e0b'
    );
    emitHud();
  };

  // Initial load
  loadMode(initialMode);

  // Input listeners
  const onKeyDown = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    keys.add(k);
    if (!active || paused) return;
    if (k === ' ') {
      e.preventDefault();
      triggerJump();
    } else if (k === 'e') {
      triggerInteract();
    } else if (k === 'c') {
      toggleCameraMode();
    }
  };
  const onKeyUp = (e: KeyboardEvent) => {
    keys.delete(e.key.toLowerCase());
  };

  const dom = renderer.domElement;
  const onPointerDown = (e: PointerEvent) => {
    if (!active || paused) return;
    isDragging = true;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    soundEngine.unlock();
  };
  const onPointerMove = (e: PointerEvent) => {
    if (!isDragging || !active || paused) return;
    const dx = e.clientX - lastPointerX;
    const dy = e.clientY - lastPointerY;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    rotateCamera(dx, dy);
  };
  const onPointerUp = () => {
    isDragging = false;
  };
  const onWheel = (e: WheelEvent) => {
    if (!active || paused) return;
    camDist = THREE.MathUtils.clamp(camDist + e.deltaY * 0.004, 3.4, 11.5);
  };
  const onContextMenu = (e: Event) => e.preventDefault();

  const onResize = () => {
    const w = container.clientWidth || window.innerWidth;
    const h = Math.max(container.clientHeight || window.innerHeight, 1);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('resize', onResize);
  dom.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  dom.addEventListener('wheel', onWheel, { passive: true });
  dom.addEventListener('contextmenu', onContextMenu);

  const rotateCamera = (dx: number, dy: number) => {
    const sens = 0.0055 * settings.sensitivity;
    camYaw -= dx * sens;
    const dir = settings.invertY ? -1 : 1;
    camPitch = THREE.MathUtils.clamp(camPitch + dy * sens * dir, 0.08, 1.15);
  };

  const triggerJump = () => {
    if (!grounded || !player) return;
    playerVel.y = 6.2;
    grounded = false;
    player.setExpression('semangat', 0.9);
    soundEngine.playJump();
  };

  const toggleCameraMode = () => {
    cameraMode = cameraMode === 'third' ? 'close' : 'third';
    camDist = cameraMode === 'close' ? 4.4 : 6.8;
    soundEngine.playClick();
    emitHud();
  };

  const triggerInteract = () => {
    if (!world || !player) return;
    const target = getNearestTarget();
    if (!target) return;

    if (target.kind === 'npc') {
      const { npc, x, z } = target;
      targetYaw = Math.atan2(x - playerPos.x, z - playerPos.z);

      // Pause walking student and face Hanif smoothly
      if (npc.walkerRef) {
        npc.walkerRef.pauseTimer = 2.8;
        npc.walkerRef.yaw = Math.atan2(playerPos.x - x, playerPos.z - z);
        npc.walkerRef.rig.root.rotation.y = npc.walkerRef.yaw;
      } else {
        npc.rig.root.rotation.y = Math.atan2(playerPos.x - x, playerPos.z - z);
      }

      const replyExpr: CharacterExpression = Math.random() < 0.5 ? 'senang' : 'semangat';
      npc.rig.triggerAction('wave', 1.8);
      npc.rig.setExpression(replyExpr, 3.8);

      player.triggerAction('wave', 1.4);
      player.setExpression('senang', 3.0);
      soundEngine.playInteract();

      xp += npc.xpDelta;
      mood = THREE.MathUtils.clamp(mood + npc.moodDelta, 0, 100);

      showToast(
        `${npc.name} · ${EXPR_LABEL[replyExpr]}`,
        `${npc.greeting} (+${npc.xpDelta} XP)`,
        npc.color
      );
      emitHud();
      return;
    }

    const item = target.item;
    // Face the interaction target smoothly
    targetYaw = Math.atan2(item.x - playerPos.x, item.z - playerPos.z);

    if (item.animation) {
      player.triggerAction(item.animation, item.animation === 'salute' ? 2.2 : 1.5);
    }
    player.setExpression(item.id === 'school_flag' ? 'semangat' : 'senang', 2.4);

    if (item.id === 'home_motor') {
      soundEngine.playHorn();
    } else if (item.id === 'school_basket' && world.basketball) {
      const b = world.basketball;
      b.shooting = true;
      b.pos.set(playerPos.x, playerPos.y + 1.55, playerPos.z);
      const dx = b.hoopTarget.x - b.pos.x;
      const dz = b.hoopTarget.z - b.pos.z;
      b.vel.set(dx * 1.18, 6.9, dz * 1.18);
      basketballScore += 3;
      soundEngine.playBounce();
    } else {
      soundEngine.playInteract();
    }

    if (item.moneyDelta) {
      money = Math.max(0, money + item.moneyDelta);
    }
    if (item.energyDelta) {
      energy = THREE.MathUtils.clamp(energy + item.energyDelta, 5, 100);
    }
    if (item.moodDelta) {
      mood = THREE.MathUtils.clamp(mood + item.moodDelta, 0, 100);
    }
    if (item.xpDelta) {
      xp += item.xpDelta;
    }

    // Mark mission done
    const list = missionState[mode];
    const m = list.find((entry) => entry.interactId === item.id);
    if (m && !m.done) {
      m.done = true;
    }

    showToast(item.actionText, item.message, item.color);
    emitHud();

    if (item.id === 'home_laptop' || item.id === 'school_class') {
      onInteractSpecial?.(item.id);
    }
  };

  // Smooth collision sliding helper
  const resolveCollisions = (x: number, z: number, radius = 0.34) => {
    if (!world) return { x, z };
    let nx = THREE.MathUtils.clamp(x, world.bounds.minX, world.bounds.maxX);
    let nz = THREE.MathUtils.clamp(z, world.bounds.minZ, world.bounds.maxZ);

    for (const c of world.colliders) {
      const closestX = THREE.MathUtils.clamp(nx, c.minX, c.maxX);
      const closestZ = THREE.MathUtils.clamp(nz, c.minZ, c.maxZ);
      const dx = nx - closestX;
      const dz = nz - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          const push = radius - dist;
          nx += (dx / dist) * push;
          nz += (dz / dist) * push;
        } else {
          // Inside box edge fallback
          const dl = Math.abs(nx - c.minX);
          const dr = Math.abs(c.maxX - nx);
          const dt = Math.abs(nz - c.minZ);
          const db = Math.abs(c.maxZ - nz);
          const min = Math.min(dl, dr, dt, db);
          if (min === dl) nx = c.minX - radius;
          else if (min === dr) nx = c.maxX + radius;
          else if (min === dt) nz = c.minZ - radius;
          else nz = c.maxZ + radius;
        }
      }
    }
    return { x: nx, z: nz };
  };

  // Game Loop with proper software-WebGL pacing
  let frameId = 0;
  let lastTime = performance.now();
  let elapsed = 0;
  let hudTimer = 0;
  let disposed = false;

  function afterDraw(cb: () => void) {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        frameId = window.setTimeout(cb, 80);
      }
    };
    frameId = window.setTimeout(poll, 5);
  }

  function tick() {
    if (disposed) return;
    const now = performance.now();
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    elapsed += dt;

    if (world && player) {
      // Animate ceiling fans
      world.animatedFans.forEach((fan) => {
        fan.rotation.y += dt * 5.2;
      });

      // Animate Merah Putih Flag waving smoothly
      if (world.flagMesh && world.flagBasePos) {
        const posAttr = world.flagMesh.geometry.attributes.position as THREE.BufferAttribute;
        const base = world.flagBasePos;
        for (let i = 0; i < posAttr.count; i++) {
          const bx = base[i * 3];
          const by = base[i * 3 + 1];
          const factor = bx / 2.6;
          const wave =
            Math.sin(bx * 2.4 - elapsed * 4.4) * 0.19 * factor +
            Math.cos(by * 1.8 - elapsed * 3.1) * 0.05 * factor;
          posAttr.setZ(i, wave);
        }
        posAttr.needsUpdate = true;
        world.flagMesh.geometry.computeVertexNormals();
      }

      // Animate interaction beacons bobbing
      world.beaconMeshes.forEach((b, id) => {
        const cone = b.getObjectByName('beaconCone');
        if (cone) {
          cone.position.y = 1.9 + Math.sin(elapsed * 3.2 + id.length) * 0.18;
          cone.rotation.y += dt * 1.9;
        }
      });

      // Animate NPC family members, schoolmates & Pak Guru with varied expressions
      world.npcs.forEach((npc, idx) => {
        if (npcExprTimers[idx] !== undefined) {
          npcExprTimers[idx] -= dt;
          if (npcExprTimers[idx] <= 0) {
            npcExprTimers[idx] = 4.2 + Math.random() * 5.0;
            if (npc.animState.expressionTimer <= 0) {
              const nextExpr = NPC_EXPRESSIONS[Math.floor(Math.random() * NPC_EXPRESSIONS.length)];
              npc.setExpression(nextExpr);
            }
          }
        }
        npc.updateAnimation(dt, 0, 4, true, elapsed + idx * 1.4);
      });

      // Animate walking student NPCs strolling around SMA IT Izzuddin (pause when greeted)
      world.walkingNpcs.forEach((w, idx) => {
        w.exprTimer -= dt;
        if (w.exprTimer <= 0) {
          w.exprTimer = 3.8 + Math.random() * 4.5;
          if (w.rig.animState.expressionTimer <= 0) {
            const nextExpr = NPC_EXPRESSIONS[Math.floor(Math.random() * NPC_EXPRESSIONS.length)];
            w.rig.setExpression(nextExpr);
          }
        }

        if (w.pauseTimer > 0) {
          w.pauseTimer -= dt;
          w.rig.updateAnimation(dt, 0, 3.0, true, elapsed + idx * 0.9);
          return;
        }

        const [tx, tz] = w.waypoints[w.targetIdx];
        const dx = tx - w.x;
        const dz = tz - w.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.35) {
          w.targetIdx = (w.targetIdx + 1) % w.waypoints.length;
        } else {
          const step = Math.min(dist, w.speed * dt);
          w.x += (dx / dist) * step;
          w.z += (dz / dist) * step;
          const desiredYaw = Math.atan2(dx, dz);
          let diff = desiredYaw - w.yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          w.yaw += diff * Math.min(1, dt * 8);
          w.rig.root.position.set(w.x, w.groundY, w.z);
          w.rig.root.rotation.y = w.yaw;
        }
        w.rig.updateAnimation(dt, w.speed, 3.0, true, elapsed + idx * 0.9);
      });

      // Smart traffic: stop smoothly when Hanif, any NPC, or another vehicle is ahead in lane
      const activeWorld = world;
      let hanifNearBrakingCar = false;
      activeWorld.traffic.forEach((car) => {
        const cx = car.group.position.x;
        const cz = car.z;
        const dir = car.dir;
        let blocked = false;
        let blockedByPlayer = false;

        // 1. Check Hanif in front of car
        const pdx = (playerPos.x - cx) * dir;
        const pdz = Math.abs(playerPos.z - cz);
        if (pdx > 0.2 && pdx < 7.2 && pdz < 2.2) {
          blocked = true;
          blockedByPlayer = true;
          if (pdx < 4.8) hanifNearBrakingCar = true;
        }

        // 2. Check walking student NPCs
        if (!blocked) {
          for (const w of activeWorld.walkingNpcs) {
            const wdx = (w.x - cx) * dir;
            const wdz = Math.abs(w.z - cz);
            if (wdx > 0.2 && wdx < 6.8 && wdz < 2.1) {
              blocked = true;
              break;
            }
          }
        }

        // 3. Check stationary NPCs (family / schoolmates)
        if (!blocked) {
          for (const npc of activeWorld.npcs) {
            const ndx = (npc.root.position.x - cx) * dir;
            const ndz = Math.abs(npc.root.position.z - cz);
            if (ndx > 0.2 && ndx < 6.8 && ndz < 2.1) {
              blocked = true;
              break;
            }
          }
        }

        // 4. Check car directly ahead in same lane
        if (!blocked) {
          for (const other of activeWorld.traffic) {
            if (other === car || other.dir !== dir) continue;
            if (Math.abs(other.z - cz) > 1.8) continue;
            const odx = (other.group.position.x - cx) * dir;
            if (odx > 0.5 && odx < 7.4) {
              blocked = true;
              break;
            }
          }
        }

        car.stopped = blocked;
        const targetSpd = blocked ? 0 : car.speed;
        car.currentSpeed = THREE.MathUtils.damp(car.currentSpeed, targetSpd, blocked ? 9.5 : 3.2, dt);

        if (car.hornCooldown > 0) car.hornCooldown -= dt;
        if (blockedByPlayer && car.hornCooldown <= 0) {
          car.hornCooldown = 4.2;
          soundEngine.playHorn();
        }

        car.group.position.x += dir * car.currentSpeed * dt;
        if (dir === 1 && car.group.position.x > car.maxX) {
          car.group.position.x = car.minX;
        } else if (dir === -1 && car.group.position.x < car.minX) {
          car.group.position.x = car.maxX;
        }
        const wheelRot = (car.currentSpeed * dt) / 0.32;
        car.wheels.forEach((wl) => {
          wl.rotation.z -= wheelRot;
        });
      });

      if (hanifNearBrakingCar && player.animState.expressionTimer <= 0) {
        player.setExpression('kaget', 0.8);
      }

      // Animate Basketball physics
      if (world.basketball && world.basketball.shooting) {
        const b = world.basketball;
        b.vel.y -= 14.5 * dt;
        b.pos.addScaledVector(b.vel, dt);
        if (b.pos.y <= 0.27) {
          b.pos.y = 0.27;
          b.vel.y = -b.vel.y * 0.56;
          b.vel.x *= 0.72;
          b.vel.z *= 0.72;
          if (Math.abs(b.vel.y) < 0.8) {
            b.shooting = false;
            b.pos.copy(b.restPos);
          } else {
            soundEngine.playBounce();
          }
        }
        b.mesh.position.copy(b.pos);
        b.mesh.rotation.x += dt * 6;
      }

      if (active && !paused) {
        // Movement input relative to camera yaw
        let moveX = touchInput.x;
        let moveZ = -touchInput.y;
        if (keys.has('w') || keys.has('arrowup')) moveZ += 1;
        if (keys.has('s') || keys.has('arrowdown')) moveZ -= 1;
        if (keys.has('a') || keys.has('arrowleft')) moveX -= 1;
        if (keys.has('d') || keys.has('arrowright')) moveX += 1;

        // Keyboard Q/E alternative cam rotate (Q/R)
        if (keys.has('q')) camYaw += dt * 1.9;

        const isSprinting = keys.has('shift') || touchInput.sprint;
        const walkSpeed = 4.6;
        const sprintSpeed = 7.4;
        const moveMag = Math.hypot(moveX, moveZ);

        if (moveMag > 0.05) {
          const nx = moveX / Math.max(moveMag, 1);
          const nz = moveZ / Math.max(moveMag, 1);
          const sinY = Math.sin(camYaw);
          const cosY = Math.cos(camYaw);
          _moveDir.set(nx * cosY - nz * sinY, 0, -nx * sinY - nz * cosY);
          const spd = isSprinting ? sprintSpeed : walkSpeed;
          playerVel.x = THREE.MathUtils.damp(playerVel.x, _moveDir.x * spd, 14, dt);
          playerVel.z = THREE.MathUtils.damp(playerVel.z, _moveDir.z * spd, 14, dt);
          targetYaw = Math.atan2(_moveDir.x, _moveDir.z);

          if (grounded) {
            soundEngine.playFootstep(world.surfaceAt(playerPos.x, playerPos.z), isSprinting);
          }
        } else {
          playerVel.x = THREE.MathUtils.damp(playerVel.x, 0, 14, dt);
          playerVel.z = THREE.MathUtils.damp(playerVel.z, 0, 14, dt);
        }

        // Apply horizontal movement & slide collision
        const resolved = resolveCollisions(
          playerPos.x + playerVel.x * dt,
          playerPos.z + playerVel.z * dt
        );
        playerPos.x = resolved.x;
        playerPos.z = resolved.z;

        // Gravity & ground height
        const groundY = world.groundHeightAt(playerPos.x, playerPos.z);
        playerVel.y -= 16.5 * dt;
        playerPos.y += playerVel.y * dt;
        if (playerPos.y <= groundY) {
          if (!grounded && playerVel.y < -3.0) {
            player.animState.squash = 0.85;
            soundEngine.playLand();
          }
          playerPos.y = groundY;
          playerVel.y = 0;
          grounded = true;
        }

        // Smooth shortest-angle yaw rotation
        let angleDiff = targetYaw - playerYaw;
        while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
        while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
        playerYaw += angleDiff * Math.min(1, dt * 13);

        player.root.position.copy(playerPos);
        player.root.rotation.y = playerYaw;

        const hSpeed = Math.hypot(playerVel.x, playerVel.z);
        if (player.animState.expressionTimer <= 0) {
          if (player.animState.holdingPhone) {
            player.animState.baseExpression = 'santai';
          } else if (isSprinting && hSpeed > 4.2) {
            player.animState.baseExpression = 'semangat';
          } else {
            player.animState.baseExpression = 'senang';
          }
        }
        player.updateAnimation(dt, hSpeed, walkSpeed, grounded, elapsed);

        // Roof cutaway visibility when player steps inside house or classroom
        world.cutawayGroups.forEach((cg) => {
          const inside =
            playerPos.x > cg.zone.minX &&
            playerPos.x < cg.zone.maxX &&
            playerPos.z > cg.zone.minZ &&
            playerPos.z < cg.zone.maxZ;
          cg.mesh.visible = !inside;
        });

        // Smooth third-person chase camera
        _camTarget.set(playerPos.x, playerPos.y + 1.4, playerPos.z);
        const horizDist = Math.cos(camPitch) * camDist;
        const vertDist = Math.sin(camPitch) * camDist;
        _camDesired.set(
          _camTarget.x + Math.sin(camYaw) * horizDist,
          Math.max(0.75, _camTarget.y + vertDist),
          _camTarget.z + Math.cos(camYaw) * horizDist
        );
        camera.position.lerp(_camDesired, 1 - Math.exp(-9 * dt));
        camera.lookAt(_camTarget);

        // Toast countdown
        if (toastTimer > 0) {
          toastTimer -= dt;
          if (toastTimer <= 0) {
            activeToast = null;
          }
        }
      } else {
        // Gentle idle showcase orbit behind the title screen or pause menu
        const orbit = elapsed * 0.14;
        _camTarget.set(playerPos.x, playerPos.y + 1.45, playerPos.z);
        camera.position.set(
          playerPos.x + Math.sin(orbit) * 8.4,
          playerPos.y + 3.8,
          playerPos.z + Math.cos(orbit) * 8.4
        );
        camera.lookAt(_camTarget);
        player.updateAnimation(dt, 0, 4.6, true, elapsed);
      }

      // Dynamic shadow follow
      sunLight.target.position.set(playerPos.x, 0, playerPos.z);

      hudTimer += dt;
      if (hudTimer >= 0.08 && active) {
        hudTimer = 0;
        emitHud();
      }
    }

    renderer.render(scene, camera);

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }
  }

  tick();

  return {
    loadMode,
    setSettings: (next) => {
      settings = { ...next };
      applyQuality(next.graphics);
      applyTimeOfDay(next.timeOfDay);
      soundEngine.setSettings(next.sfxVolume, next.ambienceVolume, next.muted);
      emitHud();
    },
    setPaused: (p) => {
      paused = p;
      emitHud();
    },
    setActive: (a) => {
      active = a;
      if (a) emitHud();
    },
    triggerInteract,
    triggerJump,
    toggleCameraMode,
    setTouchMove: (x, y, sprint = false) => {
      touchInput.x = x;
      touchInput.y = y;
      touchInput.sprint = sprint;
    },
    rotateCamera,
    setHoldingPhone: (holding: boolean) => {
      player?.setHoldingPhone(holding);
    },
    grantReward: (xpDelta: number, moneyDelta: number, title: string, detail: string) => {
      xp += xpDelta;
      money = Math.max(0, money + moneyDelta);
      mood = THREE.MathUtils.clamp(mood + 10, 0, 100);
      showToast(title, detail, '#4ec271');
      emitHud();
    },
    resetStats: () => {
      energy = 92;
      mood = 85;
      money = 50000;
      xp = 0;
      basketballScore = 0;
      missionState.rumah = [];
      missionState.sekolah = [];
      loadMode(mode);
    },
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
      dom.removeEventListener('contextmenu', onContextMenu);
      dom.removeEventListener('webglcontextlost', handleContextLost);
      textures.dispose();
      envTex.dispose();
      renderer.dispose();
    },
  };
}
