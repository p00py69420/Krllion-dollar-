'use client';

/** Draw the printable card (1200×1680, A6 portrait ratio) and download it as PNG. */
export async function drawCard({ qr, recipient, line, code }: { qr: string; recipient: string; line: string; code: string }) {
  await document.fonts?.ready;
  const W = 1200, H = 1680;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  g.fillStyle = '#FBF7EE'; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#B8913F'; g.lineWidth = 4; g.strokeRect(50, 50, W - 100, H - 100);
  g.lineWidth = 1.5; g.strokeRect(70, 70, W - 140, H - 140);
  const css = (v: string, f: string) => getComputedStyle(document.documentElement).getPropertyValue(v).trim() || f;
  g.fillStyle = '#8E1B2E'; g.textAlign = 'center';
  g.font = `700 110px ${css('--font-caveat', 'cursive')}, cursive`;
  g.fillText(recipient || 'Хайрт', W / 2, 270, W - 220);
  g.fillStyle = '#2B2420';
  g.font = `500 46px ${css('--font-cormorant', 'Georgia')}, Georgia, serif`;
  wrap(g, line, W / 2, 360, W - 260, 58);
  const img = new Image();
  img.src = qr;
  await img.decode();
  const s = 700;
  g.fillStyle = '#fff'; g.fillRect((W - s) / 2 - 20, 520 - 20, s + 40, s + 40);
  g.drawImage(img, (W - s) / 2, 520, s, s);
  g.font = `700 90px ${css('--font-caveat', 'cursive')}, cursive`; g.fillStyle = '#8E1B2E';
  g.fillText('Хайрт', W / 2, 1420);
  g.font = `400 30px ${css('--font-manrope', 'sans-serif')}, sans-serif`; g.fillStyle = '#6B5D55';
  g.fillText(code, W / 2, 1500);
  return c;
}
function wrap(g: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, lh: number) {
  const words = text.split(' ');
  let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (g.measureText(test).width > max && line) { g.fillText(line, x, y); y += lh; line = w; } else line = test;
  }
  g.fillText(line, x, y);
}
export async function downloadCard(o: Parameters<typeof drawCard>[0]) {
  const c = await drawCard(o);
  const a = document.createElement('a');
  a.download = `hairt-${o.code}.png`;
  a.href = c.toDataURL('image/png');
  a.click();
}
