import type { Flower } from '@/lib/types';

/* Original flower drawings. Each draws one stem with its bloom, base at (0,0), growing upwards.
   s = scale, tint picks a colour variant so a bed doesn't look stamped. */

type P = { x: number; y: number; s?: number; tint?: number; h?: number; bud?: boolean };
const LEAF = '#5F7F4E', LEAF2 = '#7C9A63', STEM = '#56744A';

const Stem = ({ h, lean = 0 }: { h: number; lean?: number }) => (
  <path d={`M0 0 C ${lean * 0.3} ${-h * 0.4}, ${lean} ${-h * 0.7}, ${lean} ${-h}`} stroke={STEM} strokeWidth={3.2} fill="none" strokeLinecap="round" />
);
const Leaf = ({ x, y, r, flip = 1, c = LEAF }: { x: number; y: number; r: number; flip?: number; c?: string }) => (
  <path d={`M${x} ${y} q ${14 * flip} -18 ${30 * flip} -10 q ${-12 * flip} 16 ${-30 * flip} 10z`} fill={c} transform={`rotate(${r} ${x} ${y})`} />
);

export function Rose({ x, y, s = 1, tint = 0, h = 110, bud }: P) {
  const c = [['#B4243B', '#D94B62', '#8E1B2E'], ['#E07A8C', '#F2A7B4', '#C4566B'], ['#F4E3D7', '#FFF6EE', '#E0C2B0']][tint % 3];
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <Stem h={h} lean={6} />
      <Leaf x={2} y={-h * 0.42} r={-10} c={LEAF} />
      <Leaf x={3} y={-h * 0.62} r={170} c={LEAF2} />
      <g transform={`translate(6 ${-h})`}>
        {bud ? (
          <path d="M0 6 C -10 -2 -8 -18 0 -24 C 8 -18 10 -2 0 6z" fill={c[0]} />
        ) : (
          <>
            <circle r={21} fill={c[2]} />
            <path d="M-20 2 C -24 -16 -6 -26 4 -20 C -8 -14 -12 -4 -20 2z" fill={c[0]} />
            <path d="M20 4 C 26 -14 8 -26 -4 -20 C 10 -14 14 -4 20 4z" fill={c[0]} />
            <path d="M-16 10 C -6 22 10 22 18 10 C 8 14 -6 14 -16 10z" fill={c[0]} />
            <circle r={12} fill={c[1]} />
            <path d="M-6 -2 C -6 -10 6 -10 6 -2 C 6 4 -2 6 -2 0 C -2 -4 3 -4 3 -1" stroke={c[2]} strokeWidth={2} fill="none" strokeLinecap="round" />
          </>
        )}
      </g>
    </g>
  );
}

export function Peony({ x, y, s = 1, tint = 0, h = 100, bud }: P) {
  const c = [['#F2A2B6', '#F9CAD5', '#DB7C95'], ['#FBE3E8', '#FFFFFF', '#EDB9C6'], ['#D9577A', '#EE8CA6', '#B83B5E']][tint % 3];
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <Stem h={h} lean={-5} />
      <Leaf x={-2} y={-h * 0.35} r={190} c={LEAF} />
      <Leaf x={-3} y={-h * 0.55} r={-20} c={LEAF2} />
      <g transform={`translate(-5 ${-h})`}>
        {bud ? (
          <circle r={12} fill={c[0]} />
        ) : (
          <>
            {[0, 60, 120, 180, 240, 300].map(a => (
              <ellipse key={a} cx={0} cy={-17} rx={15} ry={19} fill={c[2]} transform={`rotate(${a})`} />
            ))}
            {[30, 90, 150, 210, 270, 330].map(a => (
              <ellipse key={a} cx={0} cy={-11} rx={12} ry={14} fill={c[0]} transform={`rotate(${a})`} />
            ))}
            <circle r={11} fill={c[1]} />
            <circle r={4} fill="#F3C969" />
          </>
        )}
      </g>
    </g>
  );
}

export function Tulip({ x, y, s = 1, tint = 0, h = 120, bud }: P) {
  const c = [['#E2483D', '#F07A62'], ['#F4B63F', '#F9D27A'], ['#C2477A', '#E07AA4'], ['#FFF4EA', '#F5DCCB']][tint % 4];
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <Stem h={h} lean={3} />
      <path d={`M0 -6 C -16 -40 -10 ${-h * 0.6} -4 ${-h * 0.75} C -2 ${-h * 0.5} -2 -30 0 -6z`} fill={LEAF2} />
      <path d={`M2 -4 C 18 -30 16 ${-h * 0.5} 10 ${-h * 0.62} C 6 ${-h * 0.4} 4 -26 2 -4z`} fill={LEAF} />
      <g transform={`translate(3 ${-h})`}>
        {bud ? (
          <path d="M-8 4 C -10 -10 -4 -18 0 -20 C 4 -18 10 -10 8 4z" fill={c[0]} />
        ) : (
          <>
            <path d="M-16 6 C -20 -12 -14 -28 -6 -32 C -4 -20 -4 -6 -16 6z" fill={c[0]} />
            <path d="M16 6 C 20 -12 14 -28 6 -32 C 4 -20 4 -6 16 6z" fill={c[0]} />
            <path d="M-12 8 C -14 -10 -6 -30 0 -34 C 6 -30 14 -10 12 8 C 6 12 -6 12 -12 8z" fill={c[1]} />
          </>
        )}
      </g>
    </g>
  );
}

export function Lavender({ x, y, s = 1, tint = 0, h = 130 }: P) {
  const c = ['#8C6BC0', '#A88AD6', '#6F54A3'][tint % 3];
  const buds = [];
  for (let i = 0; i < 9; i++) {
    const yy = -h + i * 7, w = 4.5 - i * 0.1;
    buds.push(<ellipse key={'l' + i} cx={-w} cy={yy} rx={3.4} ry={4.6} fill={c} transform={`rotate(-25 ${-w} ${yy})`} />);
    buds.push(<ellipse key={'r' + i} cx={w} cy={yy + 3} rx={3.4} ry={4.6} fill={i % 2 ? '#B9A1E0' : c} transform={`rotate(25 ${w} ${yy + 3})`} />);
  }
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d={`M0 0 L0 ${-h + 8}`} stroke={LEAF2} strokeWidth={2.4} />
      <path d={`M0 -10 C -6 -30 -14 -46 -18 -60`} stroke={LEAF} strokeWidth={3} fill="none" strokeLinecap="round" />
      <path d={`M0 -8 C 6 -26 12 -40 16 -52`} stroke={LEAF2} strokeWidth={3} fill="none" strokeLinecap="round" />
      {buds}
    </g>
  );
}

/** Steppe: edelweiss stars, blue bellflowers and yellow buttercups in grass. */
export function Steppe({ x, y, s = 1, tint = 0, h = 80 }: P) {
  const kind = tint % 3;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <Stem h={h} lean={kind === 1 ? 10 : -4} />
      {kind === 0 && (
        <g transform={`translate(-4 ${-h})`}>
          {[0, 45, 90, 135, 180, 225, 270, 315].map(a => (
            <path key={a} d="M0 0 L-4 -13 Q0 -18 4 -13z" fill="#F7F4EC" stroke="#D8D2C2" strokeWidth={0.8} transform={`rotate(${a})`} />
          ))}
          <circle r={5} fill="#E8D9A8" />
        </g>
      )}
      {kind === 1 && (
        <g transform={`translate(10 ${-h})`}>
          <path d="M-9 0 C -10 12 -4 16 0 18 C 4 16 10 12 9 0 C 5 3 -5 3 -9 0z" fill="#5B7FC7" transform="rotate(20)" />
          <path d="M-7 0 L-9 4 M7 0 L9 4" stroke="#3E5FA5" strokeWidth={1.4} transform="rotate(20)" />
        </g>
      )}
      {kind === 2 && (
        <g transform={`translate(-4 ${-h})`}>
          {[0, 72, 144, 216, 288].map(a => (
            <circle key={a} cx={0} cy={-6} r={5.6} fill="#F2C230" transform={`rotate(${a})`} />
          ))}
          <circle r={3.6} fill="#D9921C" />
        </g>
      )}
      <path d="M-14 0 C -10 -14 -8 -22 -10 -30 M8 0 C 10 -12 14 -18 18 -24 M-2 0 C -4 -10 0 -18 2 -26" stroke={LEAF2} strokeWidth={2} fill="none" strokeLinecap="round" />
    </g>
  );
}

export const FLOWER_COMPONENT: Record<Flower, (p: P) => React.ReactElement> = { rose: Rose, peony: Peony, tulip: Tulip, lavender: Lavender, steppe: Steppe };
export const PETAL_COLOR: Record<Flower, string[]> = {
  rose: ['#D94B62', '#B4243B', '#F2A7B4'],
  peony: ['#F2A2B6', '#F9CAD5', '#FBE3E8'],
  tulip: ['#F07A62', '#F4B63F', '#E07AA4'],
  lavender: ['#A88AD6', '#8C6BC0', '#C9B5EA'],
  steppe: ['#F7F4EC', '#F2C230', '#8FA9E0']
};

/** A low bed of one flower type across the bottom of a scene. */
export function FlowerBed({ flower, width = 1200, dense = 1, className = '' }: { flower: Flower; width?: number; dense?: number; className?: string }) {
  const F = FLOWER_COMPONENT[flower];
  const items: React.ReactElement[] = [];
  const wide = width > 800;
  const n = Math.round((wide ? 16 : 8) * dense);
  for (let i = 0; i < n; i++) {
    const f = (i + 0.5) / n;
    // on wide screens: denser at the edges, a clearing in the middle where the letter sits
    const x = wide ? (f < 0.5 ? f * 0.8 * width : (0.2 + f * 0.8) * width) : f * width;
    const h = 70 + ((i * 37) % 60) + (Math.abs(f - 0.5) > 0.3 ? 40 : 0);
    items.push(<F key={i} x={x} y={262} s={0.9 + ((i * 13) % 5) / 10} tint={(i * 7) % 4} h={h} />);
  }
  return (
    <svg className={'hx-bed ' + className} viewBox={`0 0 ${width} 260`} preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <path d={`M0 260 L0 236 Q ${width * 0.25} 214 ${width * 0.5} 230 T ${width} 226 L ${width} 260z`} fill="#6E8F5A" opacity={0.35} />
      {items}
    </svg>
  );
}
