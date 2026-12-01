import { PlayerSyncState, RectBox, WorldState } from '../types/game';
import {
  INTERACTABLES,
  STATIC_PLATFORMS,
  getDynamicSolidBoxes,
} from './levelData';

export const PLAYER_HALF_W = 0.4;
export const PLAYER_HEIGHT = 1.6;
export const MOVE_SPEED = 7.4;
export const JUMP_VY = 12.4;
export const GRAVITY = -28.0;

export interface PhysicsStepResult {
  next: PlayerSyncState;
  justLanded: boolean;
  fellInHazard: boolean;
  standingOnCatapult: boolean;
  onSpinningGear: boolean;
}

export function stepPlayerPhysics(
  current: PlayerSyncState,
  partner: PlayerSyncState | null,
  world: WorldState,
  moveX: number,
  jumpPressed: boolean,
  jumpHeld: boolean,
  dt: number
): PhysicsStepResult {
  const clampedDt = Math.min(dt, 0.05);
  let { x, y, vx, vy, facing, grounded, animationState, activeAction } = current;

  // Horizontal movement
  const targetVx = moveX * MOVE_SPEED;
  const accel = grounded ? 45 : 28;
  if (Math.abs(targetVx - vx) < accel * clampedDt) {
    vx = targetVx;
  } else {
    vx += Math.sign(targetVx - vx) * accel * clampedDt;
  }

  if (Math.abs(moveX) > 0.1) {
    facing = moveX > 0 ? 1 : -1;
  }

  // Jump
  if (jumpPressed && grounded) {
    vy = JUMP_VY;
    grounded = false;
  }

  // Variable jump height cut
  if (!jumpHeld && vy > 4.5) {
    vy -= 22 * clampedDt;
  }

  // Gravity
  vy += GRAVITY * clampedDt;
  if (vy < -22) vy = -22;

  const solids: RectBox[] = [
    ...STATIC_PLATFORMS.filter((p) => p.solid !== false),
    ...getDynamicSolidBoxes(world),
  ];

  // Move X and resolve horizontal collisions
  x += vx * clampedDt;
  if (x < -0.5) {
    x = -0.5;
    vx = 0;
  }
  if (x > 116.5) {
    x = 116.5;
    vx = 0;
  }

  for (const box of solids) {
    const left = box.x - box.w / 2;
    const right = box.x + box.w / 2;
    const bottom = box.y - box.h / 2;
    const top = box.y + box.h / 2;

    if (
      x + PLAYER_HALF_W > left &&
      x - PLAYER_HALF_W < right &&
      y + PLAYER_HEIGHT - 0.1 > bottom &&
      y + 0.1 < top
    ) {
      if (vx > 0) {
        x = left - PLAYER_HALF_W;
        vx = 0;
      } else if (vx < 0) {
        x = right + PLAYER_HALF_W;
        vx = 0;
      }
    }
  }

  // Move Y and resolve vertical collisions
  const prevY = y;
  y += vy * clampedDt;
  let newGrounded = false;

  for (const box of solids) {
    const left = box.x - box.w / 2;
    const right = box.x + box.w / 2;
    const bottom = box.y - box.h / 2;
    const top = box.y + box.h / 2;

    if (x + PLAYER_HALF_W > left && x - PLAYER_HALF_W < right) {
      // Landing on top
      if (vy <= 0 && prevY >= top - 0.15 && y <= top) {
        y = top;
        vy = 0;
        newGrounded = true;
      } else if (
        vy > 0 &&
        prevY + PLAYER_HEIGHT <= bottom + 0.15 &&
        y + PLAYER_HEIGHT >= bottom
      ) {
        // Hitting head on bottom
        y = bottom - PLAYER_HEIGHT;
        vy = 0;
      }
    }
  }

  // Co-op Head-Boost: stand on partner's head!
  if (partner && vy <= 0) {
    const partnerHeadTop = partner.y + PLAYER_HEIGHT;
    if (
      Math.abs(x - partner.x) < PLAYER_HALF_W * 1.8 &&
      prevY >= partnerHeadTop - 0.22 &&
      y <= partnerHeadTop
    ) {
      y = partnerHeadTop;
      vy = 0;
      newGrounded = true;
    }
  }

  // Spinning gear hazard/push in Zone 2 when not frozen
  let onSpinningGear = false;
  if (!world.frozenGears['gear-z2']) {
    const dx = x - INTERACTABLES.gearZ2.x;
    const dy = y - INTERACTABLES.gearZ2.y;
    const dist = Math.hypot(dx, dy);
    if (dist < INTERACTABLES.gearZ2.radius + 0.35 && y > -1) {
      onSpinningGear = true;
      // Push player back/up like a fast spinning wheel
      vx = -5.5;
      vy = Math.max(vy, 5.5);
      newGrounded = false;
    }
  }

  const standingOnCatapult =
    newGrounded &&
    Math.abs(x - INTERACTABLES.catapultZ4.x) < INTERACTABLES.catapultZ4.w / 2 + 0.2 &&
    Math.abs(y - (INTERACTABLES.catapultZ4.y + INTERACTABLES.catapultZ4.h / 2)) < 0.35;

  const fellInHazard = y < -6.5;

  // Determine animation state
  if (!newGrounded) {
    animationState = vy > 0 ? 'jump' : 'fall';
  } else if (Math.abs(vx) > 0.6) {
    animationState = 'run';
  } else {
    animationState = 'idle';
  }

  return {
    next: {
      x,
      y,
      vx,
      vy,
      facing,
      grounded: newGrounded,
      animationState,
      activeAction,
      updatedAt: Date.now(),
    },
    justLanded: !grounded && newGrounded,
    fellInHazard,
    standingOnCatapult,
    onSpinningGear,
  };
}
