/** 盲盒礼盒插画：参考礼物盒+丝带问号，四色可复用 */
export function MysteryBoxArt({
  tone,
  label,
}: {
  tone: 'gold' | 'rose' | 'mint' | 'violet';
  label: string;
}) {
  const p = PALETTES[tone];
  const gid = `mb-${tone}`;
  return (
    <svg
      className="mystery-box-art"
      viewBox="0 0 320 320"
      role="img"
      aria-label={label}
    >
      <defs>
        <linearGradient id={`${gid}-box`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={p.boxLight} />
          <stop offset="100%" stopColor={p.box} />
        </linearGradient>
        <linearGradient id={`${gid}-lid`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={p.lidLight} />
          <stop offset="100%" stopColor={p.lid} />
        </linearGradient>
        <radialGradient id={`${gid}-glow`} cx="50%" cy="42%" r="45%">
          <stop offset="0%" stopColor={p.glow} stopOpacity="0.55" />
          <stop offset="100%" stopColor={p.glow} stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="320" height="320" fill={p.stage} />
      <circle cx="160" cy="150" r="120" fill={`url(#${gid}-glow)`} />

      {/* floating accents */}
      {p.sparkles.map(([x, y, s], i) => (
        <path
          key={i}
          d={starPath(x, y, s)}
          fill={p.accent}
          opacity={0.55 + (i % 3) * 0.12}
        />
      ))}

      <ellipse cx="160" cy="272" rx="78" ry="12" fill={p.shadow} />

      {/* box body */}
      <g transform="translate(78 78)">
        <rect
          x="8"
          y="52"
          width="148"
          height="118"
          rx="10"
          fill={`url(#${gid}-box)`}
        />
        {/* vertical ribbon */}
        <rect x="68" y="52" width="28" height="118" fill={p.ribbon} />
        {/* lid */}
        <rect
          x="0"
          y="28"
          width="164"
          height="36"
          rx="8"
          fill={`url(#${gid}-lid)`}
        />
        {/* lid ribbon band */}
        <rect x="68" y="28" width="28" height="36" fill={p.ribbonDeep} />
        {/* bow left */}
        <ellipse cx="62" cy="22" rx="28" ry="16" fill={p.ribbon} />
        <ellipse cx="102" cy="22" rx="28" ry="16" fill={p.ribbon} />
        <ellipse cx="62" cy="22" rx="14" ry="8" fill={p.ribbonDeep} opacity="0.45" />
        <ellipse cx="102" cy="22" rx="14" ry="8" fill={p.ribbonDeep} opacity="0.45" />
        {/* bow knot */}
        <circle cx="82" cy="24" r="10" fill={p.ribbonDeep} />
        <circle cx="82" cy="24" r="5" fill={p.ribbonLight} />
        {/* question mark disc */}
        <circle cx="82" cy="112" r="34" fill={p.seal} />
        <circle cx="82" cy="112" r="28" fill={p.sealInner} />
        <text
          x="82"
          y="126"
          textAnchor="middle"
          fontSize="42"
          fontWeight="800"
          fill={p.mark}
          fontFamily="system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
        >
          ?
        </text>
      </g>
    </svg>
  );
}

function starPath(cx: number, cy: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 8; i += 1) {
    const a = (Math.PI / 4) * i - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.4;
    pts.push(`${cx + Math.cos(a) * rad},${cy + Math.sin(a) * rad}`);
  }
  return `M${pts.join('L')}Z`;
}

const PALETTES = {
  gold: {
    stage: '#fff8ec',
    shadow: 'rgba(180,120,40,0.18)',
    glow: '#ffe08a',
    box: '#f0b429',
    boxLight: '#ffe08a',
    lid: '#e6a317',
    lidLight: '#ffd86b',
    ribbon: '#d4920f',
    ribbonDeep: '#b87508',
    ribbonLight: '#ffe9a8',
    seal: '#fff',
    sealInner: '#fff6d6',
    mark: '#c9850a',
    accent: '#e8b84a',
    sparkles: [
      [42, 56, 7],
      [278, 48, 6],
      [48, 210, 5],
      [286, 188, 7],
      [250, 250, 4],
    ] as [number, number, number][],
  },
  rose: {
    stage: '#fff3f5',
    shadow: 'rgba(180,60,90,0.16)',
    glow: '#ffb6c8',
    box: '#f0648a',
    boxLight: '#ff9bb4',
    lid: '#e04d78',
    lidLight: '#ff8aa8',
    ribbon: '#d63d6d',
    ribbonDeep: '#b82d58',
    ribbonLight: '#ffd0dc',
    seal: '#fff',
    sealInner: '#ffe8ee',
    mark: '#c93463',
    accent: '#f07a9a',
    sparkles: [
      [46, 60, 6],
      [274, 52, 7],
      [40, 200, 5],
      [290, 196, 6],
      [236, 248, 4],
    ] as [number, number, number][],
  },
  mint: {
    stage: '#f0faf6',
    shadow: 'rgba(40,120,90,0.15)',
    glow: '#9fe3c8',
    box: '#2fbf8a',
    boxLight: '#6fd9b0',
    lid: '#22a875',
    lidLight: '#5fd0a6',
    ribbon: '#1c9466',
    ribbonDeep: '#147a53',
    ribbonLight: '#c8f3e2',
    seal: '#fff',
    sealInner: '#e6faf2',
    mark: '#16845c',
    accent: '#3ecf98',
    sparkles: [
      [50, 54, 6],
      [270, 46, 7],
      [44, 214, 5],
      [284, 182, 6],
      [242, 252, 4],
    ] as [number, number, number][],
  },
  violet: {
    stage: '#f6f2ff',
    shadow: 'rgba(90,60,160,0.16)',
    glow: '#c9b6ff',
    box: '#7b5cff',
    boxLight: '#a691ff',
    lid: '#6846f0',
    lidLight: '#9580ff',
    ribbon: '#5a38e0',
    ribbonDeep: '#4728c4',
    ribbonLight: '#ddd2ff',
    seal: '#fff',
    sealInner: '#f0ebff',
    mark: '#5430d6',
    accent: '#8b70ff',
    sparkles: [
      [44, 58, 7],
      [276, 50, 6],
      [52, 206, 5],
      [288, 190, 7],
      [248, 246, 4],
    ] as [number, number, number][],
  },
} as const;
