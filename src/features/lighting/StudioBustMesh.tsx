export function StudioBustMesh() {
  const clayColor = '#D5D9DF';
  const pedestalColor = '#2A2F36';

  return (
    <group position={[0, 0, 0]}>
      {/* Matte studio display pedestal */}
      <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.17, 0.21, 0.88, 32]} />
        <meshStandardMaterial
          color={pedestalColor}
          roughness={0.86}
          metalness={0.08}
        />
      </mesh>
      <mesh position={[0, 0.89, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.19, 0.17, 0.04, 32]} />
        <meshStandardMaterial
          color="#373D47"
          roughness={0.75}
          metalness={0.12}
        />
      </mesh>

      {/* Sculpted shoulders & upper torso */}
      <mesh
        position={[0, 1.07, -0.01]}
        scale={[1.45, 0.72, 0.66]}
        castShadow
        receiveShadow
      >
        <sphereGeometry args={[0.21, 32, 24]} />
        <meshStandardMaterial
          color={clayColor}
          roughness={0.78}
          metalness={0.03}
        />
      </mesh>

      {/* Chest / sternum taper */}
      <mesh position={[0, 0.99, 0.01]} castShadow receiveShadow>
        <cylinderGeometry args={[0.21, 0.14, 0.18, 28]} />
        <meshStandardMaterial
          color={clayColor}
          roughness={0.78}
          metalness={0.03}
        />
      </mesh>

      {/* Neck column */}
      <mesh position={[0, 1.25, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.068, 0.082, 0.2, 28]} />
        <meshStandardMaterial
          color={clayColor}
          roughness={0.76}
          metalness={0.03}
        />
      </mesh>

      {/* Head assembly centered around eye level y = 1.45m, facing +Z */}
      <group position={[0, 1.46, 0.01]}>
        {/* Cranium & upper face ovoid */}
        <mesh scale={[0.88, 1.08, 0.96]} castShadow receiveShadow>
          <sphereGeometry args={[0.155, 36, 28]} />
          <meshStandardMaterial
            color={clayColor}
            roughness={0.74}
            metalness={0.03}
          />
        </mesh>

        {/* Sculpted jawline & chin */}
        <mesh
          position={[0, -0.1, 0.045]}
          scale={[0.68, 0.66, 0.74]}
          castShadow
          receiveShadow
        >
          <sphereGeometry args={[0.1, 24, 18]} />
          <meshStandardMaterial
            color={clayColor}
            roughness={0.74}
            metalness={0.03}
          />
        </mesh>

        {/* Brow ridge (casts authentic eye-socket shadows under top/Butterfly/Rembrandt light) */}
        <mesh
          position={[0, 0.042, 0.125]}
          scale={[1.05, 0.32, 0.45]}
          castShadow
          receiveShadow
        >
          <capsuleGeometry args={[0.032, 0.075, 10, 16]} />
          <meshStandardMaterial
            color={clayColor}
            roughness={0.74}
            metalness={0.03}
          />
        </mesh>

        {/* Sculpted nose bridge & tip (creates Rembrandt cheek triangle & Butterfly under-nose shadow) */}
        <mesh
          position={[0, -0.008, 0.156]}
          rotation={[0.32, 0, 0]}
          castShadow
          receiveShadow
        >
          <coneGeometry args={[0.025, 0.078, 16]} />
          <meshStandardMaterial
            color={clayColor}
            roughness={0.72}
            metalness={0.03}
          />
        </mesh>

        {/* Cheekbone planes (catch Rembrandt triangle light cleanly) */}
        <mesh
          position={[-0.068, -0.024, 0.108]}
          scale={[0.9, 0.75, 0.7]}
          castShadow
          receiveShadow
        >
          <sphereGeometry args={[0.046, 20, 16]} />
          <meshStandardMaterial
            color={clayColor}
            roughness={0.74}
            metalness={0.03}
          />
        </mesh>
        <mesh
          position={[0.068, -0.024, 0.108]}
          scale={[0.9, 0.75, 0.7]}
          castShadow
          receiveShadow
        >
          <sphereGeometry args={[0.046, 20, 16]} />
          <meshStandardMaterial
            color={clayColor}
            roughness={0.74}
            metalness={0.03}
          />
        </mesh>

        {/* Subtle lip ridge */}
        <mesh
          position={[0, -0.074, 0.126]}
          rotation={[0, 0, Math.PI / 2]}
          castShadow
          receiveShadow
        >
          <capsuleGeometry args={[0.011, 0.032, 8, 12]} />
          <meshStandardMaterial
            color={clayColor}
            roughness={0.74}
            metalness={0.03}
          />
        </mesh>

        {/* Ears for clear rim-light edge separation */}
        <mesh
          position={[-0.136, -0.005, -0.005]}
          scale={[0.45, 1.0, 0.72]}
          castShadow
          receiveShadow
        >
          <sphereGeometry args={[0.034, 16, 12]} />
          <meshStandardMaterial
            color={clayColor}
            roughness={0.75}
            metalness={0.03}
          />
        </mesh>
        <mesh
          position={[0.136, -0.005, -0.005]}
          scale={[0.45, 1.0, 0.72]}
          castShadow
          receiveShadow
        >
          <sphereGeometry args={[0.034, 16, 12]} />
          <meshStandardMaterial
            color={clayColor}
            roughness={0.75}
            metalness={0.03}
          />
        </mesh>
      </group>
    </group>
  );
}
