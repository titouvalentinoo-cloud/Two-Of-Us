import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { WorldState } from '../types/game';
import { INTERACTABLES, STATIC_PLATFORMS } from '../game/levelData';
import { getWorkshopTextures } from '../three/proceduralTextures';

interface WorkshopProps {
  world: WorldState;
  lowQuality: boolean;
}

const RotatingGear: React.FC<{
  position: [number, number, number];
  radius: number;
  thickness?: number;
  speed: number;
  color?: string;
  frozen?: boolean;
  metalTex: THREE.CanvasTexture;
}> = ({
  position,
  radius,
  thickness = 0.5,
  speed,
  color = '#b45309',
  frozen,
  metalTex,
}) => {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (ref.current && !frozen) {
      ref.current.rotation.z += speed * dt;
    }
  });

  const teethCount = 12;
  return (
    <group ref={ref} position={position}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[radius, radius, thickness, 22]} />
        <meshStandardMaterial
          map={metalTex}
          color={frozen ? '#38bdf8' : color}
          metalness={0.75}
          roughness={0.32}
        />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry
          args={[radius * 0.34, radius * 0.34, thickness + 0.16, 14]}
        />
        <meshStandardMaterial color="#451a03" metalness={0.85} roughness={0.28} />
      </mesh>
      {Array.from({ length: teethCount }).map((_, i) => {
        const a = (i / teethCount) * Math.PI * 2;
        return (
          <mesh
            key={i}
            position={[
              Math.cos(a) * (radius + 0.18),
              Math.sin(a) * (radius + 0.18),
              0,
            ]}
            rotation={[0, 0, a]}
          >
            <boxGeometry args={[0.42, radius * 0.24, thickness * 0.9]} />
            <meshStandardMaterial
              map={metalTex}
              color={frozen ? '#7dd3fc' : '#d97706'}
              metalness={0.78}
              roughness={0.28}
            />
          </mesh>
        );
      })}
    </group>
  );
};

interface BurstEvent {
  id: number;
  x: number;
  y: number;
  color: string;
  createdAt: number;
}

const BurstParticles: React.FC<{ bursts: BurstEvent[] }> = ({ bursts }) => {
  const groupRef = useRef<THREE.Group>(null);

  useFrame(() => {
    if (!groupRef.current) return;
    const now = performance.now();
    groupRef.current.children.forEach((child, idx) => {
      const b = bursts[Math.floor(idx / 8)];
      if (!b) return;
      const age = (now - b.createdAt) / 1000;
      const subIdx = idx % 8;
      const angle = (subIdx / 8) * Math.PI * 2;
      const speed = 4.2;
      child.position.set(
        b.x + Math.cos(angle) * speed * age,
        b.y + Math.sin(angle) * speed * age - 4.5 * age * age,
        0.5
      );
      const scale = Math.max(0.01, 1 - age * 1.8);
      child.scale.setScalar(scale);
      child.visible = age < 0.55;
    });
  });

  return (
    <group ref={groupRef}>
      {bursts.flatMap((b) =>
        Array.from({ length: 8 }).map((_, i) => (
          <mesh key={`${b.id}-${i}`} position={[b.x, b.y, 0.5]}>
            <dodecahedronGeometry args={[0.14, 0]} />
            <meshBasicMaterial color={b.color} />
          </mesh>
        ))
      )}
    </group>
  );
};

export const WorkshopProps: React.FC<WorkshopProps> = ({ world, lowQuality }) => {
  const tex = useMemo(() => getWorkshopTextures(), []);
  const [bursts, setBursts] = useState<BurstEvent[]>([]);
  const prevNailCount = useRef(0);
  const prevCrateBroken = useRef(false);

  // Trigger burst particles on nail spawn or crate smash
  useEffect(() => {
    const nails = Object.values(world.nails || {});
    if (nails.length > prevNailCount.current) {
      const latest = nails[nails.length - 1];
      if (latest) {
        setBursts((prev) => [
          ...prev.slice(-3),
          {
            id: Date.now(),
            x: latest.x,
            y: latest.y,
            color: '#fbbf24',
            createdAt: performance.now(),
          },
        ]);
      }
    }
    prevNailCount.current = nails.length;

    const broken = !!world.brokenCrates['crate-z1'];
    if (broken && !prevCrateBroken.current) {
      setBursts((prev) => [
        ...prev.slice(-3),
        {
          id: Date.now() + 1,
          x: INTERACTABLES.crateZ1.x,
          y: INTERACTABLES.crateZ1.y,
          color: '#d97706',
          createdAt: performance.now(),
        },
      ]);
    }
    prevCrateBroken.current = broken;
  }, [world.nails, world.brokenCrates]);

  const gateOpen = world.gateLocks.p1 && world.gateLocks.p2;
  const isGearFrozen = !!world.frozenGears['gear-z2'];
  const isBridgeLowered = !!world.activatedSwitches['switch-z2'];
  const isPulleyActive = !!world.pulleyLifts['pulley-z3'];
  const isRopeDropped = !!world.droppedBridges['rope-z4'];
  const isCrateBroken = !!world.brokenCrates['crate-z1'];

  return (
    <group>
      {/* Handcrafted 2.5D Platforms */}
      {STATIC_PLATFORMS.map((p) => {
        if (p.kind === 'shelf') {
          // Stacked Hardcover Book Platform!
          return (
            <group key={p.id} position={[p.x, p.y, 0]}>
              {/* Book Cover */}
              <mesh castShadow={!lowQuality} receiveShadow={!lowQuality}>
                <boxGeometry args={[p.w, p.h, 2.5]} />
                <meshStandardMaterial color="#7f1d1d" roughness={0.7} />
              </mesh>
              {/* Cream Paper Pages */}
              <mesh position={[0, 0, 0.08]}>
                <boxGeometry args={[p.w - 0.35, p.h - 0.18, 2.38]} />
                <meshStandardMaterial color="#fef3c7" roughness={0.9} />
              </mesh>
            </group>
          );
        }

        if (p.kind === 'anchor') {
          return (
            <mesh
              key={p.id}
              position={[p.x, p.y, -0.45]}
              receiveShadow={!lowQuality}
            >
              <boxGeometry args={[p.w, p.h, 0.85]} />
              <meshStandardMaterial
                map={tex.darkWood}
                color="#7c4a2d"
                roughness={0.85}
              />
            </mesh>
          );
        }

        const isMetal = p.kind === 'metal';
        return (
          <group key={p.id} position={[p.x, p.y, 0]}>
            {/* Main Workbench Plank / Steel Beam */}
            <mesh castShadow={!lowQuality} receiveShadow={!lowQuality}>
              <boxGeometry args={[p.w, p.h, 2.5]} />
              <meshStandardMaterial
                map={isMetal ? tex.brushedMetal : tex.woodPlank}
                color={isMetal ? '#64748b' : '#b4692e'}
                roughness={isMetal ? 0.35 : 0.78}
                metalness={isMetal ? 0.72 : 0.08}
              />
            </mesh>
            {/* Metal Corner Brackets on ends */}
            {!lowQuality && (
              <>
                <mesh position={[-p.w / 2 + 0.25, 0, 0]}>
                  <boxGeometry args={[0.5, p.h + 0.06, 2.58]} />
                  <meshStandardMaterial
                    map={tex.brushedMetal}
                    color="#475569"
                    metalness={0.8}
                    roughness={0.35}
                  />
                </mesh>
                <mesh position={[p.w / 2 - 0.25, 0, 0]}>
                  <boxGeometry args={[0.5, p.h + 0.06, 2.58]} />
                  <meshStandardMaterial
                    map={tex.brushedMetal}
                    color="#475569"
                    metalness={0.8}
                    roughness={0.35}
                  />
                </mesh>
              </>
            )}
          </group>
        );
      })}

      {/* Mossy Stones, Hex Nuts & Screws along Floor Edges */}
      {!lowQuality &&
        [
          { x: 1.2, y: 0.2, kind: 'nut' },
          { x: 7.4, y: 0.22, kind: 'rock' },
          { x: 20.5, y: 0.2, kind: 'nut' },
          { x: 35.5, y: 1.2, kind: 'screw' },
          { x: 44.5, y: 0.2, kind: 'rock' },
          { x: 70.5, y: 0.2, kind: 'nut' },
          { x: 94.0, y: 8.2, kind: 'screw' },
        ].map((prop, i) => (
          <group key={i} position={[prop.x, prop.y, -0.8]}>
            {prop.kind === 'rock' ? (
              <mesh>
                <dodecahedronGeometry args={[0.38, 0]} />
                <meshStandardMaterial
                  map={tex.stoneConcrete}
                  color="#4d7c0f"
                  roughness={0.95}
                />
              </mesh>
            ) : prop.kind === 'nut' ? (
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.28, 0.28, 0.22, 6]} />
                <meshStandardMaterial
                  map={tex.brushedMetal}
                  color="#94a3b8"
                  metalness={0.85}
                  roughness={0.28}
                />
              </mesh>
            ) : (
              <mesh rotation={[0, 0, 0.4]}>
                <cylinderGeometry args={[0.08, 0.08, 0.65, 8]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.25} />
              </mesh>
            )}
          </group>
        ))}

      {/* Zone 1: Cracked Wooden Crate */}
      {!isCrateBroken && (
        <group position={[INTERACTABLES.crateZ1.x, INTERACTABLES.crateZ1.y, 0]}>
          <mesh castShadow={!lowQuality}>
            <boxGeometry
              args={[INTERACTABLES.crateZ1.w, INTERACTABLES.crateZ1.h, 2.0]}
            />
            <meshStandardMaterial
              map={tex.woodPlank}
              color="#d97706"
              roughness={0.82}
            />
          </mesh>
          <mesh position={[0, 0, 1.02]}>
            <boxGeometry args={[0.16, 1.7, 0.06]} />
            <meshStandardMaterial color="#29170b" />
          </mesh>
        </group>
      )}

      {/* Fired Nails (P1) */}
      {Object.values(world.nails || {}).map((nail) => (
        <group key={nail.id} position={[nail.x, nail.y, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow={!lowQuality}>
            <cylinderGeometry args={[0.11, 0.11, 1.9, 10]} />
            <meshStandardMaterial
              map={tex.brushedMetal}
              color="#e2e8f0"
              metalness={0.88}
              roughness={0.2}
            />
          </mesh>
          <mesh position={[0, 0, 0.96]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.34, 0.34, 0.16, 12]} />
            <meshStandardMaterial
              color="#fbbf24"
              emissive="#f59e0b"
              emissiveIntensity={0.65}
              metalness={0.85}
            />
          </mesh>
          <mesh position={[0, 0.13, 0]}>
            <boxGeometry args={[1.65, 0.12, 1.2]} />
            <meshStandardMaterial color="#f59e0b" metalness={0.65} roughness={0.3} />
          </mesh>
        </group>
      ))}

      {/* Zone 2: Giant Interactive Gear */}
      <RotatingGear
        position={[INTERACTABLES.gearZ2.x, INTERACTABLES.gearZ2.y, 0]}
        radius={INTERACTABLES.gearZ2.radius}
        thickness={1.8}
        speed={2.8}
        color="#d97706"
        frozen={isGearFrozen}
        metalTex={tex.brushedMetal}
      />

      {/* Zone 2: Heavy Switch */}
      <group position={[INTERACTABLES.switchZ2.x, INTERACTABLES.switchZ2.y, 0]}>
        <mesh position={[0, isBridgeLowered ? 0.08 : 0.22, 0]}>
          <cylinderGeometry args={[0.68, 0.78, 0.35, 14]} />
          <meshStandardMaterial
            color={isBridgeLowered ? '#22c55e' : '#ef4444'}
            emissive={isBridgeLowered ? '#16a34a' : '#b91c1c'}
            emissiveIntensity={0.6}
            metalness={0.35}
          />
        </mesh>
      </group>

      {/* Zone 2: Giant Ruler Drawbridge */}
      <mesh
        position={[
          INTERACTABLES.drawbridgeZ2.x,
          isBridgeLowered ? INTERACTABLES.drawbridgeZ2.y : 3.2,
          0,
        ]}
        rotation={[0, 0, isBridgeLowered ? 0 : 0.85]}
        castShadow={!lowQuality}
      >
        <boxGeometry
          args={[INTERACTABLES.drawbridgeZ2.w, INTERACTABLES.drawbridgeZ2.h, 2.2]}
        />
        <meshStandardMaterial map={tex.ruler} roughness={0.65} />
      </mesh>

      {/* Zone 3: Pulley Switch & Pulley Lift */}
      <group position={[INTERACTABLES.pulleySwitchZ3.x, INTERACTABLES.pulleySwitchZ3.y, 0]}>
        <mesh position={[0, 0.25, 0]}>
          <boxGeometry args={[1.1, 0.5, 1.1]} />
          <meshStandardMaterial
            color={isPulleyActive ? '#22c55e' : '#38bdf8'}
            emissive={isPulleyActive ? '#16a34a' : '#0284c7'}
            emissiveIntensity={0.65}
          />
        </mesh>
      </group>
      {isPulleyActive && (
        <mesh
          position={[
            INTERACTABLES.pulleyLiftZ3.x,
            INTERACTABLES.pulleyLiftZ3.y,
            0,
          ]}
        >
          <boxGeometry
            args={[INTERACTABLES.pulleyLiftZ3.w, INTERACTABLES.pulleyLiftZ3.h, 2.2]}
          />
          <meshStandardMaterial
            map={tex.brushedMetal}
            color="#38bdf8"
            metalness={0.6}
            roughness={0.32}
          />
        </mesh>
      )}

      {/* Zone 4: Catapult Seesaw & Spring Pad */}
      <mesh
        position={[INTERACTABLES.catapultZ4.x, INTERACTABLES.catapultZ4.y, 0]}
      >
        <boxGeometry
          args={[INTERACTABLES.catapultZ4.w, INTERACTABLES.catapultZ4.h, 2.2]}
        />
        <meshStandardMaterial map={tex.woodPlank} color="#f59e0b" roughness={0.6} />
      </mesh>
      <mesh position={[INTERACTABLES.springZ4.x, INTERACTABLES.springZ4.y, 0]}>
        <cylinderGeometry args={[1.1, 1.2, 0.5, 16]} />
        <meshStandardMaterial
          color="#ef4444"
          emissive="#dc2626"
          emissiveIntensity={0.5}
          metalness={0.45}
        />
      </mesh>

      {/* Zone 4: Rope Release & Dropped Ruler Steps */}
      <mesh position={[INTERACTABLES.ropeReleaseZ4.x, INTERACTABLES.ropeReleaseZ4.y + 0.4, 0]}>
        <boxGeometry args={[0.8, 0.8, 0.8]} />
        <meshStandardMaterial
          color={isRopeDropped ? '#22c55e' : '#fbbf24'}
          emissive={isRopeDropped ? '#16a34a' : '#d97706'}
          emissiveIntensity={0.65}
        />
      </mesh>
      {isRopeDropped &&
        [
          { x: 84.5, y: 1.8 },
          { x: 86.5, y: 3.6 },
          { x: 88.2, y: 5.4 },
          { x: 89.2, y: 7.0 },
        ].map((s, idx) => (
          <mesh key={idx} position={[s.x, s.y, 0]}>
            <boxGeometry args={[2.6, 0.45, 2.0]} />
            <meshStandardMaterial map={tex.ruler} roughness={0.65} />
          </mesh>
        ))}

      {/* Zone 5: Dual Pressure Plates & Golden Gear Gate */}
      <mesh position={[INTERACTABLES.plateP1Z5.x, INTERACTABLES.plateP1Z5.y + 0.08, 0]}>
        <boxGeometry args={[2.2, 0.16, 1.8]} />
        <meshStandardMaterial
          map={tex.brushedMetal}
          color={world.plates.p1 ? '#3b82f6' : '#1e3a8a'}
          emissive={world.plates.p1 ? '#60a5fa' : '#000000'}
          emissiveIntensity={0.85}
        />
      </mesh>
      <mesh position={[INTERACTABLES.plateP2Z5.x, INTERACTABLES.plateP2Z5.y + 0.08, 0]}>
        <boxGeometry args={[2.2, 0.16, 1.8]} />
        <meshStandardMaterial
          map={tex.brushedMetal}
          color={world.plates.p2 ? '#ef4444' : '#7f1d1d'}
          emissive={world.plates.p2 ? '#f87171' : '#000000'}
          emissiveIntensity={0.85}
        />
      </mesh>

      {/* Golden Gear Gate */}
      <group position={[INTERACTABLES.gateZ5.x, INTERACTABLES.gateZ5.y, -0.8]}>
        <mesh>
          <torusGeometry args={[2.3, 0.38, 12, 28]} />
          <meshStandardMaterial
            map={tex.brushedMetal}
            color="#fbbf24"
            emissive={gateOpen ? '#f59e0b' : '#78350f'}
            emissiveIntensity={gateOpen ? 1.3 : 0.3}
            metalness={0.88}
            roughness={0.2}
          />
        </mesh>
        <mesh>
          <circleGeometry args={[2.0, 24]} />
          <meshBasicMaterial
            color={gateOpen ? '#fde047' : '#1c1917'}
            transparent
            opacity={gateOpen ? 0.85 : 0.85}
          />
        </mesh>
      </group>

      {/* Burst Particles */}
      {!lowQuality && bursts.length > 0 && <BurstParticles bursts={bursts} />}
    </group>
  );
};
