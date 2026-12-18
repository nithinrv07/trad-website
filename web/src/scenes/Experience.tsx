import { Suspense, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { PerformanceMonitor, Sky } from '@react-three/drei';
import { Bloom, EffectComposer, N8AO, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { Catalog } from '@shared/types';
import { KaraikudiStreet } from './KaraikudiStreet/KaraikudiStreet';
import { HouseEntrance } from './HouseEntrance/HouseEntrance';
import { ChettinadInterior } from './ChettinadInterior/ChettinadInterior';
import { PhotographyRooms } from './PhotographyRooms/PhotographyRooms';
import { DiningHall } from './DiningHall/DiningHall';
import { Townsfolk } from './People/Townsfolk';
import { loadPhotoTexture } from './PhotographyRooms/photoTextures';
import { PlayerController } from '../systems/PlayerMovement/PlayerController';
import { InteractionManager } from '../systems/InteractionManager/InteractionManager';
import type { Quality } from '../utils/webgl';

const SUN_DIR = new THREE.Vector3(-0.55, 0.72, 0.42).normalize();
const SUN_TARGET = new THREE.Vector3(14, 0, 0);

function Lights({ shadows }: { shadows: boolean }) {
  const sun = useRef<THREE.DirectionalLight>(null);
  const { scene, gl } = useThree();
  useEffect(() => {
    const l = sun.current;
    if (!l) return;
    l.target.position.copy(SUN_TARGET);
    scene.add(l.target);
    const cam = l.shadow.camera;
    cam.left = -62;
    cam.right = 62;
    cam.top = 62;
    cam.bottom = -62;
    cam.near = 1;
    cam.far = 220;
    cam.updateProjectionMatrix();
    gl.shadowMap.needsUpdate = true;
    return () => void scene.remove(l.target);
  }, [scene, gl, shadows]);

  // A soft studio environment for brass, glass and polished tiles (generated, no download).
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.32;
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  return (
    <>
      <hemisphereLight args={['#ffe9c8', '#6b4a2b', 0.75]} />
      <directionalLight
        ref={sun}
        position={SUN_TARGET.clone().addScaledVector(SUN_DIR, 110).toArray()}
        intensity={3.2}
        color="#ffe2b8"
        castShadow={shadows}
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.05}
        shadow-radius={3}
      />
    </>
  );
}

/** Tells the loader when textures are in and a few frames have rendered. */
function ReadyProbe({ catalog, onReady }: { catalog: Catalog; onReady: () => void }) {
  const [texturesReady, setTexturesReady] = useState(false);
  const frames = useRef(0);
  const done = useRef(false);
  const { gl } = useThree();
  useEffect(() => {
    Promise.allSettled(catalog.photos.map((p) => loadPhotoTexture(p.thumb_url))).then(() => setTexturesReady(true));
  }, [catalog]);
  useFrame(() => {
    if (!texturesReady || done.current) return;
    gl.shadowMap.needsUpdate = true;
    if (++frames.current > 3) {
      done.current = true;
      onReady();
    }
  });
  return null;
}

export interface ExperienceProps {
  catalog: Catalog;
  active: boolean;
  controlsEnabled: boolean;
  quality: Quality;
  onQualityDrop: () => void;
  onReady: () => void;
}

export default function Experience({ catalog, active, controlsEnabled, quality, onQualityDrop, onReady }: ExperienceProps) {
  const high = quality === 'high';
  const [dpr, setDpr] = useState(high ? 1.5 : 1);
  return (
    <Canvas
      className="!fixed inset-0"
      frameloop={active ? 'always' : 'never'}
      dpr={dpr}
      shadows={high ? { type: THREE.PCFShadowMap } : false}
      camera={{ fov: 66, near: 0.05, far: 420, position: [0, 1.62, 34] }}
      gl={{ antialias: !high, powerPreference: 'high-performance', stencil: false }}
      onCreated={({ gl }) => {
        gl.shadowMap.autoUpdate = false; // the architecture is static; refresh only when needed
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.0;
      }}
    >
      <PerformanceMonitor
        onDecline={() => {
          if (dpr > 1) setDpr(1);
          else onQualityDrop();
        }}
        flipflops={3}
      />
      <color attach="background" args={['#cfdbe6']} />
      <fog attach="fog" args={['#e8d9bf', 35, 190]} />
      <Sky sunPosition={SUN_DIR.toArray()} turbidity={7} rayleigh={1.6} mieCoefficient={0.006} mieDirectionalG={0.86} distance={400} />
      <Lights shadows={high} />
      <Suspense fallback={null}>
        <KaraikudiStreet shadows={high} />
        <HouseEntrance shadows={high} quality={quality} />
        <ChettinadInterior shadows={high} quality={quality} />
        <PhotographyRooms catalog={catalog} />
        <DiningHall shadows={high} />
        <Townsfolk quality={quality} />
      </Suspense>
      <PlayerController enabled={controlsEnabled} />
      <InteractionManager />
      <ReadyProbe catalog={catalog} onReady={onReady} />
      {high && (
        <EffectComposer multisampling={4}>
          <N8AO aoRadius={1.2} intensity={2.2} distanceFalloff={0.6} quality="performance" halfRes />
          <Bloom luminanceThreshold={0.92} luminanceSmoothing={0.15} intensity={0.55} mipmapBlur />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
          <Vignette offset={0.28} darkness={0.52} />
        </EffectComposer>
      )}
    </Canvas>
  );
}
