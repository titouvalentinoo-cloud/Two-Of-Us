import React, { Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sparkles, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { GraphicsQuality } from '../types/game';
import { getWorkshopTextures } from '../three/proceduralTextures';

interface WorkshopEnvironmentProps {
  graphics: GraphicsQuality;
}

const ParallaxWorkshopBackdrop: React.FC = () => {
  const texture = useTexture('/workshop-bg.png');
  const meshRef = useRef<THREE.Mesh>(null);

  useEffect(() => {
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.ClampToEdgeWrapping;
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.repeat.set(4, 1);
    texture.needsUpdate = true;
  }, [texture]);

  useFrame(({ camera }) => {
    if (meshRef.current) {
      // Subtle 2.5D horizontal parallax scrolling linked to camera X
      meshRef.current.position.x = 58 + camera.position.x * 0.22;
    }
  });

  return (
    <mesh ref={meshRef} position={[58, 7.5, -12]}>
      <planeGeometry args={[200, 44]} />
      <meshStandardMaterial
        map={texture}
        roughness={0.95}
        metalness={0.0}
      />
    </mesh>
  );
};

const BackgroundGear: React.FC<{
  position: [number, number, number];
  radius: number;
  speed: number;
  color: string;
  metalTex: THREE.CanvasTexture;
}> = ({ position, radius, speed, color, metalTex }) => {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.z += speed * dt;
  });

  return (
    <group ref={ref} position={position}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[radius, radius, 0.55, 20]} />
        <meshStandardMaterial
          map={metalTex}
          color={color}
          metalness={0.65}
          roughness={0.4}
        />
      </mesh>
      {Array.from({ length: 10 }).map((_, i) => {
        const a = (i / 10) * Math.PI * 2;
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * (radius + 0.2), Math.sin(a) * (radius + 0.2), 0]}
            rotation={[0, 0, a]}
          >
            <boxGeometry args={[0.45, radius * 0.26, 0.5]} />
            <meshStandardMaterial color={color} metalness={0.65} roughness={0.4} />
          </mesh>
        );
      })}
    </group>
  );
};

const EdisonBulb: React.FC<{
  x: number;
  y: number;
  z: number;
  enablePointLight: boolean;
}> = ({ x, y, z, enablePointLight }) => {
  return (
    <group position={[x, y, z]}>
      {/* Cord to ceiling */}
      <mesh position={[0, 4.5, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 9, 6]} />
        <meshStandardMaterial color="#1c1917" roughness={0.9} />
      </mesh>
      {/* Brass Socket */}
      <mesh position={[0, 0.16, 0]}>
        <cylinderGeometry args={[0.1, 0.12, 0.24, 10]} />
        <meshStandardMaterial color="#b45309" metalness={0.8} roughness={0.3} />
      </mesh>
      {/* Warm Emissive Glass Bulb */}
      <mesh position={[0, -0.06, 0]}>
        <sphereGeometry args={[0.18, 12, 12]} />
        <meshStandardMaterial
          color="#ffcf70"
          emissive="#ffaa44"
          emissiveIntensity={2.2}
          roughness={0.15}
        />
      </mesh>
      {enablePointLight && (
        <pointLight
          position={[0, -0.3, 0.4]}
          color="#ffaa44"
          intensity={14}
          distance={18}
          decay={1.8}
        />
      )}
    </group>
  );
};

export const WorkshopEnvironment: React.FC<WorkshopEnvironmentProps> = ({
  graphics,
}) => {
  const tex = useMemo(() => getWorkshopTextures(), []);
  const isLow = graphics === 'low';
  const isHigh = graphics === 'high';

  const bulbCoords = [
    { x: 6, y: 7.5 },
    { x: 20, y: 7.5 },
    { x: 35, y: 7.5 },
    { x: 52, y: 8.5 },
    { x: 68, y: 7.5 },
    { x: 82, y: 12.5 },
    { x: 98, y: 13.5 },
    { x: 110, y: 13.5 },
  ];

  return (
    <group>
      {/* Seamless Repeating 2.5D Parallax Workshop Backdrop */}
      <Suspense fallback={null}>
        <ParallaxWorkshopBackdrop />
      </Suspense>

      {/* Deep Workshop Floor (below pits) */}
      <mesh position={[60, -8.2, -4]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[190, 24]} />
        <meshStandardMaterial map={tex.darkWood} color="#3b2113" roughness={0.92} />
      </mesh>

      {/* Midground Slowly Rotating Clockwork Gears */}
      {!isLow && (
        <>
          <BackgroundGear position={[14, 7.5, -7.5]} radius={2.8} speed={0.28} color="#b45309" metalTex={tex.brushedMetal} />
          <BackgroundGear position={[34, 8.0, -8.2]} radius={3.4} speed={-0.22} color="#92400e" metalTex={tex.brushedMetal} />
          <BackgroundGear position={[58, 9.2, -8.5]} radius={3.8} speed={0.2} color="#d97706" metalTex={tex.brushedMetal} />
          <BackgroundGear position={[84, 12.5, -8.0]} radius={3.2} speed={-0.25} color="#b45309" metalTex={tex.brushedMetal} />
          <BackgroundGear position={[108, 13.0, -8.0]} radius={3.5} speed={0.24} color="#eab308" metalTex={tex.brushedMetal} />
        </>
      )}

      {/* Foreground 2.5D Parallax Framing Props (z = +3.2, out of camera path) */}
      {!isLow &&
        [12, 36, 62, 88].map((fx, i) => (
          <group key={fx} position={[fx, -3.2, 3.2]}>
            <mesh>
              <boxGeometry args={[7, 1.2, 1.4]} />
              <meshStandardMaterial map={tex.darkWood} color="#3b2113" roughness={0.9} />
            </mesh>
            <mesh position={[1.5, 1.1, 0]} rotation={[0, 0, i % 2 === 0 ? 0.3 : -0.25]}>
              <cylinderGeometry args={[0.24, 0.24, 1.8, 10]} />
              <meshStandardMaterial color={i % 2 === 0 ? '#dc2626' : '#eab308'} roughness={0.5} />
            </mesh>
          </group>
        ))}

      {/* Hanging Warm Edison Lightbulbs */}
      {bulbCoords.map((b, i) => (
        <EdisonBulb
          key={i}
          x={b.x}
          y={b.y}
          z={-1.6}
          enablePointLight={!isLow && i % 2 === 0}
        />
      ))}

      {/* Subtle Floating Dust Motes */}
      <Sparkles
        position={[55, 5, -1]}
        scale={[120, 18, 10]}
        count={isLow ? 25 : isHigh ? 130 : 65}
        speed={0.25}
        size={isHigh ? 2.2 : 1.8}
        color="#ffcf70"
        opacity={0.45}
      />
    </group>
  );
};
