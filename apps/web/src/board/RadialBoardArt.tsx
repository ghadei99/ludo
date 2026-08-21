import type { RadialGeometry } from "./radialGeometry";

const star = (cx: number, cy: number) => Array.from({ length: 10 }, (_, i) => {
  const r = i % 2 ? 0.1 : 0.27; const a = -Math.PI / 2 + i * Math.PI / 5;
  return `${cx + Math.cos(a) * r},${cy + Math.sin(a) * r}`;
}).join(" ");

const point = (c: number, angle: number, radius: number, side = 0) => {
  const radial = { x: Math.cos(angle), y: Math.sin(angle) };
  const tangent = { x: -radial.y, y: radial.x };
  return `${c + radial.x * radius + tangent.x * side},${c + radial.y * radius + tangent.y * side}`;
};

const armStrip = (c: number, angle: number) => [
  point(c, angle, 2.46, -1.42),
  point(c, angle, 8.24, -1.42),
  point(c, angle, 8.24, 1.42),
  point(c, angle, 2.46, 1.42),
].join(" ");

const regularPolygon = (c: number, sides: number, radius: number, offset = -Math.PI / 2) =>
  Array.from({ length: sides }, (_, i) => point(c, offset + i * Math.PI * 2 / sides, radius)).join(" ");

const triangularYard = (c: number, angle: number, inner: number, outer: number, halfAngle: number) => [
  point(c, angle, inner),
  point(c, angle - halfAngle, outer),
  point(c, angle + halfAngle, outer),
].join(" ");

export function RadialBoardArt({ geometry: g, currentColor }: { geometry: RadialGeometry; currentColor?: string | null }) {
  const c = g.size / 2;
  const sides = g.colors.length;
  const yardOuter = sides === 5 ? 10.25 : 10.45;
  const yardHalfAngle = (Math.PI / sides) * .72;
  const outlineOffset = -Math.PI / 2 - Math.PI / (sides * 2);
  return <g className="board-art radial-board-art">
    <defs>
      <radialGradient id="radial-board-paper"><stop offset="0" stopColor="#fff9eb" /><stop offset="1" stopColor="#ead9b8" /></radialGradient>
      <filter id="radial-cell-shadow" x="-25%" y="-25%" width="150%" height="150%"><feDropShadow dx="0" dy=".06" stdDeviation=".06" floodOpacity=".22" /></filter>
    </defs>
    <polygon points={regularPolygon(c, sides * 2, 11.82, outlineOffset)} fill="#c9a227" />
    <polygon points={regularPolygon(c, sides * 2, 11.58, outlineOffset)} fill="#53341f" />
    <polygon points={regularPolygon(c, sides * 2, 11.3, outlineOffset)} fill="url(#radial-board-paper)" />
    <circle cx={c} cy={c} r={2.28} className="radial-center-ring" />
    {g.colors.map((color, i) => {
      const angle = g.armAngles[i]!;
      const half = Math.PI / sides * .34;
      return <polygon
        key={`finish-wedge-${color}`}
        points={`${point(c, angle - half, 1.22)} ${point(c, angle - half, 2.58)} ${point(c, angle + half, 2.58)} ${point(c, angle + half, 1.22)}`}
        className={`radial-finish-wedge yard-fill-${color}`}
      />;
    })}
    {g.colors.map((color, i) => {
      const angle = g.armAngles[i]!;
      return <g key={`arm-${color}`}>
        <polygon points={armStrip(c, angle)} className="radial-arm-strip" />
        <line
          x1={c + Math.cos(angle) * 2.62}
          y1={c + Math.sin(angle) * 2.62}
          x2={c + Math.cos(angle) * 8.12}
          y2={c + Math.sin(angle) * 8.12}
          className="radial-arm-divider"
        />
      </g>;
    })}
    {g.colors.map((color) => {
      const p = g.yardCenters[color]!;
      const angle = g.yardAngles[color]!;
      return <g key={`yard-${color}`} className={currentColor === color ? "is-current-yard" : ""}>
        <polygon points={triangularYard(c, angle, 2.68, yardOuter, yardHalfAngle)} className={`pentagon-yard-border yard-fill-${color}`} />
        <polygon points={triangularYard(c, angle, 4.18, yardOuter - .72, yardHalfAngle * .66)} className="pentagon-yard-court" />
        {g.yards[color]!.map((cell, i) => <circle key={i} cx={cell.x + .5} cy={cell.y + .5} r={.43} className={`yard-pad yard-fill-${color}`} />)}
      </g>;
    })}
    {g.track.map((cell, index) => {
      const startColor = g.colors.find((color) => g.startIndex[color] === index);
      const special = g.safe.includes(index) && !startColor;
      return <g key={index} transform={`translate(${cell.x + .5} ${cell.y + .5}) rotate(${(g.trackAngles[index] ?? 0) * 180 / Math.PI})`}>
        <rect x={-.41} y={-.41} width={.82} height={.82} rx={.06} filter="url(#radial-cell-shadow)" className={`track-sq ${startColor ? `track-start-${startColor}` : ""}`} />
        {special ? <polygon points={star(0, 0)} className="star-sq" /> : null}
        {startColor ? <circle r={.09} className="start-pip" /> : null}
      </g>;
    })}
    {g.colors.flatMap((color) => g.homes[color]!.map((cell, i) =>
      <g key={`${color}-${i}`} transform={`rotate(${(g.armAngles[g.colors.indexOf(color)] ?? 0) * 180 / Math.PI} ${cell.x + .5} ${cell.y + .5})`}>
        <rect x={cell.x + .09} y={cell.y + .09} width={.82} height={.82} rx={.06} className={`radial-home-cell home-col-${color}`} />
      </g>,
    ))}
    {g.colors.map((color, i) => {
      const angle = g.armAngles[i]!;
      const x = c + Math.cos(angle) * 8.7;
      const y = c + Math.sin(angle) * 8.7;
      return <text
        key={`turn-${color}`}
        x={x}
        y={y}
        transform={`rotate(${angle * 180 / Math.PI + 180} ${x} ${y})`}
        className={`radial-u-turn radial-u-turn-${color}`}
      >➜</text>;
    })}
    <polygon points={regularPolygon(c, sides, 1.42)} fill="#2d251f" stroke="#c9a227" strokeWidth={.08} />
    {g.colors.map((color, i) => {
      const a = g.armAngles[i]!;
      return <circle key={color} cx={c + Math.cos(a) * 1.02} cy={c + Math.sin(a) * 1.02} r={.22} className={`home-col-${color}`} />;
    })}
  </g>;
}
