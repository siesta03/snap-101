import { Environment, Lightformer, OrbitControls } from '@react-three/drei';
import { Canvas, useThree } from '@react-three/fiber';
import { RotateCcw } from 'lucide-react';
import { Component, type ReactNode, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import {
  calculateBackdropEmissiveIntensity,
  calculateBackdropLightIntensity,
  calculateBackdropSceneHex,
  calculateLightColorHex,
  calculateLightIntensity,
  calculateLightPosition3D,
  calculateSpotBeamParams,
  clamp,
  isHighKeySilhouetteSetup,
  STUDIO_SUBJECT_EYE_HEIGHT_M,
} from '../../engine';
import { useLightingStore } from '../../store';
import type {
  StudioBackdropSettings,
  StudioLight,
  StudioSubjectId,
} from '../../types/photography';
import {
  PortraitBustSubject,
  ProductBottleSubject,
  ReflectiveSculptureSubject,
} from './subjects';

interface WebGLErrorBoundaryProps {
  children: ReactNode;
}

interface WebGLErrorBoundaryState {
  hasError: boolean;
}

class WebGLErrorBoundary extends Component<
  WebGLErrorBoundaryProps,
  WebGLErrorBoundaryState
> {
  state: WebGLErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): WebGLErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center text-slate-300">
          <p className="font-mono text-xs uppercase tracking-wider text-amber-400">
            WebGL Preview Unavailable
          </p>
          <p className="mt-2 max-w-sm text-xs text-slate-400">
            Your browser or graphics context could not initialize WebGL. You can
            still plan light geometry using the 2D top-down studio diagram.
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}

interface CycloramaBackdropProps {
  backdrop: StudioBackdropSettings;
}

function CycloramaBackdrop({ backdrop }: CycloramaBackdropProps) {
  const coveGeometry = useMemo(() => {
    // Smooth studio infinity cyclorama sweeping from floor into vertical wall
    const points: THREE.Vector2[] = [];
    const width = 14;
    const floorDepth = 4.5;
    const curveRadius = 1.6;
    const wallHeight = 5.5;

    // Front floor to start of cove curve
    points.push(new THREE.Vector2(floorDepth, 0));
    points.push(new THREE.Vector2(-1.2, 0));

    // Quarter-circle cyclorama cove curve
    const segments = 16;
    for (let i = 1; i <= segments; i += 1) {
      const theta = (i / segments) * (Math.PI / 2);
      const z = -1.2 - Math.sin(theta) * curveRadius;
      const y = curveRadius - Math.cos(theta) * curveRadius;
      points.push(new THREE.Vector2(z, y));
    }

    // Vertical wall up to ceiling
    points.push(new THREE.Vector2(-1.2 - curveRadius, wallHeight));

    const positions: number[] = [];
    const indices: number[] = [];
    const halfW = width / 2;

    for (let i = 0; i < points.length; i += 1) {
      const p = points[i];
      positions.push(-halfW, p.y, p.x);
      positions.push(halfW, p.y, p.x);

      if (i < points.length - 1) {
        const base = i * 2;
        indices.push(base, base + 1, base + 2);
        indices.push(base + 1, base + 3, base + 2);
      }
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(positions, 3),
    );
    geom.setIndex(indices);
    geom.computeVertexNormals();
    return geom;
  }, []);

  useEffect(() => {
    return () => {
      coveGeometry.dispose();
    };
  }, [coveGeometry]);

  const emissiveIntensity = calculateBackdropEmissiveIntensity(
    backdrop.brightness,
  );
  const isBrightSweep = backdrop.brightness >= 1.1;

  return (
    <group>
      <mesh geometry={coveGeometry} receiveShadow>
        <meshStandardMaterial
          color={backdrop.colorHex}
          emissive={backdrop.colorHex}
          emissiveIntensity={emissiveIntensity}
          roughness={0.94}
          metalness={0.01}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Subtle studio distance floor rings */}
      {[1, 2, 3].map((radius) => (
        <mesh
          key={radius}
          position={[0, 0.004, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <ringGeometry args={[radius - 0.008, radius + 0.008, 64]} />
          <meshBasicMaterial
            color={isBrightSweep ? '#0F172A' : '#FFFFFF'}
            transparent
            opacity={isBrightSweep ? 0.1 : 0.08}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
}

interface StudioSpotRigProps {
  light: StudioLight;
  isSelected: boolean;
  target: THREE.Object3D;
}

function StudioSpotRig({ light, isSelected, target }: StudioSpotRigProps) {
  const spotRef = useRef<THREE.SpotLight | null>(null);
  const fixtureRef = useRef<THREE.Group | null>(null);

  const position = calculateLightPosition3D(
    light.angleDeg,
    light.elevationDeg,
    light.distanceM,
  );
  const intensity = light.enabled
    ? calculateLightIntensity(light.powerStops, light.distanceM)
    : 0;
  const beam = calculateSpotBeamParams(light.softness);
  const colorHex = calculateLightColorHex(light.kelvin, light.gelColorHex);

  useEffect(() => {
    if (spotRef.current) {
      spotRef.current.target = target;
      spotRef.current.target.updateMatrixWorld();
    }
    if (fixtureRef.current) {
      fixtureRef.current.lookAt(0, STUDIO_SUBJECT_EYE_HEIGHT_M, 0);
    }
  }, [position, target]);

  return (
    <group>
      <spotLight
        ref={spotRef}
        position={position}
        color={colorHex}
        intensity={intensity}
        distance={14}
        decay={1.8}
        angle={beam.angleRad}
        penumbra={beam.penumbra}
        castShadow={light.enabled && light.role !== 'fill'}
        shadow-mapSize-width={512}
        shadow-mapSize-height={512}
        shadow-bias={-0.0006}
      />

      {/* Minimal physical softbox fixture housing aimed at the subject */}
      <group ref={fixtureRef} position={position}>
        <mesh scale={[beam.softboxScale, beam.softboxScale * 0.78, 1]}>
          <boxGeometry args={[0.26, 0.26, 0.06]} />
          <meshStandardMaterial
            color={isSelected ? '#2563EB' : '#16191D'}
            roughness={0.6}
            metalness={0.2}
          />
        </mesh>
        <mesh
          position={[0, 0, 0.034]}
          scale={[beam.softboxScale, beam.softboxScale * 0.78, 1]}
        >
          <planeGeometry args={[0.22, 0.22]} />
          <meshBasicMaterial
            color={light.enabled ? colorHex : '#334155'}
            transparent
            opacity={light.enabled ? 0.95 : 0.45}
          />
        </mesh>
      </group>
    </group>
  );
}

function ActiveStudioSubject({ subjectId }: { subjectId: StudioSubjectId }) {
  switch (subjectId) {
    case 'product':
      return <ProductBottleSubject />;
    case 'reflective':
      return <ReflectiveSculptureSubject />;
    case 'bust':
      return <PortraitBustSubject />;
  }
}

function StudioStageContent({ resetCounter }: { resetCounter: number }) {
  const lights = useLightingStore((state) => state.lights);
  const selectedLightId = useLightingStore((state) => state.selectedLightId);
  const subjectId = useLightingStore((state) => state.subjectId);
  const backdrop = useLightingStore((state) => state.backdrop);
  const invalidate = useThree((state) => state.invalidate);

  const controlsRef = useRef<React.ComponentRef<typeof OrbitControls> | null>(
    null,
  );
  const backdropSpotRef = useRef<THREE.SpotLight | null>(null);

  useEffect(() => {
    invalidate();
  }, [lights, selectedLightId, subjectId, backdrop, invalidate]);

  const faceTarget = useMemo(() => {
    const obj = new THREE.Object3D();
    obj.position.set(0, STUDIO_SUBJECT_EYE_HEIGHT_M, 0);
    return obj;
  }, []);

  const backdropTarget = useMemo(() => {
    const obj = new THREE.Object3D();
    obj.position.set(0, 1.55, -2.8);
    return obj;
  }, []);

  useEffect(() => {
    if (backdropSpotRef.current) {
      backdropSpotRef.current.target = backdropTarget;
      backdropSpotRef.current.target.updateMatrixWorld();
    }
  }, [backdropTarget]);

  useEffect(() => {
    if (resetCounter === 0 || !controlsRef.current) {
      return;
    }
    const ctrl = controlsRef.current;
    ctrl.object.position.set(0, 1.54, 3.15);
    ctrl.target.set(0, 1.4, 0);
    ctrl.update();
    invalidate();
  }, [resetCounter, invalidate]);

  const isSilhouette = isHighKeySilhouetteSetup(lights, backdrop);
  const sceneBgHex = calculateBackdropSceneHex(
    backdrop.colorHex,
    backdrop.brightness,
  );
  const backdropWashIntensity = calculateBackdropLightIntensity(
    backdrop.brightness,
  );

  return (
    <>
      <color attach="background" args={[sceneBgHex]} />
      <fog attach="fog" args={[sceneBgHex, 6.8, 13.5]} />

      {/* Dynamic procedural IBL cubemap: 128px studio softbox map re-bakes 4x faster on slider drags */}
      <Environment resolution={128} frames={1}>
        {lights.map((light) => {
          if (!light.enabled) {
            return null;
          }
          const pos = calculateLightPosition3D(
            light.angleDeg,
            light.elevationDeg,
            light.distanceM * 1.45,
          );
          const beam = calculateSpotBeamParams(light.softness);
          const colorHex = calculateLightColorHex(
            light.kelvin,
            light.gelColorHex,
          );
          const envIntensity = clamp(
            Math.pow(2, light.powerStops) * 2.5,
            0.35,
            10,
          );

          return (
            <Lightformer
              key={light.id}
              form="rect"
              position={pos}
              target={[0, STUDIO_SUBJECT_EYE_HEIGHT_M, 0]}
              scale={[beam.softboxScale * 1.5, beam.softboxScale * 1.1, 1]}
              color={colorHex}
              intensity={envIntensity}
            />
          );
        })}

        {/* Rear backdrop Lightformer reflects bright/colored sweeps onto Chrome & Glass subjects */}
        {backdrop.brightness > 0.05 ? (
          <Lightformer
            form="rect"
            position={[0, 1.8, -5.2]}
            target={[0, STUDIO_SUBJECT_EYE_HEIGHT_M, 0]}
            scale={[11, 6.5, 1]}
            color={backdrop.colorHex}
            intensity={backdrop.brightness * 1.55}
          />
        ) : null}

        {/* Minimal neutral studio ceiling bounce disabled during Silhouette mode */}
        {!isSilhouette ? (
          <Lightformer
            form="ring"
            position={[0, 6, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={6}
            color="#E2E8F0"
            intensity={0.14}
          />
        ) : null}
      </Environment>

      {/* Drop ambient fill near zero in Silhouette mode so front faces stay crisp dark */}
      <ambientLight intensity={isSilhouette ? 0.008 : 0.06} color="#E2E8F0" />
      <hemisphereLight
        args={[
          '#CBD5E1',
          '#181A1C',
          isSilhouette ? 0.01 : 0.08,
        ]}
      />

      <primitive object={faceTarget} />
      <primitive object={backdropTarget} />

      {/* Dedicated studio backdrop wash light aimed strictly behind subject at the cyclorama */}
      <spotLight
        ref={backdropSpotRef}
        position={[0, 2.9, -1.05]}
        color={backdrop.colorHex}
        intensity={backdropWashIntensity}
        distance={9}
        decay={1.4}
        angle={1.18}
        penumbra={0.92}
      />

      <CycloramaBackdrop backdrop={backdrop} />
      <ActiveStudioSubject subjectId={subjectId} />

      {lights.map((light) => (
        <StudioSpotRig
          key={light.id}
          light={light}
          isSelected={light.id === selectedLightId}
          target={faceTarget}
        />
      ))}

      <OrbitControls
        ref={controlsRef}
        target={[0, 1.4, 0]}
        enablePan={false}
        enableDamping
        dampingFactor={0.07}
        minDistance={1.9}
        maxDistance={5.2}
        minPolarAngle={0.35}
        maxPolarAngle={Math.PI / 2 - 0.05}
      />
    </>
  );
}

interface StudioScene3DProps {
  resetCounter: number;
  onResetCamera: () => void;
  patternName: string;
}

export function StudioScene3D({
  resetCounter,
  onResetCamera,
  patternName,
}: StudioScene3DProps) {
  const subjectId = useLightingStore((state) => state.subjectId);
  const subjectHudName =
    subjectId === 'product'
      ? 'Product Bottle'
      : subjectId === 'reflective'
        ? 'Chrome & Glass'
        : 'Portrait Bust';

  return (
    <div className="overflow-hidden rounded-[2rem] bg-darkroom text-slate-100 ring-1 ring-white/12 shadow-xl">
      <div className="relative aspect-[3/2] max-h-[42dvh] w-full bg-darkroom-elevated lg:max-h-none">
        <WebGLErrorBoundary>
          <Canvas
            frameloop="demand"
            shadows
            dpr={[1, 1.5]}
            camera={{ position: [0, 1.54, 3.15], fov: 36, near: 0.1, far: 30 }}
            gl={{
              antialias: true,
              powerPreference: 'high-performance',
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.05,
            }}
          >
            <StudioStageContent resetCounter={resetCounter} />
          </Canvas>
        </WebGLErrorBoundary>

        {/* Top studio HUD chips (opaque darkroom tint avoids expensive WebGL backdrop readback) */}
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3 sm:p-4">
          <span className="rounded-full bg-darkroom/92 px-3 py-1 font-mono text-[11px] font-semibold text-sky-300 ring-1 ring-white/15">
            Pattern: {patternName}
          </span>

          <button
            type="button"
            onClick={onResetCamera}
            className="pointer-events-auto inline-flex min-h-9 items-center gap-1.5 rounded-full bg-darkroom/92 px-3 py-1.5 font-mono text-[11px] font-medium text-slate-200 ring-1 ring-white/15 transition-colors hover:bg-darkroom"
          >
            <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
            <span>Reset Camera</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-darkroom px-5 py-3 font-mono text-xs text-slate-300">
        <span>Drag 3D viewport to orbit · Scroll to zoom</span>
        <span>{subjectHudName} · 3-Light + Cyclorama</span>
      </div>
    </div>
  );
}
