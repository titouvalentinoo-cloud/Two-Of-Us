export type PlayerRole = 'p1' | 'p2';
export type GameMode = 'online' | 'solo';
export type AnimationState =
  | 'idle'
  | 'run'
  | 'jump'
  | 'fall'
  | 'power'
  | 'grapple'
  | 'pound';

export type GraphicsQuality = 'low' | 'medium' | 'high';
export type FpsCap = 30 | 60 | 90;
export type Language = 'en' | 'ar';

export interface GameSettings {
  graphics: GraphicsQuality;
  fpsCap: FpsCap;
  language: Language;
  soundEnabled: boolean;
}

export interface PlayerSyncState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  animationState: AnimationState;
  activeAction: string | null;
  grounded: boolean;
  updatedAt: number;
}

export interface FiredNail {
  id: string;
  x: number;
  y: number;
  targetId: string;
  angle: number;
  createdAt: number;
}

export interface WorldState {
  nails: Record<string, FiredNail>;
  brokenCrates: Record<string, boolean>;
  frozenGears: Record<string, boolean>;
  activatedSwitches: Record<string, boolean>;
  droppedBridges: Record<string, boolean>;
  pulleyLifts: Record<string, boolean>;
  plates: {
    p1: boolean;
    p2: boolean;
  };
  gateLocks: {
    p1: boolean;
    p2: boolean;
  };
  catapultTrigger: number;
  pings: {
    p1: number;
    p2: number;
  };
  chapterComplete: boolean;
}

export interface RoomData {
  code: string;
  status: 'waiting' | 'playing';
  createdAt: number;
  players: {
    p1?: { joined: boolean; ready: boolean; lastSeen?: number };
    p2?: { joined: boolean; ready: boolean; lastSeen?: number };
  };
  world: WorldState;
}

export interface InputState {
  moveX: number; // -1..1
  jumpPressed: boolean;
  jumpHeld: boolean;
  powerPressed: boolean;
  pingPressed: boolean;
}

export interface RectBox {
  id: string;
  x: number; // center x
  y: number; // center y
  w: number; // width
  h: number; // height
  kind:
    | 'wood'
    | 'metal'
    | 'crate'
    | 'anchor'
    | 'drawbridge'
    | 'pulley'
    | 'catapult'
    | 'ramp'
    | 'shelf';
  solid?: boolean;
}
