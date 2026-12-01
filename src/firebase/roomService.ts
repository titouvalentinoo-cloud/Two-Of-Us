import {
  ref,
  set,
  get,
  update,
  onValue,
  onDisconnect,
  Unsubscribe,
} from 'firebase/database';
import { getFirebaseDb } from './config';
import {
  FiredNail,
  PlayerRole,
  PlayerSyncState,
  RoomData,
  WorldState,
} from '../types/game';

export function createInitialWorldState(): WorldState {
  return {
    nails: {},
    brokenCrates: {},
    frozenGears: {},
    activatedSwitches: {},
    droppedBridges: {},
    pulleyLifts: {},
    plates: { p1: false, p2: false },
    gateLocks: { p1: false, p2: false },
    catapultTrigger: 0,
    pings: { p1: 0, p2: 0 },
    chapterComplete: false,
  };
}

export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export async function createRoom(code: string): Promise<void> {
  const db = getFirebaseDb();
  if (!db) throw new Error('Firebase not configured');

  const roomRef = ref(db, `twoOfUsRooms/${code}`);
  const initialRoom: RoomData = {
    code,
    status: 'waiting',
    createdAt: Date.now(),
    players: {
      p1: { joined: true, ready: false, lastSeen: Date.now() },
    },
    world: createInitialWorldState(),
  };
  await set(roomRef, initialRoom);

  // Cleanly mark P1 offline if disconnected before game starts
  onDisconnect(ref(db, `twoOfUsRooms/${code}/players/p1/joined`)).set(false);
}

export async function joinRoom(
  code: string
): Promise<{ ok: boolean; error?: 'not_found' | 'full' | 'no_firebase' }> {
  const db = getFirebaseDb();
  if (!db) return { ok: false, error: 'no_firebase' };

  const clean = code.trim().toUpperCase();
  const snap = await get(ref(db, `twoOfUsRooms/${clean}`));
  if (!snap.exists()) {
    return { ok: false, error: 'not_found' };
  }
  const data = snap.val() as RoomData;
  if (data.players?.p2?.joined) {
    return { ok: false, error: 'full' };
  }

  await set(ref(db, `twoOfUsRooms/${clean}/players/p2`), {
    joined: true,
    ready: false,
    lastSeen: Date.now(),
  });
  onDisconnect(ref(db, `twoOfUsRooms/${clean}/players/p2/joined`)).set(false);
  return { ok: true };
}

export async function setPlayerReady(
  code: string,
  role: PlayerRole,
  ready: boolean
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;
  await set(ref(db, `twoOfUsRooms/${code}/players/${role}/ready`), ready);
}

export async function startRoomChapter(code: string): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;
  await update(ref(db, `twoOfUsRooms/${code}`), {
    status: 'playing',
  });
}

export async function resetRoomWorld(code: string): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;
  await set(ref(db, `twoOfUsRooms/${code}/world`), createInitialWorldState());
}

export function subscribeRoom(
  code: string,
  callback: (room: RoomData | null) => void
): Unsubscribe {
  const db = getFirebaseDb();
  if (!db) return () => {};
  const roomRef = ref(db, `twoOfUsRooms/${code}`);
  return onValue(roomRef, (snap) => {
    callback(snap.exists() ? (snap.val() as RoomData) : null);
  });
}

// Throttled ~22 updates/sec (every 45ms)
let lastPublishAt = 0;
export function publishPlayerState(
  code: string,
  role: PlayerRole,
  state: PlayerSyncState,
  force = false
): void {
  const now = performance.now();
  if (!force && now - lastPublishAt < 45) return;
  lastPublishAt = now;

  const db = getFirebaseDb();
  if (!db) return;
  set(ref(db, `twoOfUsRooms/${code}/state/${role}`), state).catch(() => {});
}

export function subscribePartnerState(
  code: string,
  partnerRole: PlayerRole,
  callback: (state: PlayerSyncState | null) => void
): Unsubscribe {
  const db = getFirebaseDb();
  if (!db) return () => {};
  const stateRef = ref(db, `twoOfUsRooms/${code}/state/${partnerRole}`);
  return onValue(stateRef, (snap) => {
    callback(snap.exists() ? (snap.val() as PlayerSyncState) : null);
  });
}

export function subscribeWorldState(
  code: string,
  callback: (world: WorldState) => void
): Unsubscribe {
  const db = getFirebaseDb();
  if (!db) return () => {};
  const worldRef = ref(db, `twoOfUsRooms/${code}/world`);
  return onValue(worldRef, (snap) => {
    const base = createInitialWorldState();
    if (!snap.exists()) {
      callback(base);
      return;
    }
    const val = snap.val() as Partial<WorldState>;
    callback({
      ...base,
      ...val,
      nails: val.nails || {},
      brokenCrates: val.brokenCrates || {},
      frozenGears: val.frozenGears || {},
      activatedSwitches: val.activatedSwitches || {},
      droppedBridges: val.droppedBridges || {},
      pulleyLifts: val.pulleyLifts || {},
      plates: { ...base.plates, ...(val.plates || {}) },
      gateLocks: { ...base.gateLocks, ...(val.gateLocks || {}) },
      pings: { ...base.pings, ...(val.pings || {}) },
    });
  });
}

export function syncSpawnNail(code: string, nail: FiredNail): void {
  const db = getFirebaseDb();
  if (!db) return;
  set(ref(db, `twoOfUsRooms/${code}/world/nails/${nail.id}`), nail).catch(() => {});
}

export function syncWorldFlag(
  code: string,
  path: string,
  value: unknown
): void {
  const db = getFirebaseDb();
  if (!db) return;
  set(ref(db, `twoOfUsRooms/${code}/world/${path}`), value).catch(() => {});
}
