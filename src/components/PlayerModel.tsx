import React, { Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, useAnimations, useGLTF } from '@react-three/drei';
import { SkeletonUtils } from 'three-stdlib';
import * as THREE from 'three';
import { AnimationState, PlayerRole } from '../types/game';
import { PLAYER_HEIGHT } from '../game/physics';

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
  enableShadows?: boolean;
}

const MODEL_PATHS: Record<PlayerRole, string> = {
  p1: '/models/player1.glb',
  p2: '/models/player2.glb',
};

function resolveClipName(
  names: string[],
  desired: AnimationState,
  activeAction: string | null
): string | null {
  if (!names || names.length === 0) return null;

  const findMatch = (keywords: string[]) =>
    names.find((n) => {
      const lower = n.toLowerCase();
      return keywords.some((k) => lower.includes(k));
    });

  if (activeAction === 'power' || desired === 'pound' || desired === 'grapple') {
    const match = findMatch(['attack', 'swing', 'shoot', 'power', 'punch', 'hit', 'action']);
    if (match) return match;
  }

  if (desired === 'jump' || desired === 'fall') {
    const match = findMatch(['jump', 'air', 'fall', 'leap']);
    if (match) return match;
  }

  if (desired === 'run') {
    const match = findMatch(['run', 'walk', 'sprint', 'move']);
    if (match) return match;
  }

  const idleMatch = findMatch(['idle', 'stand', 'breathe']);
  return idleMatch || names[0];
}

const GLBCharacterMesh: React.FC<{
  role: PlayerRole;
  positionRef: PlayerModelProps['positionRef'];
  enableShadows: boolean;
}> = ({ role, positionRef, enableShadows }) => {
  const gltf = useGLTF(MODEL_PATHS[role]);
  const modelGroupRef = useRef<THREE.Group>(null);
  const currentClipRef = useRef<string | null>(null);

  const clonedScene = useMemo(() => {
    const clone = SkeletonUtils.clone(gltf.scene);

    // Reset transforms before measuring bounding box
    clone.position.set(0, 0, 0);
    clone.rotation.set(0, 0, 0);
    clone.scale.set(1, 1, 1);
    clone.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());

    const scale = size.y > 0.001 ? PLAYER_HEIGHT / size.y : 1;
    clone.scale.setScalar(scale);
    clone.position.set(
      -center.x * scale,
      -box.min.y * scale,
      -center.z * scale
    );

    clone.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        obj.castShadow = enableShadows;
        obj.receiveShadow = enableShadows;
      }
    });

    return clone;
  }, [gltf.scene, enableShadows]);

  const { actions, names } = useAnimations(gltf.animations, modelGroupRef);

  // Clean up actions on unmount
  useEffect(() => {
    return () => {
      Object.values(actions).forEach((action) => action?.stop());
    };
  }, [actions]);

  useFrame(() => {
    const p = positionRef.current;
    if (!modelGroupRef.current) return;

    // Face right (+Math.PI/2) or left (-Math.PI/2)
    const targetRotY = p.facing === 1 ? Math.PI / 2 : -Math.PI / 2;
    modelGroupRef.current.rotation.y = THREE.MathUtils.lerp(
      modelGroupRef.current.rotation.y,
      targetRotY,
      0.24
    );

    // Smoothly transition animation clip
    const nextClip = resolveClipName(names, p.animationState, p.activeAction);
    if (nextClip && nextClip !== currentClipRef.current) {
      if (currentClipRef.current && actions[currentClipRef.current]) {
        actions[currentClipRef.current]?.fadeOut(0.15);
      }
      const nextAction = actions[nextClip];
      if (nextAction) {
        nextAction.reset().fadeIn(0.15).play();
      }
      currentClipRef.current = nextClip;
    }
  });

  return (
    <group ref={modelGroupRef}>
      <primitive object={clonedScene} />
    </group>
  );
};

class GLBErrorBoundary extends React.Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

const FallbackCharacterMesh: React.FC<{ role: PlayerRole }> = ({ role }) => {
  const isP1 = role === 'p1';
  return (
    <group>
      <mesh position={[0, 0.8, 0]}>
        <capsuleGeometry args={[0.28, 0.75, 8, 12]} />
        <meshStandardMaterial color={isP1 ? '#2563eb' : '#dc2626'} roughness={0.6} />
      </mesh>
      <mesh position={[0, 1.38, 0]}>
        <sphereGeometry args={[0.24, 12, 12]} />
        <meshStandardMaterial color="#f5cba7" roughness={0.6} />
      </mesh>
    </group>
  );
};

export const PlayerModel: React.FC<PlayerModelProps> = ({
  role,
  positionRef,
  label,
  isLocal,
  pingActive,
  enableShadows = false,
}) => {
  const rootRef = useRef<THREE.Group>(null);
  const pingRingRef = useRef<THREE.Mesh>(null);
  const isP1 = role === 'p1';

  useFrame((state) => {
    const p = positionRef.current;
    if (!rootRef.current) return;

    rootRef.current.position.set(p.x, p.y, 0);

    if (pingRingRef.current) {
      if (pingActive) {
        const s = 1 + ((state.clock.elapsedTime * 2.4) % 1.4);
        pingRingRef.current.scale.set(s, s, 1);
        pingRingRef.current.visible = true;
      } else {
        pingRingRef.current.visible = false;
      }
    }
  });

  return (
    <group ref={rootRef}>
      <GLBErrorBoundary fallback={<FallbackCharacterMesh role={role} />}>
        <Suspense fallback={<FallbackCharacterMesh role={role} />}>
          <GLBCharacterMesh
            role={role}
            positionRef={positionRef}
            enableShadows={enableShadows}
          />
        </Suspense>
      </GLBErrorBoundary>

      {/* Ping Beacon Ring */}
      <mesh ref={pingRingRef} position={[0, 1.0, 0]} visible={false}>
        <torusGeometry args={[1.05, 0.06, 8, 24]} />
        <meshBasicMaterial color="#fde047" transparent opacity={0.9} />
      </mesh>

      {/* Overhead Role Tag */}
      <Html
        position={[0, 2.15, 0]}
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
