'use client';
import { RoundedBox } from '@react-three/drei';

/** Placeholder keepsake: a rounded plaque (80 × 100 × 8 mm) on a small stand. The front face is at z = 4,
    which is where the seeded product's qr_area / text_area sit.
    // TODO: replace with real model — upload a .glb or .fbx in /admin/keepsakes (or put it in /public/models/keepsake/)
    // and set model_url; this component is then only used if the model fails to load. */
export function Placeholder({ color }: { color: string }) {
  return (
    <group>
      {/* plaque */}
      <RoundedBox args={[80, 100, 8]} radius={4} smoothness={4} position={[0, 0, 0]}>
        <meshStandardMaterial color={color} roughness={0.55} />
      </RoundedBox>
      {/* stand: a base and a back support */}
      <RoundedBox args={[92, 6, 42]} radius={2.5} smoothness={3} position={[0, -53, -6]}>
        <meshStandardMaterial color={color} roughness={0.6} />
      </RoundedBox>
      <mesh position={[0, -34, -14]} rotation={[0.35, 0, 0]}>
        <boxGeometry args={[30, 40, 4]} />
        <meshStandardMaterial color={color} roughness={0.6} />
      </mesh>
    </group>
  );
}
