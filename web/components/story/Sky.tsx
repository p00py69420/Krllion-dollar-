'use client';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { stage } from './stage';

/**
 * The living sky behind every story, drawn on the GPU: the theme's colour stops (blended by scroll),
 * drifting clouds, a sun/moon glow that sets as you read, stars that come out when the sky gets dark,
 * the odd shooting star, and dithering so the gradient never bands.
 */
const vert = /* glsl */`
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.9999, 1.0); }`;

const frag = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform vec3 uTop, uBottom, uGlow;
uniform float uTime, uAspect, uProgress, uClouds;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y); }
float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; } return v; }
vec3 toLinear(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }

void main() {
  vec2 uv = vUv;
  vec2 p = vec2(uv.x * uAspect, uv.y);
  float lum = dot(uTop, vec3(0.299, 0.587, 0.114));
  float night = 1.0 - smoothstep(0.1, 0.34, lum);

  // base gradient, slightly curved like a real horizon
  float g = clamp(1.0 - uv.y + (uv.x - 0.5) * (uv.x - 0.5) * 0.18, 0.0, 1.0);
  vec3 col = mix(uTop, uBottom, smoothstep(0.0, 1.0, g));

  // sun / moon: sinks from high to the horizon over the whole story
  vec2 sun = vec2(0.72 * uAspect, mix(0.86, 0.12, uProgress));
  float d = length(p - sun);
  vec3 glowCol = mix(uGlow, vec3(0.92, 0.94, 1.0), night * 0.6);
  col += glowCol * (exp(-d * 3.2) * 0.24 + exp(-d * 16.0) * 0.26) * mix(1.0 - lum * 0.35, 0.45, night);

  // drifting cloud wisps, lit from the sun side
  vec2 cp = vec2(p.x * 1.4 + uTime * 0.012, p.y * 3.2 - uTime * 0.004);
  float c = fbm(cp * 1.6) * 0.65 + fbm(cp * 3.7 + 4.0) * 0.35;
  c = smoothstep(0.52, 0.86, c) * smoothstep(0.02, 0.35, uv.y) * smoothstep(1.0, 0.55, uv.y) * uClouds;
  vec3 cloudCol = mix(mix(vec3(1.0), uTop, 0.25) + glowCol * 0.15, mix(uBottom, vec3(0.6, 0.65, 0.9), 0.3) * 0.7, night);
  col = mix(col, cloudCol, c * mix(0.32, 0.16, night));

  // stars, only when it is dark
  if (night > 0.01) {
    vec2 sp = p * 140.0; vec2 cell = floor(sp); float h = hash(cell);
    if (h > 0.972) {
      vec2 o = vec2(hash(cell + 3.1), hash(cell + 7.7));
      float sd = length(fract(sp) - o);
      float tw = 0.55 + 0.45 * sin(uTime * (1.5 + h * 4.0) + h * 60.0);
      col += vec3(1.0, 0.97, 0.92) * smoothstep(0.09, 0.0, sd) * tw * night * (0.5 + (h - 0.972) * 18.0) * smoothstep(0.0, 0.45, uv.y);
    }
    vec2 bp = p * 26.0; vec2 bc = floor(bp); float bh = hash(bc + 11.0);
    if (bh > 0.985) { float bd = length(fract(bp) - 0.5); col += glowCol * smoothstep(0.22, 0.0, bd) * 0.5 * night * (0.6 + 0.4 * sin(uTime * 2.0 + bh * 40.0)); }
    // a shooting star every ~11 s
    float t = mod(uTime, 11.0);
    if (t < 0.9) {
      float k = t / 0.9; float seed = floor(uTime / 11.0);
      vec2 a = vec2((0.2 + hash(vec2(seed, 1.0)) * 0.6) * uAspect, 0.92 - hash(vec2(seed, 2.0)) * 0.2);
      vec2 dir = normalize(vec2(-0.8, -0.45)); vec2 head = a + dir * k * 0.5;
      vec2 rel = p - head; float along = dot(rel, -dir); float across = abs(dot(rel, vec2(-dir.y, dir.x)));
      float trail = smoothstep(0.0025, 0.0, across) * smoothstep(0.22, 0.0, along) * step(0.0, along);
      col += vec3(1.0) * trail * night * sin(k * 3.1416) * 1.4;
    }
  }

  col += (hash(gl_FragCoord.xy + fract(uTime)) - 0.5) / 255.0; // dither
  gl_FragColor = vec4(toLinear(clamp(col, 0.0, 1.0)), 1.0);
}`;

export function SkyDome({ glow, clouds = 1 }: { glow: string; clouds?: number }) {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: vert, fragmentShader: frag, depthWrite: false, depthTest: false, toneMapped: false,
    uniforms: {
      uTop: { value: new THREE.Vector3() }, uBottom: { value: new THREE.Vector3() }, uGlow: { value: new THREE.Vector3(...new THREE.Color(glow).convertLinearToSRGB().toArray()) },
      uTime: { value: 0 }, uAspect: { value: 1 }, uProgress: { value: 0 }, uClouds: { value: clouds }
    }
  }), [glow, clouds]);
  const mesh = useRef<THREE.Mesh>(null);
  useEffect(() => () => mat.dispose(), [mat]);
  useFrame(({ clock, size }) => {
    const m = mesh.current?.material;
    if (!(m instanceof THREE.ShaderMaterial)) return;
    const u = m.uniforms;
    u.uTime.value = stage.reduced ? 0 : clock.elapsedTime;
    u.uAspect.value = size.width / size.height;
    u.uProgress.value = stage.progress;
    (u.uTop.value as THREE.Vector3).set(...stage.skyTop);
    (u.uBottom.value as THREE.Vector3).set(...stage.skyBottom);
  });
  return (
    <mesh ref={mesh} frustumCulled={false} renderOrder={-1000} material={mat}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  );
}
