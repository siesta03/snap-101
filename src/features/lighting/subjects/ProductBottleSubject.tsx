import { useEffect, useMemo } from 'react';
import * as THREE from 'three';

export function ProductBottleSubject() {
  const materials = useMemo(() => {
    const plinth = new THREE.MeshStandardMaterial({
      color: '#CBD5E1',
      roughness: 0.78,
      metalness: 0.04,
      envMapIntensity: 0.5,
    });
    const acrylicRiser = new THREE.MeshPhysicalMaterial({
      color: '#E2E8F0',
      roughness: 0.16,
      metalness: 0.05,
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
      envMapIntensity: 1.2,
    });
    const frostedGlass = new THREE.MeshPhysicalMaterial({
      color: '#F1F5F9',
      roughness: 0.22,
      metalness: 0.04,
      transmission: 0.52,
      thickness: 0.42,
      ior: 1.5,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
      envMapIntensity: 1.45,
    });
    const serumCore = new THREE.MeshStandardMaterial({
      color: '#E0AE63',
      roughness: 0.25,
      metalness: 0.12,
      envMapIntensity: 0.9,
    });
    const brushedMetal = new THREE.MeshStandardMaterial({
      color: '#E2E8F0',
      roughness: 0.16,
      metalness: 0.92,
      envMapIntensity: 1.55,
    });
    const labelPaper = new THREE.MeshStandardMaterial({
      color: '#F8FAFC',
      roughness: 0.72,
      metalness: 0.02,
      envMapIntensity: 0.4,
    });
    const labelAccent = new THREE.MeshStandardMaterial({
      color: '#B89552',
      roughness: 0.28,
      metalness: 0.85,
      envMapIntensity: 1.2,
    });

    return {
      plinth,
      acrylicRiser,
      frostedGlass,
      serumCore,
      brushedMetal,
      labelPaper,
      labelAccent,
    };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((mat) => mat.dispose());
    };
  }, [materials]);

  return (
    <group position={[0, 0, 0]}>
      {/* Minimalist matte studio plinth */}
      <mesh
        position={[0, 0.47, 0]}
        material={materials.plinth}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[0.52, 0.94, 0.52]} />
      </mesh>

      {/* Smooth acrylic display riser disc */}
      <mesh
        position={[0, 0.975, 0]}
        material={materials.acrylicRiser}
        castShadow
        receiveShadow
      >
        <cylinderGeometry args={[0.25, 0.26, 0.07, 40]} />
      </mesh>

      {/* Cosmetic / Perfume Bottle centered cleanly in hero light zone */}
      <group position={[0, 1.01, 0]}>
        {/* Heavy glass base rim */}
        <mesh
          position={[0, 0.04, 0]}
          material={materials.frostedGlass}
          castShadow
          receiveShadow
        >
          <cylinderGeometry args={[0.145, 0.148, 0.08, 40]} />
        </mesh>

        {/* Inner golden serum/perfume liquid cylinder */}
        <mesh position={[0, 0.24, 0]} material={materials.serumCore}>
          <cylinderGeometry args={[0.116, 0.116, 0.34, 32]} />
        </mesh>

        {/* Main frosted-glass cylindrical flacon */}
        <mesh
          position={[0, 0.25, 0]}
          material={materials.frostedGlass}
          castShadow
          receiveShadow
        >
          <cylinderGeometry args={[0.142, 0.145, 0.38, 44]} />
        </mesh>

        {/* Tapered bottle shoulder */}
        <mesh
          position={[0, 0.47, 0]}
          material={materials.frostedGlass}
          castShadow
          receiveShadow
        >
          <cylinderGeometry args={[0.068, 0.142, 0.075, 44]} />
        </mesh>

        {/* Brushed metallic spray collar */}
        <mesh
          position={[0, 0.535, 0]}
          material={materials.brushedMetal}
          castShadow
          receiveShadow
        >
          <cylinderGeometry args={[0.056, 0.062, 0.06, 36]} />
        </mesh>

        {/* Metallic luxury cap with subtle top bevel */}
        <mesh
          position={[0, 0.64, 0]}
          material={materials.brushedMetal}
          castShadow
          receiveShadow
        >
          <cylinderGeometry args={[0.078, 0.078, 0.16, 40]} />
        </mesh>
        <mesh
          position={[0, 0.725, 0]}
          material={materials.brushedMetal}
          castShadow
        >
          <cylinderGeometry args={[0.068, 0.078, 0.014, 40]} />
        </mesh>

        {/* Crisp front commercial label plaque (+Z camera-facing) */}
        <mesh
          position={[0, 0.26, 0.142]}
          material={materials.labelPaper}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[0.165, 0.2, 0.012]} />
        </mesh>
        {/* Minimalist embossed gold foil trim lines on label */}
        <mesh position={[0, 0.315, 0.15]} material={materials.labelAccent}>
          <boxGeometry args={[0.11, 0.012, 0.004]} />
        </mesh>
        <mesh position={[0, 0.22, 0.15]} material={materials.labelAccent}>
          <boxGeometry args={[0.08, 0.008, 0.004]} />
        </mesh>
      </group>
    </group>
  );
}
