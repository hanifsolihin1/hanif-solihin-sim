export type GameMode = 'rumah' | 'sekolah';
export type GameScreen = 'title' | 'modes' | 'loading' | 'playing';
export type TimeOfDay = 'pagi' | 'siang' | 'sore' | 'malam';
export type GraphicsQuality = 'low' | 'medium' | 'high';

export interface GameSettings {
  graphics: GraphicsQuality;
  sensitivity: number; // 0.4 - 2.0
  sfxVolume: number; // 0 - 1
  ambienceVolume: number; // 0 - 1
  muted: boolean;
  timeOfDay: TimeOfDay;
  invertY: boolean;
}

export const DEFAULT_SETTINGS: GameSettings = {
  graphics: 'high',
  sensitivity: 1.0,
  sfxVolume: 0.7,
  ambienceVolume: 0.35,
  muted: false,
  timeOfDay: 'pagi',
  invertY: false,
};

export interface BoxCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY?: number;
  maxY?: number;
  label?: string;
}

export interface InteractableItem {
  id: string;
  label: string;
  actionText: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  color: string; // minimap blip color
  type: 'activity' | 'npc' | 'vehicle' | 'sport' | 'rest';
  energyDelta?: number;
  moodDelta?: number;
  xpDelta?: number;
  moneyDelta?: number;
  message: string;
  animation?: 'wave' | 'salute' | 'sit' | 'shoot' | 'interact';
}

export interface MissionDef {
  id: string;
  interactId: string;
  title: string;
  done: boolean;
}

export interface MinimapBlip {
  id: string;
  x: number;
  z: number;
  color: string;
  label: string;
  done?: boolean;
}

export interface MinimapRect {
  x: number;
  z: number;
  w: number;
  d: number;
  color: string;
}

export interface HudSnapshot {
  mode: GameMode;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  cameraYaw: number;
  speed: number;
  energy: number;
  mood: number;
  money: number;
  xp: number;
  level: number;
  timeLabel: string;
  dayClock: string;
  nearbyInteract: {
    id: string;
    label: string;
    actionText: string;
  } | null;
  activeToast: {
    id: number;
    title: string;
    detail: string;
    accent: string;
  } | null;
  missions: MissionDef[];
  blips: MinimapBlip[];
  mapRects: MinimapRect[];
  worldBounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  paused: boolean;
  cameraMode: 'third' | 'close';
  basketballScore: number;
}
