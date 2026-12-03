'use client';
import * as THREE from 'three';
import { STLExporter } from 'three/examples/jsm/exporters/STLExporter.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { FontLoader } from 'three/examples/jsm/loaders/FontLoader.js';
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js';
import QRCode from 'qrcode';

/* Print files for one keepsake. Units are millimetres.
   MERGE POINT: these are separate parts for now (QR plate + names text). When the real keepsake model exists,
   they get placed onto it at the product's qr_area / text_area — either here (load the model, position these
   geometries, merge, export one STL) or in the slicer. */

export const PLATE = { width: 46, base: 1.2, raise: 0.6 } as const;

/** QR as SVG (error correction H, 4-module quiet zone). */
export function qrSvg(url: string) {
  return QRCode.toString(url, { type: 'svg', errorCorrectionLevel: 'H', margin: 4, color: { dark: '#000000', light: '#FFFFFF' } });
}

/** Printable QR plate: a thin base with each dark module raised 0.6 mm. Adjacent modules in a row are merged into one bar. */
export function qrPlateGeometry(url: string, width: number = PLATE.width) {
  const qr = QRCode.create(url, { errorCorrectionLevel: 'H' });
  const n = qr.modules.size, quiet = 4, total = n + quiet * 2, m = width / total;
  const parts: THREE.BufferGeometry[] = [];
  const base = new THREE.BoxGeometry(width, width, PLATE.base);
  base.translate(0, 0, PLATE.base / 2);
  parts.push(base);
  for (let r = 0; r < n; r++) {
    let c = 0;
    while (c < n) {
      if (!qr.modules.get(r, c)) { c++; continue; }
      let e = c;
      while (e + 1 < n && qr.modules.get(r, e + 1)) e++;
      const len = e - c + 1;
      const g = new THREE.BoxGeometry(len * m, m, PLATE.raise);
      // x grows to the right, rows go down from the top edge
      g.translate(-width / 2 + (quiet + c + len / 2) * m, width / 2 - (quiet + r + 0.5) * m, PLATE.base + PLATE.raise / 2);
      parts.push(g);
      c = e + 1;
    }
  }
  const merged = mergeGeometries(parts.map(p => p.toNonIndexed()), false)!;
  parts.forEach(p => p.dispose());
  return { geometry: merged, modules: n, moduleMm: m };
}

/** Names as solid text (DejaVu Sans Bold, includes Mongolian Cyrillic Ө Ү and ♥). */
/** Scaled down (never up) so it fits the names area width, 66 mm on the placeholder plaque. */
export async function namesGeometry(text: string, { height = 7, depth = 1.6, maxWidth = 66 } = {}) {
  const json = await fetch('/fonts/keepsake-names.typeface.json').then(r => r.json());
  const font = new FontLoader().parse(json);
  // `depth` is the extrusion in current three.js; older versions called it `height`.
  const g = new TextGeometry(text, { font, size: height, depth, height: depth, curveSegments: 8, bevelEnabled: false } as unknown as ConstructorParameters<typeof TextGeometry>[1]);
  g.computeBoundingBox();
  const b = g.boundingBox!;
  g.translate(-(b.max.x + b.min.x) / 2, -(b.max.y + b.min.y) / 2, 0);
  const w = b.max.x - b.min.x;
  if (w > maxWidth) g.scale(maxWidth / w, maxWidth / w, 1); // keep the full raised depth
  return g;
}

export function toStl(geometry: THREE.BufferGeometry) {
  const mesh = new THREE.Mesh(geometry);
  return new STLExporter().parse(mesh, { binary: true }) as DataView;
}

export function save(name: string, data: BlobPart, type: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([data], { type }));
  a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
