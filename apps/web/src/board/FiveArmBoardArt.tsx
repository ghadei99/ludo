import {
  FIVE_ARM_COLORS,
  FIVE_ARM_CX,
  FIVE_ARM_CY,
  FIVE_ARM_HOME_COLUMNS,
  FIVE_ARM_SAFE_INDICES,
  FIVE_ARM_SIZE,
  FIVE_ARM_START_INDEX,
  FIVE_ARM_TRACK_ANGLES,
  FIVE_ARM_TRACK_CELLS,
  FIVE_ARM_YARD_ANGLES,
  FIVE_ARM_YARD_CENTERS,
  FIVE_ARM_YARD_SLOTS,
  SHOW_FIVE_ARM_TRACK_INDICES,
  fiveArmAngle,
  fiveArmFinishCell,
} from "./fiveArmGeometry";

function starPoints(cx: number, cy: number, outer: number, inner: number): string {
  const points: string[] = [];
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? outer : inner;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    points.push(`${cx + Math.cos(a) * r},${cy + Math.sin(a) * r}`);
  }
  return points.join(" ");
}

function regularPolygon(cx: number, cy: number, radius: number, sides: number, rotation: number): string {
  const points: string[] = [];
  for (let i = 0; i < sides; i += 1) {
    const a = rotation + (i * 2 * Math.PI) / sides;
    points.push(`${cx + Math.cos(a) * radius},${cy + Math.sin(a) * radius}`);
  }
  return points.join(" ");
}

function polar(radius: number, theta: number): { x: number; y: number } {
  return {
    x: FIVE_ARM_CX + Math.cos(theta) * radius,
    y: FIVE_ARM_CY + Math.sin(theta) * radius,
  };
}

function homeFan(colorIndex: number): string {
  const theta = fiveArmAngle(colorIndex);
  const flare = Math.PI / 18;
  const inner = polar(2.2, theta);
  const a = polar(6.15, theta - flare);
  const b = polar(6.15, theta + flare);
  return `${inner.x},${inner.y} ${a.x},${a.y} ${b.x},${b.y}`;
}

type Props = {
  currentColor?: string | null;
};

export function FiveArmBoardArt({ currentColor = null }: Props) {
  const wood = regularPolygon(FIVE_ARM_CX, FIVE_ARM_CY, FIVE_ARM_SIZE / 2 - 0.12, 5, -Math.PI / 2);
  const rim = regularPolygon(FIVE_ARM_CX, FIVE_ARM_CY, FIVE_ARM_SIZE / 2 - 0.02, 5, -Math.PI / 2);
  const inner = regularPolygon(FIVE_ARM_CX, FIVE_ARM_CY, 1.12, 5, -Math.PI / 2);

  return (
    <g className="board-art five-arm-art">
      <defs>
        <pattern id="five-wood-grain" width="1.2" height="0.42" patternUnits="userSpaceOnUse">
          <rect width="1.2" height="0.42" fill="#6b4528" />
          <rect y="0.18" width="1.2" height="0.05" fill="#54341c" opacity="0.5" />
          <rect x="0.4" y="0.02" width="0.55" height="0.03" fill="#7a5333" opacity="0.35" />
        </pattern>
        <pattern id="five-ivory-paper" width="0.5" height="0.5" patternUnits="userSpaceOnUse">
          <rect width="0.5" height="0.5" fill="#f6efe0" />
          <circle cx="0.12" cy="0.18" r="0.03" fill="#ead9b8" opacity="0.55" />
        </pattern>
        <pattern id="five-court-motif" width="0.7" height="0.7" patternUnits="userSpaceOnUse">
          <rect width="0.7" height="0.7" fill="#f3e6cc" />
          <path
            d="M0.35 0.08 L0.42 0.28 L0.62 0.28 L0.46 0.4 L0.52 0.6 L0.35 0.48 L0.18 0.6 L0.24 0.4 L0.08 0.28 L0.28 0.28 Z"
            fill="#e0c58a"
            opacity="0.28"
          />
        </pattern>
        <linearGradient id="five-gold-rim" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ead7a4" />
          <stop offset="45%" stopColor="#c9a227" />
          <stop offset="100%" stopColor="#7a5a22" />
        </linearGradient>
        <filter id="five-soft-inner" x="-5%" y="-5%" width="110%" height="110%">
          <feDropShadow dx="0" dy="0.04" stdDeviation="0.04" floodColor="#1a1008" floodOpacity="0.28" />
        </filter>
      </defs>
      <polygon points={rim} fill="url(#five-gold-rim)" />
      <polygon points={wood} fill="url(#five-wood-grain)" className="board-wood" />
      {FIVE_ARM_COLORS.map((color, index) => (
        <polygon key={`home-fan-${color}`} points={homeFan(index)} className={`home-col home-col-${color}`} opacity={0.42} />
      ))}
      {FIVE_ARM_COLORS.map((color) => {
        const origin = FIVE_ARM_YARD_CENTERS[color];
        const angle = FIVE_ARM_YARD_ANGLES[color] ?? 0;
        const glow = currentColor === color;
        if (!origin) {
          return null;
        }
        return (
          <g key={`yard-${color}`} transform={`translate(${origin.x} ${origin.y}) rotate(${angle + 90})`}>
            <rect
              x={-1.72}
              y={-1.72}
              width={3.44}
              height={3.44}
              rx={0.42}
              className={`yard-fill yard-fill-${color} ${glow ? "is-turn-yard" : ""}`}
            />
            {glow ? (
              <rect x={-1.72} y={-1.72} width={3.44} height={3.44} rx={0.42} className="yard-turn-ring" />
            ) : null}
            <rect x={-1.28} y={-1.28} width={2.56} height={2.56} rx={0.36} fill="url(#five-court-motif)" className="yard-court" />
          </g>
        );
      })}
      {FIVE_ARM_COLORS.map((color) =>
        (FIVE_ARM_YARD_SLOTS[color] ?? []).map((cell, index) => (
          <circle
            key={`${color}-pad-${index}`}
            cx={cell.x + 0.5}
            cy={cell.y + 0.5}
            r={0.36}
            className={`yard-pad yard-fill-${color}`}
          />
        )),
      )}
      {FIVE_ARM_TRACK_CELLS.map((cell, index) => {
        const startColor = FIVE_ARM_COLORS.find((color) => FIVE_ARM_START_INDEX[color] === index);
        const isStar = FIVE_ARM_SAFE_INDICES.includes(index) && !startColor;
        const angle = ((FIVE_ARM_TRACK_ANGLES[index] ?? 0) * 180) / Math.PI;
        const cx = cell.x + 0.5;
        const cy = cell.y + 0.5;
        return (
          <g key={`track-${index}`} transform={`translate(${cx} ${cy}) rotate(${angle})`}>
            <rect
              x={-0.42}
              y={-0.42}
              width={0.84}
              height={0.84}
              rx={0.1}
              fill="url(#five-ivory-paper)"
              className={`track-sq ${startColor ? `track-start-${startColor}` : ""}`}
              filter="url(#five-soft-inner)"
            />
            {isStar ? <polygon points={starPoints(0, 0, 0.26, 0.1)} className="star-sq" /> : null}
            {startColor ? <circle cx={0} cy={0} r={0.09} className="start-pip" /> : null}
            {SHOW_FIVE_ARM_TRACK_INDICES ? (
              <text x={0} y={0.08} textAnchor="middle" fontSize={0.28} fill="#5c4328">
                {index}
              </text>
            ) : null}
          </g>
        );
      })}
      {FIVE_ARM_COLORS.map((color) =>
        (FIVE_ARM_HOME_COLUMNS[color] ?? []).map((cell, index) => (
          <g
            key={`home-${color}-${index}`}
            transform={`translate(${cell.x + 0.5} ${cell.y + 0.5}) rotate(${FIVE_ARM_YARD_ANGLES[color] ?? 0})`}
          >
            <rect x={-0.38} y={-0.38} width={0.76} height={0.76} rx={0.1} className={`home-col home-col-${color}`} />
          </g>
        )),
      )}
      {FIVE_ARM_COLORS.map((color) => {
        const cell = fiveArmFinishCell(color);
        return (
          <circle
            key={`finish-${color}`}
            cx={cell.x + 0.5}
            cy={cell.y + 0.5}
            r={0.22}
            className={`home-col home-col-${color}`}
            opacity={0.9}
          />
        );
      })}
      <polygon points={inner} fill="#f8f1e2" stroke="#c9a227" strokeWidth={0.05} />
    </g>
  );
}
