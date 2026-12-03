'use client';

/** Resize a photo in the browser: longest side 1600px, JPEG ~80%. Strips EXIF (and with it, GPS). */
export async function resizePhoto(file: File, max = 1600, quality = 0.8): Promise<Blob> {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' } as ImageBitmapOptions).catch(() => null);
  const src: CanvasImageSource & { width: number; height: number } = bmp ?? (await loadImg(file));
  const k = Math.min(1, max / Math.max(src.width, src.height));
  const w = Math.round(src.width * k), h = Math.round(src.height * k);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  c.getContext('2d')!.drawImage(src, 0, 0, w, h);
  bmp?.close();
  return new Promise((res, rej) => c.toBlob(b => (b ? res(b) : rej(new Error('encode failed'))), 'image/jpeg', quality));
}

function loadImg(file: File): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = rej;
    i.src = URL.createObjectURL(file);
  });
}

export function audioDuration(file: File): Promise<number> {
  return new Promise(res => {
    const a = document.createElement('audio');
    a.preload = 'metadata';
    a.onloadedmetadata = () => res(a.duration);
    a.onerror = () => res(NaN);
    a.src = URL.createObjectURL(file);
  });
}
