import { useEffect, useMemo } from 'react';
import * as THREE from 'three';

export function ReflectiveSculptureSubject() {
  const materials = useMemo(() => {
    const pedestal = new THREE.MeshStandardMaterial({
      color: '#1E2228',
      roughness: 0.42,
      metalness: 0.35,
      envMapIntensity: 0.8,
    });
    const chrome = new THREE.MeshStandardMaterial({
      color: '#F8FAFC',
      roughness: 0.04,
      metalness: 0.96,
      envMapIntensity: 1.65,
    });
    const glassPrism = new THREE.MeshPhysicalMaterial({
      color: '#E0F2FE',
      roughness: 0.05,
      metalness: 0.28,
      transmission: 0.35,
      thickness: 0.6,
      ior: 1.54,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.7,
    });
    const titaniumAccent = new THREE.MeshStandardMaterial({
      color: '#94A3B8',
      roughness: 0.12,
      metalness: 0.94,
      envMapIntensity: 1.5,
    });

    return { pedestal, chrome, glassPrism, titaniumAccent };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((mat) => mat.dispose());
    };
  }, [materials]);

  return (
    <group position={[0, 0, 0]}>
      {/* Dark anodized architectural display column */}
      <mesh
        position={[0, 0.47, 0]}
        material={materials.pedestal}
        castShadow
        receiveShadow
      >
        <cylinderGeometry args={[0.24, 0.28, 0.94, 40]} />
      </mesh>
      <mesh
        position={[0, 0.955, 0]}
        material={materials.titaniumAccent}
        castShadow
        receiveShadow
      >
        <cylinderGeometry args={[0.27, 0.26, 0.03, 40]} />
      </mesh>

      {/* Mirror-chrome hero sphere (mirrors exact softbox positions & colors) */}
      <mesh
        position={[-0.08, 1.35, 0.02]}
        material={materials.chrome}
        castShadow
        receiveShadow
      >
        <sphereGeometry args={[0.225, 48, 36]} />
      </mesh>

      {/* Tilted sculptural chrome ring framing the sphere */}
      <mesh
        position={[-0.08, 1.35, 0.02]}
        rotation={[0.55, -0.42, 0.2]}
        material={materials.titaniumAccent}
        castShadow
      >
        <torusGeometry args={[0.28, 0.014, 20, 64]} />
      </mesh>

      {/* Beveled reflective glass/metallic triangular prism */}
      <mesh
        position={[0.21, 1.24, 0.08]}
        rotation={[0.08, 0.58, -0.1]}
        material={materials.glassPrism}
        castShadow
        receiveShadow
      >
        <cylinderGeometry args={[0.125, 0.14, 0.52, 3]} />
      </mesh>

      {/* Companion small chrome specular ball in foreground right */}
      <mesh
        position={[0.14, 1.055, 0.18]}
        material={materials.chrome}
        castShadow
        receiveShadow
      >
        <sphereGeometry args={[0.085, 32, 24]} />
      </mesh>
    </group>
  );
}
