'use client';
import { useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import type { Artifact } from '@/stories/types';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import { stage } from './stage';
import { SkyDome } from './Sky';

/** The fixed WebGL layer behind the story: the living sky, one hand-built artifact that follows the reader, and real bloom. */
export default function Scene({ artifact, glow, clouds }: { artifact: Artifact; glow: string; clouds?: number }) {
  const has = artifact.kind !== 'none';
  return (
    <Canvas className="st-canvas" flat dpr={[1, 1.5]} gl={{ antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false }}
      camera={{ position: [0, 0, 6], fov: 35 }} aria-hidden="true" onCreated={() => document.documentElement.classList.add('st-webgl')}>
      <SkyDome glow={glow} clouds={clouds} />
      {has && (<>
        <ambientLight intensity={0.25} />
        <directionalLight position={[3, 4, 5]} intensity={1.1} />
        <pointLight position={[-3, -1, 3]} intensity={5} color={glow} distance={12} />
        <Environment resolution={256} frames={1}>
          <Lightformer form="rect" intensity={2.4} color="#ffffff" position={[0, 3, 5]} scale={[10, 2, 1]} />
          <Lightformer form="ring" intensity={2} color={glow} position={[-4, 1, 3]} scale={3} />
          <Lightformer form="rect" intensity={1.3} color={glow} position={[5, -1, 1]} rotation-y={-Math.PI / 2} scale={[6, 3, 1]} />
          <Lightformer form="circle" intensity={1.6} color="#ffffff" position={[0, 0, -6]} scale={5} />
          <Lightformer form="rect" intensity={0.8} color="#ffffff" position={[0, -4, 2]} rotation-x={Math.PI / 2} scale={[8, 8, 1]} />
        </Environment>
        <Rig swing={artifact.kind !== 'rose'}>
          <Halo color={glow} />
          {artifact.kind === 'ring' && <Ring metal={artifact.metal ?? '#E9C27B'} gem={artifact.gem ?? '#ffffff'} />}
          {artifact.kind === 'heart' && <Heart color={artifact.color ?? '#FF9EC4'} glow={glow} />}
          {artifact.kind === 'rose' && <Rose color={artifact.color ?? '#B3193A'} />}
          <Sparkles count={40} scale={[3.2, 3.2, 2]} size={2.4} speed={0.25} opacity={0.8} color={glow} />
        </Rig>
      </>)}
      <EffectComposer multisampling={4} enableNormalPass={false}>
        <Bloom mipmapBlur intensity={0.85} luminanceThreshold={0.93} luminanceSmoothing={0.12} radius={0.75} />
      </EffectComposer>
    </Canvas>
  );
}

/** Moves the artifact to the pose of the section on screen, with a little pointer parallax and scroll spin. */
function Rig({ children, swing }: { children: React.ReactNode; swing: boolean }) {
  const g = useRef<THREE.Group>(null);
  const spin = useRef(0);
  const { viewport, pointer } = useThree();
  const target = useMemo(() => ({ p: new THREE.Vector3(), s: 1 }), []);
  useFrame((_, dt) => {
    const o = g.current; if (!o) return;
    const w = viewport.width, h = viewport.height, portrait = w < h * 0.85;
    switch (stage.pose) {
      case 'hero': target.p.set(0, portrait ? h * 0.02 : -h * 0.03, 0); target.s = portrait ? 0.5 : 0.56; break;
      case 'center': target.p.set(0, portrait ? h * 0.25 : h * 0.29, 0); target.s = portrait ? 0.46 : 0.5; break;
      case 'left': target.p.set(portrait ? -w * 0.32 : -w * 0.4, h * 0.3, -0.5); target.s = portrait ? 0.3 : 0.4; break;
      case 'right': target.p.set(portrait ? w * 0.32 : w * 0.4, h * 0.3, -0.5); target.s = portrait ? 0.3 : 0.4; break;
      case 'small': target.p.set(portrait ? w * 0.34 : w * 0.41, h * 0.33, -0.5); target.s = portrait ? 0.25 : 0.3; break;
      default: target.p.set(0, -h * 0.75, -1); target.s = 0.001;
    }
    if (!stage.opened) target.s = 0.001;
    const k = 1 - Math.pow(0.0025, dt);
    o.position.lerp(target.p, k);
    const s = THREE.MathUtils.lerp(o.scale.x, target.s, k);
    o.scale.setScalar(Math.max(s, 0.0001));
    o.visible = s > 0.01;
    spin.current += dt * (stage.reduced ? 0.12 : 0.35) + Math.min(Math.abs(stage.velocity) * 0.0006, 0.08);
    o.rotation.y = (swing ? Math.sin(spin.current * 0.55) * 0.95 : spin.current) + pointer.x * 0.35;
    o.rotation.x = -pointer.y * 0.18 + Math.sin(spin.current * 0.5) * 0.06;
  });
  return <group ref={g} scale={0.001}>{children}</group>;
}

/** Soft additive glow behind the artifact (cheaper and steadier than a bloom pass on a transparent canvas). */
function Halo({ color }: { color: string }) {
  const tex = useMemo(() => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d')!;
    const gr = x.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }, []);
  const m = useRef<THREE.Sprite>(null);
  useFrame(({ clock }) => { if (m.current) m.current.material.opacity = 0.32 + Math.sin(clock.elapsedTime * 1.3) * 0.06; });
  return (
    <sprite ref={m} scale={4.2} position={[0, 0, -1.2]}>
      <spriteMaterial map={tex} color={color} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </sprite>
  );
}

/* ───────── Ring: gold band, four prongs, a brilliant-cut stone ───────── */
function Ring({ metal, gem }: { metal: string; gem: string }) {
  const stone = useMemo(() => {
    const pts = [[0, -0.26], [0.2, -0.04], [0.27, 0.02], [0.27, 0.05], [0.17, 0.13], [0, 0.13]].map(([x, y]) => new THREE.Vector2(x, y));
    const geo = new THREE.LatheGeometry(pts, 16); geo.computeVertexNormals(); return geo;
  }, []);
  const gemRef = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => { if (gemRef.current) gemRef.current.rotation.y += dt * 0.6; });
  const gold = <meshPhysicalMaterial color={metal} metalness={1} roughness={0.16} clearcoat={0.6} clearcoatRoughness={0.1} envMapIntensity={1.6} />;
  return (
    <group position={[0, -0.25, 0]}>
      <mesh><torusGeometry args={[0.74, 0.075, 64, 220]} />{gold}</mesh>
      <mesh position={[0, 0.8, 0]}><cylinderGeometry args={[0.1, 0.07, 0.14, 24]} />{gold}</mesh>
      {[0, 1, 2, 3].map(i => {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        return <mesh key={i} position={[Math.cos(a) * 0.16, 0.95, Math.sin(a) * 0.16]} rotation={[Math.sin(a) * -0.35, 0, Math.cos(a) * 0.35]}><cylinderGeometry args={[0.018, 0.022, 0.26, 8]} />{gold}</mesh>;
      })}
      <mesh ref={gemRef} geometry={stone} position={[0, 1.07, 0]}>
        <meshPhysicalMaterial color={gem} metalness={0} roughness={0} transmission={0} transparent opacity={0.92} iridescence={1} iridescenceIOR={1.8} clearcoat={1} envMapIntensity={4} flatShading specularIntensity={1} />
      </mesh>
      <Sparkles count={14} scale={[0.6, 0.5, 0.6]} position={[0, 1.07, 0]} size={4} speed={0.6} color="#ffffff" />
    </group>
  );
}

/* ───────── Heart: glass shell with a beating light inside ───────── */
function heartShape() {
  const s = new THREE.Shape();
  s.moveTo(0, -1);
  s.bezierCurveTo(0.6, -0.45, 1.25, -0.05, 1.1, 0.45);
  s.bezierCurveTo(0.95, 0.95, 0.3, 1.0, 0, 0.55);
  s.bezierCurveTo(-0.3, 1.0, -0.95, 0.95, -1.1, 0.45);
  s.bezierCurveTo(-1.25, -0.05, -0.6, -0.45, 0, -1);
  return s;
}
function Heart({ color, glow }: { color: string; glow: string }) {
  const core = useMemo(() => '#' + new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.55).getHexString(), [color]);
  const geo = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(heartShape(), { depth: 0.34, bevelEnabled: true, bevelThickness: 0.2, bevelSize: 0.12, bevelSegments: 16, curveSegments: 72 });
    g.center(); g.computeVertexNormals(); return g;
  }, []);
  const outer = useRef<THREE.Group>(null);
  const coreRef = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime % 1.2;
    const beat = Math.exp(-Math.pow((t - 0.1) * 14, 2)) * 0.06 + Math.exp(-Math.pow((t - 0.32) * 14, 2)) * 0.04;
    if (outer.current) outer.current.scale.setScalar(0.8 * (1 + beat));
    if (coreRef.current) (coreRef.current.material as THREE.MeshBasicMaterial).opacity = 0.75 + beat * 4;
  });
  return (
    <group ref={outer} scale={0.8}>
      <mesh geometry={geo}>
        <meshPhysicalMaterial color={color} roughness={0.03} metalness={0.1} transparent opacity={0.3} clearcoat={1} clearcoatRoughness={0.02}
          iridescence={1} iridescenceIOR={1.4} envMapIntensity={3.2} depthWrite={false} side={THREE.FrontSide} />
      </mesh>
      <mesh geometry={geo}>
        <meshPhysicalMaterial color={color} roughness={0.2} transparent opacity={0.18} depthWrite={false} side={THREE.BackSide} envMapIntensity={1.5} />
      </mesh>
      <mesh ref={coreRef} geometry={geo} scale={[0.46, 0.46, 0.3]}>
        <meshBasicMaterial color={core} transparent opacity={0.8} toneMapped={false} />
      </mesh>
      <pointLight color={glow} intensity={4} distance={4} />
      <Sparkles count={30} scale={[1.6, 1.4, 0.5]} size={3} speed={0.4} color="#ffffff" />
    </group>
  );
}

/* ───────── Rose under a glass dome ───────── */
function petalGeometry(w: number, h: number, cup: number, curl: number) {
  const g = new THREE.PlaneGeometry(w, h, 12, 14); g.translate(0, h / 2, 0);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i); const v = y / h; const u = x / (w / 2);
    const taper = 0.22 + 0.78 * Math.sqrt(Math.sin(Math.PI * Math.min(0.08 + v * 0.8, 1)));
    p.setX(i, x * taper);
    p.setZ(i, cup * u * u * (0.4 + v) - curl * Math.pow(Math.max(v - 0.55, 0), 2) * 3);
  }
  g.computeVertexNormals(); return g;
}
function Rose({ color }: { color: string }) {
  const petals = useMemo(() => {
    const N = 24; const out: { geo: THREE.BufferGeometry; ry: number; rx: number; r: number; y: number }[] = [];
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1);
      out.push({ geo: petalGeometry(0.34 + t * 0.4, 0.5 + t * 0.24, 0.28 - t * 0.12, t * 0.4), ry: i * 2.39996, rx: 0.04 + Math.pow(t, 1.5) * 0.9, r: 0.012 + t * 0.07, y: -t * 0.1 });
    }
    return out;
  }, []);
  const leaf = useMemo(() => petalGeometry(0.28, 0.55, 0.06, 0.1), []);
  const stem = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.04, -0.45, 0.03), new THREE.Vector3(-0.03, -0.9, 0), new THREE.Vector3(0, -1.22, 0)]), 40, 0.035, 10), []);
  const falling = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const f = falling.current; if (!f) return; const t = (clock.elapsedTime * 0.12) % 1;
    f.position.set(0.25 + Math.sin(t * 9) * 0.12, 0.15 - t * 1.25, 0.2 + Math.cos(t * 7) * 0.1);
    f.rotation.set(t * 8, t * 5, t * 3);
    (f.material as THREE.MeshPhysicalMaterial).opacity = t > 0.92 ? (1 - t) * 12 : 1;
  });
  const petalMat = <meshPhysicalMaterial color={color} roughness={0.5} sheen={0.6} sheenColor="#ff6f8f" sheenRoughness={0.35} clearcoat={0.15} side={THREE.DoubleSide} envMapIntensity={0.9} />;
  return (
    <group position={[0, 0.05, 0]} scale={0.9}>
      <group position={[0, 0.35, 0]}>
        {petals.map((p, i) => (
          <group key={i} rotation={[0, p.ry, 0]}>
            <mesh geometry={p.geo} position={[0, p.y, p.r]} rotation={[p.rx, 0, 0]}>{petalMat}</mesh>
          </group>
        ))}
      </group>
      <mesh geometry={stem} position={[0, 0.3, 0]}><meshStandardMaterial color="#2F5A2A" roughness={0.6} /></mesh>
      <mesh geometry={leaf} position={[0.03, -0.3, 0]} rotation={[0.2, 0.4, -1.1]}><meshStandardMaterial color="#3D6E35" roughness={0.55} side={THREE.DoubleSide} /></mesh>
      <mesh geometry={leaf} position={[-0.02, -0.55, 0]} rotation={[0.1, -2.6, 1.0]}><meshStandardMaterial color="#356330" roughness={0.55} side={THREE.DoubleSide} /></mesh>
      <mesh ref={falling} geometry={petals[18].geo} scale={0.6}>
        <meshPhysicalMaterial color={color} roughness={0.5} sheen={0.6} sheenColor="#ff6f8f" side={THREE.DoubleSide} transparent />
      </mesh>
      {/* glass dome */}
      <group position={[0, -0.12, 0]}>
        <mesh position={[0, -0.1, 0]}><cylinderGeometry args={[0.78, 0.78, 1.6, 64, 1, true]} /><Glass /></mesh>
        <mesh position={[0, 0.7, 0]}><sphereGeometry args={[0.78, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2]} /><Glass /></mesh>
      </group>
      <mesh position={[0, -1.06, 0]}><cylinderGeometry args={[0.92, 0.98, 0.2, 64]} /><meshPhysicalMaterial color="#3A2217" roughness={0.35} clearcoat={0.8} /></mesh>
      <mesh position={[0, -0.96, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.86, 0.02, 12, 96]} /><meshPhysicalMaterial color="#E2BE7A" metalness={1} roughness={0.2} /></mesh>
    </group>
  );
}
function Glass() {
  return <meshPhysicalMaterial color="#ffffff" roughness={0.02} metalness={0.05} transparent opacity={0.13} clearcoat={1} envMapIntensity={2.6} depthWrite={false} side={THREE.DoubleSide} />;
}
