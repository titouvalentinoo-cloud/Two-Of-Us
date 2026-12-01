import React, { useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  FiredNail,
  GameMode,
  GameSettings,
  InputState,
  PlayerRole,
  PlayerSyncState,
  WorldState,
} from '../types/game';
import {
  CHAPTER1_SPAWN_P1,
  CHAPTER1_SPAWN_P2,
  CHECKPOINTS,
  INTERACTABLES,
  getZoneIndex,
} from '../game/levelData';
import { stepPlayerPhysics } from '../game/physics';
import { PlayerModel } from './PlayerModel';
import { WorkshopProps } from './WorkshopProps';
import { WorkshopEnvironment } from './WorkshopEnvironment';
import { soundEngine } from '../audio/soundEngine';
import { publishPlayerState, syncSpawnNail, syncWorldFlag } from '../firebase/roomService';

export interface PartnerScreenIndicator {
  visible: boolean;
  angleDeg: number;
  edgeX: number; // 0..100%
  edgeY: number; // 0..100%
  distanceMeters: number;
}

interface GameSceneProps {
  mode: GameMode;
  roomCode: string | null;
  localRole: PlayerRole;
  settings: GameSettings;
  inputRef: React.MutableRefObject<InputState>;
  world: WorldState;
  setWorldLocal: React.Dispatch<React.SetStateAction<WorldState>>;
  remotePartnerState: PlayerSyncState | null;
  p1Tag: string;
  p2Tag: string;
  onZoneChange: (zone: number) => void;
  onRespawnBanner: (show: boolean) => void;
  onPartnerIndicator: (ind: PartnerScreenIndicator) => void;
}

const initialPlayer = (x: number, y: number): PlayerSyncState => ({
  x,
  y,
  vx: 0,
  vy: 0,
  facing: 1,
  animationState: 'idle',
  activeAction: null,
  grounded: false,
  updatedAt: Date.now(),
});

const GameWorldLoop: React.FC<GameSceneProps> = ({
  mode,
  roomCode,
  localRole,
  settings,
  inputRef,
  world,
  setWorldLocal,
  remotePartnerState,
  p1Tag,
  p2Tag,
  onZoneChange,
  onRespawnBanner,
  onPartnerIndicator,
}) => {
  const { camera } = useThree();
  const p1Ref = useRef<PlayerSyncState>(initialPlayer(CHAPTER1_SPAWN_P1.x, CHAPTER1_SPAWN_P1.y));
  const p2Ref = useRef<PlayerSyncState>(initialPlayer(CHAPTER1_SPAWN_P2.x, CHAPTER1_SPAWN_P2.y));
  const safePartnerRef = useRef<{ x: number; y: number }>({ x: 2, y: 0.2 });
  const respawnTimerRef = useRef<number | null>(null);
  const lastCatapultSeenRef = useRef<number>(0);
  const lastPingSeenRef = useRef<{ p1: number; p2: number }>({ p1: 0, p2: 0 });
  const lastFrameTimeRef = useRef<number>(0);
  const lastZoneRef = useRef<number>(1);
  const actionTimerRef = useRef<number>(0);

  // Sync remote partner into ref when online
  useEffect(() => {
    if (mode !== 'online' || !remotePartnerState) return;
    const partnerRef = localRole === 'p1' ? p2Ref : p1Ref;
    // Update target velocity & facing immediately; position will lerp smoothly in useFrame
    partnerRef.current.vx = remotePartnerState.vx;
    partnerRef.current.vy = remotePartnerState.vy;
    partnerRef.current.facing = remotePartnerState.facing;
    partnerRef.current.animationState = remotePartnerState.animationState;
    partnerRef.current.activeAction = remotePartnerState.activeAction;
    partnerRef.current.grounded = remotePartnerState.grounded;
    partnerRef.current.updatedAt = remotePartnerState.updatedAt;
    if (remotePartnerState.grounded && remotePartnerState.y > -3) {
      safePartnerRef.current = { x: remotePartnerState.x, y: remotePartnerState.y };
    }
  }, [mode, localRole, remotePartnerState]);

  // Listen to world catapult & ping triggers
  useEffect(() => {
    if (world.catapultTrigger > lastCatapultSeenRef.current) {
      lastCatapultSeenRef.current = world.catapultTrigger;
      const p1 = p1Ref.current;
      const onCatapult =
        Math.abs(p1.x - INTERACTABLES.catapultZ4.x) < 2.2 &&
        Math.abs(p1.y - 0.5) < 1.2;
      if ((mode === 'solo' || localRole === 'p1') && onCatapult) {
        p1.vy = 21.5;
        p1.grounded = false;
        soundEngine.playSpringBoing();
      }
    }

    if (world.pings.p1 > lastPingSeenRef.current.p1) {
      lastPingSeenRef.current.p1 = world.pings.p1;
      if (localRole !== 'p1' || mode === 'solo') soundEngine.playPingBell();
    }
    if (world.pings.p2 > lastPingSeenRef.current.p2) {
      lastPingSeenRef.current.p2 = world.pings.p2;
      if (localRole !== 'p2' || mode === 'solo') soundEngine.playPingBell();
    }
  }, [world, localRole, mode]);

  const emitWorld = (path: string, value: unknown) => {
    setWorldLocal((prev) => {
      const next = { ...prev };
      const parts = path.split('.');
      if (parts.length === 1) {
        (next as Record<string, unknown>)[parts[0]] = value;
      } else if (parts.length === 2) {
        const group = { ...((next as Record<string, unknown>)[parts[0]] as Record<string, unknown>) };
        group[parts[1]] = value;
        (next as Record<string, unknown>)[parts[0]] = group;
      }
      return next;
    });
    if (mode === 'online' && roomCode) {
      syncWorldFlag(roomCode, path.replace('.', '/'), value);
    }
  };

  const spawnNail = (nail: FiredNail) => {
    setWorldLocal((prev) => ({
      ...prev,
      nails: { ...prev.nails, [nail.id]: nail },
    }));
    if (mode === 'online' && roomCode) {
      syncSpawnNail(roomCode, nail);
    }
  };

  const handlePowerAction = (actorRole: PlayerRole, actor: PlayerSyncState) => {
    actionTimerRef.current = 0.25;
    actor.activeAction = 'power';

    if (actorRole === 'p1') {
      // P1: Nail Launcher
      soundEngine.playNailThunk();

      // Zone 1: Tall wooden beam (x=10.5, y=1.4..5.5)
      if (Math.abs(actor.x - 10.5) < 4.5 && actor.y < 6.5) {
        const existingZ1 = Object.values(world.nails).filter(
          (n) => n.targetId === 'anchor-z1'
        );
        const targetY = existingZ1.length === 0 ? 1.4 : existingZ1.length === 1 ? 2.65 : 3.8;
        const nail: FiredNail = {
          id: `z1-${existingZ1.length + 1}`,
          x: 10.2,
          y: targetY,
          targetId: 'anchor-z1',
          angle: 0,
          createdAt: Date.now(),
        };
        spawnNail(nail);
        return;
      }

      // Zone 2: Giant spinning gear freeze
      if (
        Math.abs(actor.x - INTERACTABLES.gearZ2.x) < 8.5 &&
        !world.frozenGears['gear-z2']
      ) {
        emitWorld('frozenGears.gear-z2', true);
        soundEngine.playFreezeClick();
        return;
      }

      // Zone 3: Shoot nails across Magnetic Grapple Chasm backboard
      if (actor.x > 44 && actor.x < 66) {
        const slots = [52.0, 56.0, 60.0, 63.5];
        const existingZ3 = Object.values(world.nails).filter(
          (n) => n.targetId === 'anchor-z3'
        );
        const nextX = slots[Math.min(existingZ3.length, slots.length - 1)];
        const nail: FiredNail = {
          id: `z3-${existingZ3.length + 1}`,
          x: nextX,
          y: 3.6,
          targetId: 'anchor-z3',
          angle: 0,
          createdAt: Date.now(),
        };
        spawnNail(nail);
        return;
      }

      // Zone 4: Rope ramp release on high shelf
      if (
        Math.abs(actor.x - INTERACTABLES.ropeReleaseZ4.x) < 3.0 &&
        actor.y > 6.5
      ) {
        emitWorld('droppedBridges.rope-z4', true);
        soundEngine.playCheckpointChime();
        return;
      }

      // Zone 5: Golden Gear Gate lock P1
      if (
        Math.abs(actor.x - INTERACTABLES.plateP1Z5.x) < 2.2 &&
        actor.y > 7.2 &&
        world.plates.p1 &&
        world.plates.p2
      ) {
        emitWorld('gateLocks.p1', true);
        if (world.gateLocks.p2) {
          emitWorld('chapterComplete', true);
          soundEngine.playVictoryFanfare();
        }
        return;
      }
    } else {
      // P2: Hammer Head (Smash, Ground-Pound, Magnetic Grapple)
      // Check Magnetic Grapple to nearby nail in Zone 3
      const nearbyNails = Object.values(world.nails).filter(
        (n) =>
          Math.hypot(n.x - actor.x, n.y - (actor.y + 1.0)) < 5.2 &&
          n.x > actor.x - 1.5
      );
      if (nearbyNails.length > 0 && actor.x > 46 && actor.x < 67) {
        nearbyNails.sort((a, b) => a.x - b.x);
        const target =
          nearbyNails.find((n) => n.x > actor.x + 0.8) || nearbyNails[0];
        actor.vx = (target.x - actor.x) * 4.5 + 3.5;
        actor.vy = 11.2;
        actor.grounded = false;
        actor.animationState = 'grapple';
        soundEngine.playSpringBoing();
        return;
      }

      soundEngine.playHammerSmash();

      // Zone 1: Smash cracked crate
      if (
        Math.abs(actor.x - INTERACTABLES.crateZ1.x) < 2.8 &&
        actor.y < 3.2 &&
        !world.brokenCrates['crate-z1']
      ) {
        emitWorld('brokenCrates.crate-z1', true);
        soundEngine.playCheckpointChime();
        return;
      }

      // Zone 2: Ground-pound switch
      if (Math.abs(actor.x - INTERACTABLES.switchZ2.x) < 2.5) {
        emitWorld('activatedSwitches.switch-z2', true);
        soundEngine.playCheckpointChime();
        return;
      }

      // Zone 3: Pulley lift switch
      if (Math.abs(actor.x - INTERACTABLES.pulleySwitchZ3.x) < 2.5) {
        emitWorld('pulleyLifts.pulley-z3', true);
        soundEngine.playCheckpointChime();
        return;
      }

      // Zone 4: Ground-pound spring pad to launch P1!
      if (Math.abs(actor.x - INTERACTABLES.springZ4.x) < 2.4 && actor.y < 2.5) {
        soundEngine.playSpringBoing();
        emitWorld('catapultTrigger', Date.now());
        return;
      }

      // Zone 5: Golden Gear Gate lock P2
      if (
        Math.abs(actor.x - INTERACTABLES.plateP2Z5.x) < 2.2 &&
        actor.y > 7.2 &&
        world.plates.p1 &&
        world.plates.p2
      ) {
        emitWorld('gateLocks.p2', true);
        if (world.gateLocks.p1) {
          emitWorld('chapterComplete', true);
          soundEngine.playVictoryFanfare();
        }
      }
    }
  };

  useFrame((state, rawDt) => {
    const now = state.clock.elapsedTime;
    const minFrameInterval = 1 / settings.fpsCap;
    if (now - lastFrameTimeRef.current < minFrameInterval * 0.9) {
      return;
    }
    const dt = Math.min(rawDt, 0.05);
    lastFrameTimeRef.current = now;

    const input = inputRef.current;
    const localRef = localRole === 'p1' ? p1Ref : p2Ref;
    const partnerRef = localRole === 'p1' ? p2Ref : p1Ref;

    if (actionTimerRef.current > 0) {
      actionTimerRef.current -= dt;
      if (actionTimerRef.current <= 0) {
        localRef.current.activeAction = null;
      }
    }

    // Handle Respawn timer if active
    if (respawnTimerRef.current !== null) {
      respawnTimerRef.current -= dt;
      if (respawnTimerRef.current <= 0) {
        respawnTimerRef.current = null;
        onRespawnBanner(false);
        const fallback =
          CHECKPOINTS.filter((c) => c.x <= partnerRef.current.x + 2).pop() ||
          CHECKPOINTS[0];
        const target =
          partnerRef.current.y > -2 ? partnerRef.current : fallback;
        localRef.current.x = target.x + (localRole === 'p1' ? -0.8 : 0.8);
        localRef.current.y = target.y + 0.6;
        localRef.current.vx = 0;
        localRef.current.vy = 0;
      }
    } else {
      // Step local player physics
      const res = stepPlayerPhysics(
        localRef.current,
        partnerRef.current,
        world,
        input.moveX,
        input.jumpPressed,
        input.jumpHeld,
        dt
      );
      if (input.jumpPressed && localRef.current.grounded) {
        soundEngine.playJump();
      }
      localRef.current = res.next;

      if (res.fellInHazard) {
        respawnTimerRef.current = 1.5;
        onRespawnBanner(true);
      }

      // Power button
      if (input.powerPressed) {
        handlePowerAction(localRole, localRef.current);
      }

      // Ping button
      if (input.pingPressed) {
        soundEngine.playPingBell();
        emitWorld(`pings.${localRole}`, Date.now());
      }
    }

    // Clear one-shot input flags
    input.jumpPressed = false;
    input.powerPressed = false;
    input.pingPressed = false;

    // Update Zone 5 pressure plates
    const p1OnPlate =
      Math.abs(p1Ref.current.x - INTERACTABLES.plateP1Z5.x) < 1.5 &&
      Math.abs(p1Ref.current.y - INTERACTABLES.plateP1Z5.y) < 0.8;
    const p2OnPlate =
      Math.abs(p2Ref.current.x - INTERACTABLES.plateP2Z5.x) < 1.5 &&
      Math.abs(p2Ref.current.y - INTERACTABLES.plateP2Z5.y) < 0.8;

    if (p1OnPlate !== world.plates.p1 && (mode === 'solo' || localRole === 'p1')) {
      emitWorld('plates.p1', p1OnPlate);
    }
    if (p2OnPlate !== world.plates.p2 && (mode === 'solo' || localRole === 'p2')) {
      emitWorld('plates.p2', p2OnPlate);
    }

    // Online: Smoothly interpolate remote partner + publish local state
    if (mode === 'online' && roomCode) {
      publishPlayerState(roomCode, localRole, localRef.current);
      if (remotePartnerState) {
        partnerRef.current.x = THREE.MathUtils.lerp(
          partnerRef.current.x,
          remotePartnerState.x + remotePartnerState.vx * 0.03,
          0.25
        );
        partnerRef.current.y = THREE.MathUtils.lerp(
          partnerRef.current.y,
          remotePartnerState.y + remotePartnerState.vy * 0.03,
          0.25
        );
      }
    }

    // Zone detection
    const z = getZoneIndex(localRef.current.x);
    if (z !== lastZoneRef.current) {
      lastZoneRef.current = z;
      onZoneChange(z);
    }

    // Camera tracking + dynamic zoom when players are close
    const dist = Math.hypot(
      localRef.current.x - partnerRef.current.x,
      localRef.current.y - partnerRef.current.y
    );
    const desiredZ = dist < 10 ? 18.5 : 15.0;
    const focusX =
      dist < 10
        ? (localRef.current.x + partnerRef.current.x) * 0.5
        : localRef.current.x;
    const focusY =
      (dist < 10
        ? (localRef.current.y + partnerRef.current.y) * 0.5
        : localRef.current.y) + 2.2;

    camera.position.x = THREE.MathUtils.lerp(camera.position.x, focusX, 0.1);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, focusY, 0.1);
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, desiredZ, 0.08);
    camera.lookAt(camera.position.x, camera.position.y - 0.5, 0);

    // Off-screen partner directional indicator
    const proj = new THREE.Vector3(
      partnerRef.current.x,
      partnerRef.current.y + 1.0,
      0
    ).project(camera);

    const isOffScreen =
      Math.abs(proj.x) > 0.94 || Math.abs(proj.y) > 0.94 || proj.z > 1;
    if (isOffScreen) {
      const angleRad = Math.atan2(proj.y, proj.x);
      const clampedX = Math.max(-0.88, Math.min(0.88, proj.x));
      const clampedY = Math.max(-0.82, Math.min(0.82, proj.y));
      onPartnerIndicator({
        visible: true,
        angleDeg: (-angleRad * 180) / Math.PI,
        edgeX: (clampedX * 0.5 + 0.5) * 100,
        edgeY: (-clampedY * 0.5 + 0.5) * 100,
        distanceMeters: Math.round(dist),
      });
    } else {
      onPartnerIndicator({
        visible: false,
        angleDeg: 0,
        edgeX: 50,
        edgeY: 50,
        distanceMeters: Math.round(dist),
      });
    }
  });

  const nowMs = Date.now();
  const p1PingActive = nowMs - (world.pings.p1 || 0) < 2500;
  const p2PingActive = nowMs - (world.pings.p2 || 0) < 2500;

  return (
    <>
      <color attach="background" args={['#1e1624']} />
      <fog attach="fog" args={['#1e1624', 20, 56]} />

      {/* Cool Blue-Violet Shadow Fill + Warm Overhead Bulb Lighting */}
      <ambientLight intensity={settings.graphics === 'low' ? 0.82 : 0.56} color="#4a6fa5" />
      <hemisphereLight
        args={['#4a6fa5', '#3b2113', settings.graphics === 'low' ? 0.55 : 0.45]}
      />
      <directionalLight
        position={[18, 22, 16]}
        intensity={settings.graphics === 'low' ? 1.45 : 1.25}
        color="#ffaa44"
        castShadow={settings.graphics === 'high'}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />

      <WorkshopEnvironment graphics={settings.graphics} />

      <WorkshopProps
        world={world}
        lowQuality={settings.graphics === 'low'}
      />

      <PlayerModel
        role="p1"
        positionRef={p1Ref}
        label={p1Tag}
        isLocal={localRole === 'p1'}
        pingActive={p1PingActive}
        enableShadows={settings.graphics !== 'low'}
      />
      <PlayerModel
        role="p2"
        positionRef={p2Ref}
        label={p2Tag}
        isLocal={localRole === 'p2'}
        pingActive={p2PingActive}
        enableShadows={settings.graphics !== 'low'}
      />
    </>
  );
};

export const GameScene: React.FC<GameSceneProps> = (props) => {
  const dpr: [number, number] =
    props.settings.graphics === 'low'
      ? [1, 1]
      : props.settings.graphics === 'medium'
      ? [1, 1.5]
      : [1, 2];

  return (
    <Canvas
      dpr={dpr}
      shadows={props.settings.graphics === 'high'}
      camera={{ position: [3, 2.5, 16], fov: 48, near: 0.5, far: 100 }}
      gl={{ antialias: props.settings.graphics !== 'low', powerPreference: 'high-performance' }}
      className="w-full h-full block"
    >
      <GameWorldLoop {...props} />
    </Canvas>
  );
};
