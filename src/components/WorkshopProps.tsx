import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { WorldState } from '../types/game';
import { INTERACTABLES, STATIC_PLATFORMS } from '../game/levelData';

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
}> = ({ position, radius, thickness = 0.5, speed, color = '#b45309', frozen }) => {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (ref.current && !frozen) {
      ref.current.rotation.z += speed * dt;
    }
  });

  const teethCount = 12;
  return (
    <group ref={ref} position={position}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[radius, radius, thickness, 20]} />
        <meshStandardMaterial
          color={frozen ? '#38bdf8' : color}
          metalness={0.7}
          roughness={0.35}
        />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[radius * 0.32, radius * 0.32, thickness + 0.14, 12]} />
        <meshStandardMaterial color="#451a03" metalness={0.8} roughness={0.3} />
      </mesh>
      {Array.from({ length: teethCount }).map((_, i) => {
        const a = (i / teethCount) * Math.PI * 2;
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * (radius + 0.18), Math.sin(a) * (radius + 0.18), 0]}
            rotation={[0, 0, a]}
          >
            <boxGeometry args={[0.42, radius * 0.24, thickness * 0.9]} />
            <meshStandardMaterial
              color={frozen ? '#7dd3fc' : '#d97706'}
              metalness={0.75}
              roughness={0.3}
            />
          </mesh>
        );
      })}
    </group>
  );
};

export const WorkshopProps: React.FC<WorkshopProps> = ({ world, lowQuality }) => {
  const gateOpen = world.gateLocks.p1 && world.gateLocks.p2;
  const isGearFrozen = !!world.frozenGears['gear-z2'];
  const isBridgeLowered = !!world.activatedSwitches['switch-z2'];
  const isPulleyActive = !!world.pulleyLifts['pulley-z3'];
  const isRopeDropped = !!world.droppedBridges['rope-z4'];
  const isCrateBroken = !!world.brokenCrates['crate-z1'];

  const colorMap: Record<string, string> = {
    wood: '#92400e',
    shelf: '#b45309',
    metal: '#475569',
    anchor: '#78350f',
  };

  return (
    <group>
      {/* Workshop Pegboard Backdrop */}
      <mesh position={[58, 5, -5.5]}>
        <planeGeometry args={[150, 32]} />
        <meshStandardMaterial color="#27170e" roughness={0.95} />
      </mesh>

      {/* Decorative Background Giant Gears & Thread Spools */}
      {!lowQuality && (
        <>
          <RotatingGear position={[8, 6, -3.5]} radius={2.8} speed={0.4} color="#92400e" />
          <RotatingGear position={[26, 7, -4]} radius={3.6} speed={-0.3} color="#78350f" />
          <RotatingGear position={[54, 8, -4.2]} radius={4.0} speed={0.25} color="#a16207" />
          <RotatingGear position={[85, 11, -3.8]} radius={3.2} speed={-0.35} color="#92400e" />
        </>
      )}

      {/* Giant Thread Spools */}
      {[14, 42, 70, 96].map((sx, idx) => (
        <group key={sx} position={[sx, 1.5, -2.8]}>
          <mesh>
            <cylinderGeometry args={[0.9, 0.9, 2.6, 12]} />
            <meshStandardMaterial
              color={idx % 2 === 0 ? '#dc2626' : '#2563eb'}
              roughness={0.8}
            />
          </mesh>
          <mesh position={[0, 1.35, 0]}>
            <cylinderGeometry args={[1.2, 1.2, 0.2, 12]} />
            <meshStandardMaterial color="#78350f" roughness={0.7} />
          </mesh>
          <mesh position={[0, -1.35, 0]}>
            <cylinderGeometry args={[1.2, 1.2, 0.2, 12]} />
            <meshStandardMaterial color="#78350f" roughness={0.7} />
          </mesh>
        </group>
      ))}

      {/* Static Platforms & Anchor Walls */}
      {STATIC_PLATFORMS.map((p) => (
        <mesh
          key={p.id}
          position={[p.x, p.y, p.kind === 'anchor' ? -0.45 : 0]}
          receiveShadow={!lowQuality}
        >
          <boxGeometry args={[p.w, p.h, p.kind === 'anchor' ? 0.8 : 2.4]} />
          <meshStandardMaterial
            color={colorMap[p.kind] || '#78350f'}
            roughness={p.kind === 'metal' ? 0.4 : 0.82}
            metalness={p.kind === 'metal' ? 0.6 : 0.05}
          />
        </mesh>
      ))}

      {/* Zone 1: Cracked Wooden Crate */}
      {!isCrateBroken && (
        <group position={[INTERACTABLES.crateZ1.x, INTERACTABLES.crateZ1.y, 0]}>
          <mesh>
            <boxGeometry args={[INTERACTABLES.crateZ1.w, INTERACTABLES.crateZ1.h, 2.0]} />
            <meshStandardMaterial color="#d97706" roughness={0.85} />
          </mesh>
          {/* Crack accent */}
          <mesh position={[0, 0, 1.02]}>
            <boxGeometry args={[0.14, 1.6, 0.06]} />
            <meshStandardMaterial color="#451a03" />
          </mesh>
        </group>
      )}

      {/* Fired Nails (P1) */}
      {Object.values(world.nails || {}).map((nail) => (
        <group key={nail.id} position={[nail.x, nail.y, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.1, 0.1, 1.9, 10]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.2} />
          </mesh>
          {/* Nail head */}
          <mesh position={[0, 0, 0.95]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.32, 0.32, 0.16, 12]} />
            <meshStandardMaterial
              color="#fbbf24"
              emissive="#f59e0b"
              emissiveIntensity={0.4}
              metalness={0.8}
            />
          </mesh>
          {/* Platform highlight bar */}
          <mesh position={[0, 0.12, 0]}>
            <boxGeometry args={[1.65, 0.12, 1.2]} />
            <meshStandardMaterial color="#f59e0b" metalness={0.6} roughness={0.3} />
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
      />

      {/* Zone 2: Heavy Switch */}
      <group position={[INTERACTABLES.switchZ2.x, INTERACTABLES.switchZ2.y, 0]}>
        <mesh position={[0, isBridgeLowered ? 0.08 : 0.22, 0]}>
          <cylinderGeometry args={[0.65, 0.75, 0.35, 14]} />
          <meshStandardMaterial
            color={isBridgeLowered ? '#22c55e' : '#ef4444'}
            emissive={isBridgeLowered ? '#16a34a' : '#b91c1c'}
            emissiveIntensity={0.5}
          />
        </mesh>
      </group>

      {/* Zone 2: Drawbridge */}
      <mesh
        position={[
          INTERACTABLES.drawbridgeZ2.x,
          isBridgeLowered ? INTERACTABLES.drawbridgeZ2.y : 3.2,
          0,
        ]}
        rotation={[0, 0, isBridgeLowered ? 0 : 0.85]}
      >
        <boxGeometry
          args={[INTERACTABLES.drawbridgeZ2.w, INTERACTABLES.drawbridgeZ2.h, 2.2]}
        />
        <meshStandardMaterial color="#b45309" roughness={0.75} />
      </mesh>

      {/* Zone 3: Pulley Switch & Pulley Lift */}
      <group position={[INTERACTABLES.pulleySwitchZ3.x, INTERACTABLES.pulleySwitchZ3.y, 0]}>
        <mesh position={[0, 0.25, 0]}>
          <boxGeometry args={[1.1, 0.5, 1.1]} />
          <meshStandardMaterial
            color={isPulleyActive ? '#22c55e' : '#38bdf8'}
            emissive={isPulleyActive ? '#16a34a' : '#0284c7'}
            emissiveIntensity={0.6}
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
          <meshStandardMaterial color="#38bdf8" metalness={0.5} roughness={0.35} />
        </mesh>
      )}

      {/* Zone 4: Catapult Seesaw & Spring Pad */}
      <mesh
        position={[
          INTERACTABLES.catapultZ4.x,
          INTERACTABLES.catapultZ4.y,
          0,
        ]}
      >
        <boxGeometry
          args={[INTERACTABLES.catapultZ4.w, INTERACTABLES.catapultZ4.h, 2.2]}
        />
        <meshStandardMaterial color="#f59e0b" roughness={0.5} />
      </mesh>
      <mesh position={[INTERACTABLES.springZ4.x, INTERACTABLES.springZ4.y, 0]}>
        <cylinderGeometry args={[1.1, 1.2, 0.5, 16]} />
        <meshStandardMaterial
          color="#ef4444"
          emissive="#dc2626"
          emissiveIntensity={0.4}
          metalness={0.4}
        />
      </mesh>

      {/* Zone 4: Rope Release & Dropped Steps */}
      <mesh position={[INTERACTABLES.ropeReleaseZ4.x, INTERACTABLES.ropeReleaseZ4.y + 0.4, 0]}>
        <boxGeometry args={[0.8, 0.8, 0.8]} />
        <meshStandardMaterial
          color={isRopeDropped ? '#22c55e' : '#fbbf24'}
          emissive={isRopeDropped ? '#16a34a' : '#d97706'}
          emissiveIntensity={0.6}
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
            <meshStandardMaterial color="#d97706" roughness={0.8} />
          </mesh>
        ))}

      {/* Zone 5: Dual Pressure Plates & Golden Gear Gate */}
      <mesh position={[INTERACTABLES.plateP1Z5.x, INTERACTABLES.plateP1Z5.y + 0.08, 0]}>
        <boxGeometry args={[2.2, 0.16, 1.8]} />
        <meshStandardMaterial
          color={world.plates.p1 ? '#3b82f6' : '#1e3a8a'}
          emissive={world.plates.p1 ? '#60a5fa' : '#000000'}
          emissiveIntensity={0.8}
        />
      </mesh>
      <mesh position={[INTERACTABLES.plateP2Z5.x, INTERACTABLES.plateP2Z5.y + 0.08, 0]}>
        <boxGeometry args={[2.2, 0.16, 1.8]} />
        <meshStandardMaterial
          color={world.plates.p2 ? '#ef4444' : '#7f1d1d'}
          emissive={world.plates.p2 ? '#f87171' : '#000000'}
          emissiveIntensity={0.8}
        />
      </mesh>

      {/* Golden Gear Gate */}
      <group position={[INTERACTABLES.gateZ5.x, INTERACTABLES.gateZ5.y, -0.8]}>
        <mesh>
          <torusGeometry args={[2.3, 0.38, 12, 28]} />
          <meshStandardMaterial
            color="#fbbf24"
            emissive={gateOpen ? '#f59e0b' : '#78350f'}
            emissiveIntensity={gateOpen ? 1.2 : 0.25}
            metalness={0.85}
            roughness={0.2}
          />
        </mesh>
        <mesh>
          <circleGeometry args={[2.0, 24]} />
          <meshBasicMaterial
            color={gateOpen ? '#fde047' : '#1c1917'}
            transparent
            opacity={gateOpen ? 0.8 : 0.85}
          />
        </mesh>
      </group>
    </group>
  );
};
