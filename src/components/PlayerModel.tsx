import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { AnimationState, PlayerRole } from '../types/game';

interface PlayerModelProps {
  role: PlayerRole;
  positionRef: React.MutableRefObject<{
    x: number;
    y: number;
    facing: 1 | -1;
    animationState: AnimationState;
    activeAction: string | null;
  }>;
  label: string;
  isLocal: boolean;
  pingActive: boolean;
}

export const PlayerModel: React.FC<PlayerModelProps> = ({
  role,
  positionRef,
  label,
  isLocal,
  pingActive,
}) => {
  const rootRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Mesh>(null);
  const rightLegRef = useRef<THREE.Mesh>(null);
  const toolArmRef = useRef<THREE.Group>(null);
  const pingRingRef = useRef<THREE.Mesh>(null);

  const isP1 = role === 'p1';
  const suitColor = isP1 ? '#2563eb' : '#dc2626';
  const accentColor = isP1 ? '#f59e0b' : '#38bdf8';

  useFrame((state) => {
    const p = positionRef.current;
    if (!rootRef.current || !bodyRef.current) return;

    rootRef.current.position.set(p.x, p.y, 0);
    const targetRotY = p.facing === 1 ? 0.25 : Math.PI - 0.25;
    bodyRef.current.rotation.y = THREE.MathUtils.lerp(
      bodyRef.current.rotation.y,
      targetRotY,
      0.22
    );

    const t = state.clock.elapsedTime;
    // Leg & arm animation
    if (p.animationState === 'run') {
      const swing = Math.sin(t * 14) * 0.55;
      if (leftLegRef.current) leftLegRef.current.rotation.x = swing;
      if (rightLegRef.current) rightLegRef.current.rotation.x = -swing;
      bodyRef.current.position.y = Math.abs(Math.sin(t * 14)) * 0.06;
    } else if (p.animationState === 'jump' || p.animationState === 'fall') {
      if (leftLegRef.current) leftLegRef.current.rotation.x = 0.4;
      if (rightLegRef.current) rightLegRef.current.rotation.x = -0.35;
      bodyRef.current.position.y = 0;
    } else {
      if (leftLegRef.current)
        leftLegRef.current.rotation.x = THREE.MathUtils.lerp(
          leftLegRef.current.rotation.x,
          0,
          0.2
        );
      if (rightLegRef.current)
        rightLegRef.current.rotation.x = THREE.MathUtils.lerp(
          rightLegRef.current.rotation.x,
          0,
          0.2
        );
      bodyRef.current.position.y = Math.sin(t * 3) * 0.025;
    }

    // Tool arm swing
    if (toolArmRef.current) {
      if (p.activeAction === 'power' || p.animationState === 'pound') {
        toolArmRef.current.rotation.x = isP1
          ? -0.35
          : Math.sin(t * 24) * 1.1 + 0.5;
      } else {
        toolArmRef.current.rotation.x = THREE.MathUtils.lerp(
          toolArmRef.current.rotation.x,
          0,
          0.2
        );
      }
    }

    // Ping beacon pulse
    if (pingRingRef.current) {
      if (pingActive) {
        const s = 1 + ((t * 2.5) % 1.4);
        pingRingRef.current.scale.set(s, s, 1);
        pingRingRef.current.visible = true;
      } else {
        pingRingRef.current.visible = false;
      }
    }
  });

  return (
    <group ref={rootRef}>
      <group ref={bodyRef}>
        {/* Legs */}
        <mesh ref={leftLegRef} position={[-0.14, 0.3, 0]}>
          <boxGeometry args={[0.2, 0.55, 0.22]} />
          <meshStandardMaterial color="#1e293b" roughness={0.7} />
        </mesh>
        <mesh ref={rightLegRef} position={[0.14, 0.3, 0]}>
          <boxGeometry args={[0.2, 0.55, 0.22]} />
          <meshStandardMaterial color="#1e293b" roughness={0.7} />
        </mesh>

        {/* Torso / Overalls */}
        <mesh position={[0, 0.82, 0]}>
          <boxGeometry args={[0.52, 0.62, 0.36]} />
          <meshStandardMaterial color={suitColor} roughness={0.55} />
        </mesh>

        {/* Belt */}
        <mesh position={[0, 0.58, 0]}>
          <boxGeometry args={[0.55, 0.1, 0.38]} />
          <meshStandardMaterial color="#78350f" roughness={0.6} />
        </mesh>

        {/* Head */}
        <mesh position={[0, 1.32, 0]}>
          <sphereGeometry args={[0.26, 14, 14]} />
          <meshStandardMaterial color="#fed7aa" roughness={0.6} />
        </mesh>

        {/* Eyes / Goggles */}
        <mesh position={[0.12, 1.35, 0.2]}>
          <sphereGeometry args={[0.055, 8, 8]} />
          <meshStandardMaterial
            color={accentColor}
            emissive={accentColor}
            emissiveIntensity={0.6}
          />
        </mesh>
        <mesh position={[-0.08, 1.35, 0.22]}>
          <sphereGeometry args={[0.055, 8, 8]} />
          <meshStandardMaterial
            color={accentColor}
            emissive={accentColor}
            emissiveIntensity={0.6}
          />
        </mesh>

        {/* Cap / Helmet */}
        {isP1 ? (
          <mesh position={[0, 1.52, 0.04]}>
            <cylinderGeometry args={[0.24, 0.27, 0.14, 12]} />
            <meshStandardMaterial color="#1d4ed8" roughness={0.5} />
          </mesh>
        ) : (
          <mesh position={[0, 1.52, 0]}>
            <sphereGeometry args={[0.27, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#b91c1c" roughness={0.4} metalness={0.3} />
          </mesh>
        )}

        {/* Tool Arm + Signature Weapon */}
        <group ref={toolArmRef} position={[0.32, 0.92, 0.12]}>
          {isP1 ? (
            /* Glowing Brass Nail Gun */
            <group position={[0.15, -0.05, 0.18]}>
              <mesh>
                <boxGeometry args={[0.18, 0.18, 0.56]} />
                <meshStandardMaterial
                  color="#d97706"
                  metalness={0.75}
                  roughness={0.25}
                />
              </mesh>
              <mesh position={[0, 0.02, 0.32]}>
                <cylinderGeometry args={[0.045, 0.045, 0.16, 10]} />
                <meshStandardMaterial
                  color="#fbbf24"
                  emissive="#f59e0b"
                  emissiveIntensity={0.9}
                  metalness={0.8}
                />
              </mesh>
            </group>
          ) : (
            /* Oversized Magnetic Hammer */
            <group position={[0.14, 0.08, 0.2]}>
              {/* Handle */}
              <mesh rotation={[Math.PI / 4, 0, 0]}>
                <cylinderGeometry args={[0.045, 0.045, 0.75, 8]} />
                <meshStandardMaterial color="#78350f" roughness={0.7} />
              </mesh>
              {/* Hammer Head */}
              <mesh position={[0, 0.25, 0.26]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.18, 0.18, 0.52, 12]} />
                <meshStandardMaterial
                  color="#64748b"
                  metalness={0.8}
                  roughness={0.25}
                />
              </mesh>
              {/* Magnetic glowing coil ring */}
              <mesh position={[0, 0.25, 0.26]} rotation={[0, 0, Math.PI / 2]}>
                <torusGeometry args={[0.19, 0.03, 8, 16]} />
                <meshStandardMaterial
                  color="#38bdf8"
                  emissive="#0ea5e9"
                  emissiveIntensity={1.2}
                />
              </mesh>
            </group>
          )}
        </group>
      </group>

      {/* Ping Beacon Ring */}
      <mesh ref={pingRingRef} position={[0, 0.9, 0]} visible={false}>
        <torusGeometry args={[0.95, 0.06, 8, 24]} />
        <meshBasicMaterial color="#fde047" transparent opacity={0.85} />
      </mesh>

      {/* Overhead Name / Role Tag */}
      <Html
        position={[0, 2.05, 0]}
        center
        distanceFactor={14}
        style={{ pointerEvents: 'none' }}
      >
        <div
          className={`px-2 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap shadow-md border ${
            isP1
              ? 'bg-blue-950/90 text-amber-300 border-amber-400/60'
              : 'bg-red-950/90 text-sky-300 border-sky-400/60'
          } ${isLocal ? 'ring-1 ring-white/50' : ''}`}
        >
          {label}
        </div>
      </Html>
    </group>
  );
};
