const NAVY = '#1A2140';
const DOOR = '#2A3358';
const POST = '#8E1F26';
const TREE = '#12301F';
const TREE_LIT = '#2C5A3A';
const LAWN = '#1E4A2A';

const WIDTH = 794;
const HEIGHT = 1123;
const GROUND = 1010;

/** Always the same numbers for the same seed, so a tree keeps its shape on every print. */
function randomFrom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}

function treePaths(x: number, base: number, height: number, width: number, seed: number): { shape: string; lit: string } {
  const random = randomFrom(seed);
  const steps = Math.round(height / 7);
  const left: string[] = [];
  const right: string[] = [];
  const lit: string[] = [];
  const point = (px: number, py: number) => `${px.toFixed(1)} ${py.toFixed(1)}`;

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const half = i === 0 ? 0 : (width / 2) * Math.pow(Math.sin(Math.PI * (0.04 + t * 0.78)), 0.75);
    const y = base - height + t * height * 0.96;
    const odd = i % 2 === 1;
    left.push(point(x - half * (odd ? 1.12 : 0.72) * (0.85 + random() * 0.3), y + (odd ? 3 : 0)));
    right.unshift(point(x + half * (odd ? 0.72 : 1.12) * (0.85 + random() * 0.3), y + (odd ? 0 : 3)));
    if (odd && i > 2 && i < steps) {
      lit.push(`M${point(x - half * 0.75, y + 5)}L${point(x - half * 0.1, y - 9)}L${point(x - half * 0.3, y + 3)}Z`);
    }
  }
  return { shape: `M${[...left, ...right].join('L')}Z`, lit: lit.join('') };
}

function Tree({ x, base, height, width, seed }: { x: number; base: number; height: number; width: number; seed: number }) {
  const { shape, lit } = treePaths(x, base, height, width, seed);
  return (
    <>
      <rect x={x - 1.6} y={base - height * 0.06} width={3.2} height={height * 0.06 + 2} fill={TREE} />
      <path d={shape} fill={TREE} />
      <path d={lit} fill={TREE_LIT} />
    </>
  );
}

const BAYS = 12;

/** One floor of the school: the open corridor with its doors, windows, railing and red posts. */
function Floor({ x, y, width, height }: { x: number; y: number; width: number; height: number }) {
  const bay = width / BAYS;
  return (
    <>
      <rect x={x} y={y} width={width} height={height} fill={NAVY} />
      {Array.from({ length: BAYS }, (_, i) =>
        i % 2 === 1 ? (
          <rect key={i} x={x + (i + 0.3) * bay} y={y + height * 0.22} width={bay * 0.4} height={height * 0.78} fill={DOOR} />
        ) : (
          <rect key={i} x={x + (i + 0.22) * bay} y={y + height * 0.26} width={bay * 0.56} height={height * 0.36} fill={DOOR} />
        ),
      )}
      {Array.from({ length: Math.ceil(width / 6) }, (_, i) => (
        <rect key={i} x={x + i * 6} y={y + height * 0.66} width={1.1} height={height * 0.34} fill={POST} />
      ))}
      <rect x={x} y={y + height * 0.64} width={width} height={2.2} fill={POST} />
      {Array.from({ length: BAYS + 1 }, (_, i) => (
        <rect key={i} x={x + i * bay - 2.2} y={y} width={4.4} height={height} fill={POST} />
      ))}
    </>
  );
}

function School({ x, base, width }: { x: number; base: number; width: number }) {
  const ground = base - 50;
  const upper = ground - 66;
  const room = x + width * 0.4;
  return (
    <>
      <rect x={room} y={upper - 44} width={104} height={32} fill="#fff" />
      <rect x={room + 42} y={upper - 37} width={17} height={17} fill={POST} />
      <rect x={room - 12} y={upper - 50} width={128} height={6.5} fill={NAVY} />
      <rect x={x - 6} y={upper - 14} width={width + 12} height={14} fill="#fff" />
      <rect x={x - 9} y={upper - 17} width={width + 18} height={3.4} fill={POST} />
      <Floor x={x} y={upper} width={width} height={46} />
      <rect x={x - 4} y={upper + 46} width={width + 8} height={20} fill="#fff" />
      <Floor x={x} y={ground} width={width} height={50} />
    </>
  );
}

const SIDE_TREES = [
  { x: 22, base: 1026, height: 470, width: 36, seed: 7 },
  { x: 62, base: 1020, height: 330, width: 30, seed: 19 },
  { x: 100, base: 1023, height: 220, width: 25, seed: 5 },
  { x: 700, base: 1022, height: 250, width: 27, seed: 71 },
  { x: 738, base: 1019, height: 400, width: 33, seed: 83 },
  { x: 774, base: 1027, height: 560, width: 39, seed: 101 },
];

const FRONT_TREES = [
  { x: 190, base: 1020, height: 158, width: 19, seed: 31 },
  { x: 318, base: 1023, height: 142, width: 18, seed: 43 },
  { x: 494, base: 1022, height: 148, width: 18, seed: 57 },
  { x: 618, base: 1020, height: 166, width: 20, seed: 61 },
];

/** A whole A4 page of sky over the school and its trees, drawn after the association's logo. */
export function SchoolScene({ withSchool }: { withSchool: boolean }) {
  return (
    <svg className="book-scene" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" aria-hidden>
      <defs>
        <linearGradient id="book-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F4FBFB" />
          <stop offset="0.62" stopColor="#DDF3F5" />
          <stop offset="1" stopColor="#BFE6EA" />
        </linearGradient>
      </defs>
      <rect width={WIDTH} height={HEIGHT} fill="url(#book-sky)" />
      <path d={`M0 ${GROUND - 38}Q130 ${GROUND - 60} 260 ${GROUND - 44}T540 ${GROUND - 48}T${WIDTH} ${GROUND - 56}V${GROUND + 20}H0Z`} fill="#A9CDBB" />
      {withSchool ? <School x={130} base={GROUND} width={536} /> : null}
      <path d={`M0 ${GROUND - 4}Q200 ${GROUND + 3} 397 ${GROUND - 1}T${WIDTH} ${GROUND - 5}V${HEIGHT}H0Z`} fill={LAWN} />
      {[...SIDE_TREES, ...(withSchool ? FRONT_TREES : [])].map((tree) => (
        <Tree key={tree.seed} {...tree} />
      ))}
    </svg>
  );
}
