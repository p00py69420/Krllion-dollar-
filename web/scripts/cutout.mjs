import sharp from 'sharp';

/** Paper → transparent: key out the plate's paper colour (sampled at the border), drop the caption band, trim. */
export async function cutout(buf) {
  const img = sharp(buf).rotate();
  const meta = await img.metadata();
  const top = Math.round(meta.height * 0.05), keep = Math.round(meta.height * 0.80); // plate number above, caption below
  const left = Math.round(meta.width * 0.04), w = meta.width - left * 2;
  const { data, info } = await img.extract({ left, top, width: w, height: keep }).resize({ height: 1100, withoutEnlargement: true }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info, px = width * height;
  // paper colour = median of a 3% border ring
  const ring = [], m = Math.max(4, Math.round(Math.min(width, height) * 0.03));
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (x < m || y < m || x >= width - m || y >= height - m) { const i = (y * width + x) * 3; ring.push([data[i], data[i + 1], data[i + 2]]); }
  const med = k => ring.map(c => c[k]).sort((a, b) => a - b)[ring.length >> 1];
  const bg = [med(0), med(1), med(2)];
  const out = Buffer.alloc(px * 4);
  let minX = width, minY = height, maxX = 0, maxY = 0;
  for (let p = 0; p < px; p++) {
    const r = data[p * 3], g = data[p * 3 + 1], b = data[p * 3 + 2];
    const d = Math.sqrt((r - bg[0]) ** 2 + (g - bg[1]) ** 2 + (b - bg[2]) ** 2);
    let a = Math.max(0, Math.min(1, (d - 22) / 46));
    a = a < 0.18 ? 0 : a;
    out[p * 4] = r; out[p * 4 + 1] = g; out[p * 4 + 2] = b; out[p * 4 + 3] = Math.round(a * 255);
    if (a > 0.5) { const x = p % width, y = (p / width) | 0; if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; }
  }
  if (maxX <= minX || maxY <= minY) throw new Error('nothing left after keying');
  const pad = 6;
  const ex = { left: Math.max(0, minX - pad), top: Math.max(0, minY - pad) };
  ex.width = Math.min(width - ex.left, maxX - minX + pad * 2); ex.height = Math.min(height - ex.top, maxY - minY + pad * 2);
  return sharp(out, { raw: { width, height, channels: 4 } }).extract(ex).resize({ height: 900, withoutEnlargement: true }).webp({ quality: 82, alphaQuality: 90 }).toBuffer();
}

