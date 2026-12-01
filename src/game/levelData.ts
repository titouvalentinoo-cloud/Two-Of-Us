import { RectBox, WorldState } from '../types/game';

export const CHAPTER1_SPAWN_P1 = { x: 2.0, y: 0.2 };
export const CHAPTER1_SPAWN_P2 = { x: 4.0, y: 0.2 };

export const CHECKPOINTS = [
  { id: 'z1', x: 2.0, y: 0.2 },
  { id: 'z2', x: 22.5, y: 0.2 },
  { id: 'z3', x: 46.5, y: 0.2 },
  { id: 'z4', x: 73.0, y: 0.2 },
  { id: 'z5', x: 92.0, y: 8.2 },
];

export const STATIC_PLATFORMS: RectBox[] = [
  // Zone 1: Bridge the Gap
  { id: 'z1-start', x: 4.5, y: -0.5, w: 11, h: 1, kind: 'wood', solid: true },
  { id: 'z1-lower-floor', x: 16.5, y: -0.5, w: 13, h: 1, kind: 'wood', solid: true },
  { id: 'z1-upper-shelf', x: 16.5, y: 2.7, w: 6.2, h: 0.9, kind: 'shelf', solid: true },
  // Anchor beam for P1 nails (non-solid lower passage, nails attach to it)
  { id: 'anchor-z1', x: 10.5, y: 4.2, w: 1.1, h: 4.2, kind: 'anchor', solid: false },

  // Zone 2: The Giant Gear
  { id: 'z2-left', x: 24.0, y: -0.5, w: 3.5, h: 1, kind: 'wood', solid: true },
  { id: 'z2-right', x: 37.5, y: 0.5, w: 7.0, h: 1, kind: 'metal', solid: true },
  { id: 'z2-exit', x: 43.5, y: -0.5, w: 6.0, h: 1, kind: 'wood', solid: true },

  // Zone 3: Magnetic Grapple Chasm
  { id: 'z3-left', x: 47.5, y: -0.5, w: 4.0, h: 1, kind: 'wood', solid: true },
  { id: 'anchor-z3', x: 57.5, y: 4.6, w: 15.0, h: 2.0, kind: 'anchor', solid: false },
  { id: 'z3-right', x: 68.5, y: -0.5, w: 7.0, h: 1, kind: 'wood', solid: true },

  // Zone 4: Catapult Launch
  { id: 'z4-floor', x: 78.0, y: -0.5, w: 13.0, h: 1, kind: 'wood', solid: true },
  { id: 'z4-high-shelf', x: 82.0, y: 7.5, w: 13.0, h: 1, kind: 'shelf', solid: true },

  // Zone 5: The Golden Gear Gate
  { id: 'z5-arena', x: 103.0, y: 7.5, w: 29.0, h: 1, kind: 'metal', solid: true },
];

export const INTERACTABLES = {
  crateZ1: { id: 'crate-z1', x: 16.5, y: 1.1, w: 2.0, h: 2.2 },
  gearZ2: { id: 'gear-z2', x: 30.0, y: 1.0, radius: 3.3, topY: 1.6 },
  switchZ2: { id: 'switch-z2', x: 38.5, y: 1.0 },
  drawbridgeZ2: { id: 'bridge-z2', x: 30.0, y: -0.2, w: 8.8, h: 0.6 },
  pulleySwitchZ3: { id: 'pulley-z3', x: 68.0, y: 0.0 },
  pulleyLiftZ3: { id: 'pulley-lift-z3', x: 57.5, y: -0.2, w: 16.0, h: 0.6 },
  catapultZ4: { id: 'catapult-z4', x: 76.5, y: 0.25, w: 3.4, h: 0.5 },
  springZ4: { id: 'spring-z4', x: 81.5, y: 0.25, w: 2.6, h: 0.5 },
  ropeReleaseZ4: { id: 'rope-z4', x: 87.5, y: 8.0 },
  plateP1Z5: { id: 'plate-p1', x: 99.0, y: 8.0 },
  plateP2Z5: { id: 'plate-p2', x: 109.0, y: 8.0 },
  gateZ5: { id: 'gate-z5', x: 104.0, y: 10.5 },
};

export function getDynamicSolidBoxes(world: WorldState): RectBox[] {
  const boxes: RectBox[] = [];

  // Zone 1 crate (solid until smashed)
  if (!world.brokenCrates['crate-z1']) {
    boxes.push({
      id: 'crate-z1',
      x: INTERACTABLES.crateZ1.x,
      y: INTERACTABLES.crateZ1.y,
      w: INTERACTABLES.crateZ1.w,
      h: INTERACTABLES.crateZ1.h,
      kind: 'crate',
      solid: true,
    });
  }

  // Fired nails act as solid stepping-stone platforms!
  Object.values(world.nails || {}).forEach((nail) => {
    boxes.push({
      id: `nail-plat-${nail.id}`,
      x: nail.x,
      y: nail.y,
      w: 1.7,
      h: 0.36,
      kind: 'metal',
      solid: true,
    });
  });

  // Zone 2 frozen gear becomes a solid bridge top
  if (world.frozenGears['gear-z2']) {
    boxes.push({
      id: 'gear-z2-bridge',
      x: INTERACTABLES.gearZ2.x,
      y: INTERACTABLES.gearZ2.topY - 0.3,
      w: 6.4,
      h: 0.6,
      kind: 'metal',
      solid: true,
    });
  }

  // Zone 2 drawbridge lowered by P2
  if (world.activatedSwitches['switch-z2']) {
    boxes.push({
      id: 'bridge-z2-solid',
      x: INTERACTABLES.drawbridgeZ2.x,
      y: INTERACTABLES.drawbridgeZ2.y,
      w: INTERACTABLES.drawbridgeZ2.w,
      h: INTERACTABLES.drawbridgeZ2.h,
      kind: 'drawbridge',
      solid: true,
    });
  }

  // Zone 3 pulley lift activated by P2
  if (world.pulleyLifts['pulley-z3']) {
    boxes.push({
      id: 'pulley-lift-z3-solid',
      x: INTERACTABLES.pulleyLiftZ3.x,
      y: INTERACTABLES.pulleyLiftZ3.y,
      w: INTERACTABLES.pulleyLiftZ3.w,
      h: INTERACTABLES.pulleyLiftZ3.h,
      kind: 'pulley',
      solid: true,
    });
  }

  // Zone 4 catapult & spring pads
  boxes.push({
    id: 'catapult-z4-pad',
    x: INTERACTABLES.catapultZ4.x,
    y: INTERACTABLES.catapultZ4.y,
    w: INTERACTABLES.catapultZ4.w,
    h: INTERACTABLES.catapultZ4.h,
    kind: 'catapult',
    solid: true,
  });
  boxes.push({
    id: 'spring-z4-pad',
    x: INTERACTABLES.springZ4.x,
    y: INTERACTABLES.springZ4.y,
    w: INTERACTABLES.springZ4.w,
    h: INTERACTABLES.springZ4.h,
    kind: 'catapult',
    solid: true,
  });

  // Zone 4 dropped rope/stepped bridge (4 easy steps from y=0 to y=8)
  if (world.droppedBridges['rope-z4']) {
    const steps = [
      { id: 'rope-step-1', x: 84.5, y: 1.8, w: 2.6, h: 0.45 },
      { id: 'rope-step-2', x: 86.5, y: 3.6, w: 2.6, h: 0.45 },
      { id: 'rope-step-3', x: 88.2, y: 5.4, w: 2.6, h: 0.45 },
      { id: 'rope-step-4', x: 89.2, y: 7.0, w: 2.8, h: 0.45 },
    ];
    steps.forEach((s) =>
      boxes.push({ ...s, kind: 'ramp', solid: true })
    );
  }

  return boxes;
}

export function getZoneIndex(x: number): number {
  if (x < 22) return 1;
  if (x < 46) return 2;
  if (x < 72) return 3;
  if (x < 94) return 4;
  return 5;
}
