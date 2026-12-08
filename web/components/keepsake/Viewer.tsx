'use client';
import { Component, Suspense, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Canvas, useLoader } from '@react-three/fiber';
import { Bounds, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import QRCode from 'qrcode';
import { modelKind, type QrArea, type TextArea } from '@/lib/keepsake-shared';
import { Placeholder } from './Placeholder';

type Props = { modelUrl: string | null; colorHex: string; names: string; qrUrl: string; qrArea: QrArea; textArea: TextArea; height?: number; label?: string };

/** Live 3D preview of the keepsake: the customer's real QR and names on the model. Drag to rotate. */
export default function KeepsakeViewer({ modelUrl, colorHex, names, qrUrl, qrArea, textArea, height = 340, label }: Props) {
  const kind = modelKind(modelUrl);
  return (
    <div style={{ height }} className="relative w-full overflow-hidden rounded-card bg-[radial-gradient(circle_at_50%_35%,#3a2f3c,#16121c)] touch-none" role="img" aria-label={label}>
      <Canvas dpr={[1, 2]} camera={{ position: [0, 10, 220], fov: 35, near: 0.1, far: 10000 }} gl={{ preserveDrawingBuffer: true }}>
        <ambientLight intensity={0.7} />
        <directionalLight position={[60, 120, 160]} intensity={1.6} />
        <directionalLight position={[-120, 40, -60]} intensity={0.5} />
        <Bounds fit clip observe margin={1.25}>
          <ModelBoundary key={modelUrl ?? 'placeholder'} fallback={<Placeholder color={colorHex} />}>
            <Suspense fallback={null}>
              {kind === 'glb' ? <Glb url={modelUrl!} color={colorHex} /> : kind === 'fbx' ? <Fbx url={modelUrl!} color={colorHex} /> : <Placeholder color={colorHex} />}
            </Suspense>
          </ModelBoundary>
          <QrDecal url={qrUrl} area={qrArea} />
          <NamesDecal text={names} area={textArea} bodyHex={colorHex} />
        </Bounds>
        <OrbitControls makeDefault enablePan={false} minPolarAngle={Math.PI * 0.2} maxPolarAngle={Math.PI * 0.7} />
      </Canvas>
    </div>
  );
}

/** One colour for the whole print (single-material FDM/resin print). */
function tint(root: THREE.Object3D, hex: string) {
  root.traverse(o => {
    const m = o as THREE.Mesh;
    if (m.isMesh) { m.material = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.55, metalness: 0.02 }); m.castShadow = m.receiveShadow = true; }
  });
  return root;
}
function Glb({ url, color }: { url: string; color: string }) {
  const gltf = useLoader(GLTFLoader, url);
  const scene = useMemo(() => gltf.scene.clone(true), [gltf]);
  useEffect(() => { tint(scene, color); }, [scene, color]);
  return <primitive object={scene} />;
}
function Fbx({ url, color }: { url: string; color: string }) {
  const fbx = useLoader(FBXLoader, url);
  const obj = useMemo(() => fbx.clone(true), [fbx]);
  useEffect(() => { tint(obj, color); }, [obj, color]);
  return <primitive object={obj} />;
}

class ModelBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(e: unknown) { console.error('[keepsake model]', e); }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

/** QR as a crisp texture (error correction H, 4-module quiet zone), placed on the model's QR area. */
function QrDecal({ url, area }: { url: string; area: QrArea }) {
  const [tex, setTex] = useState<THREE.CanvasTexture | null>(null);
  useEffect(() => {
    let live = true;
    const c = document.createElement('canvas');
    QRCode.toCanvas(c, url || ' ', { errorCorrectionLevel: 'H', margin: 4, width: 512, color: { dark: '#1E1A17', light: '#FFFFFF' } }).then(() => {
      if (!live) return;
      const t = new THREE.CanvasTexture(c);
      t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.colorSpace = THREE.SRGBColorSpace;
      setTex(t);
    }).catch(() => {});
    return () => { live = false; };
  }, [url]);
  if (!tex) return null;
  return (
    <mesh position={[area.x, area.y, area.z]}>
      <planeGeometry args={[area.size, area.size]} />
      <meshStandardMaterial map={tex} roughness={0.7} polygonOffset polygonOffsetFactor={-2} />
    </mesh>
  );
}

const luminance = (hex: string) => { const n = parseInt(hex.replace('#', ''), 16); const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255; return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };

/** The names line, drawn with the site's Inter (has Ө Ү ♥) onto a transparent texture. */
function NamesDecal({ text, area, bodyHex }: { text: string; area: TextArea; bodyHex: string }) {
  const [tex, setTex] = useState<THREE.CanvasTexture | null>(null);
  useEffect(() => {
    let live = true;
    (async () => {
      const W = 1024, H = Math.max(64, Math.round((W * area.height) / area.width));
      const family = getComputedStyle(document.documentElement).getPropertyValue('--font-manrope').trim() || 'sans-serif';
      try { await document.fonts.load(`700 64px ${family}`, text || 'Ө'); } catch { /* use what's loaded */ }
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const g = c.getContext('2d')!;
      let size = H * 0.78;
      g.font = `700 ${size}px ${family}, sans-serif`;
      const w = g.measureText(text).width;
      if (w > W * 0.94) { size *= (W * 0.94) / w; g.font = `700 ${size}px ${family}, sans-serif`; }
      g.fillStyle = luminance(bodyHex) > 0.45 ? '#2B2420' : '#F6F1E7';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(text, W / 2, H / 2 + size * 0.04);
      if (!live) return;
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
      setTex(t);
    })();
    return () => { live = false; };
  }, [text, area.width, area.height, bodyHex]);
  if (!tex || !text) return null;
  return (
    <mesh position={[area.x, area.y, area.z]}>
      <planeGeometry args={[area.width, area.height]} />
      <meshStandardMaterial map={tex} transparent roughness={0.7} polygonOffset polygonOffsetFactor={-2} />
    </mesh>
  );
}
