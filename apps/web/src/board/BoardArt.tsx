import { INDIAN_FOUR_ARM_SAFE_INDICES } from "@natural-ludo/game-engine/board";
import {
  HOME_COLUMN_CELLS,
  START_TRACK_INDEX,
  TRACK_CELLS,
  YARD_SLOT_CELLS,
  yardBounds,
} from "./geometry";

const COLORS = ["red", "green", "yellow", "blue"] as const;

function starPoints(cx: number, cy: number, outer: number, inner: number): string {
  const points: string[] = [];
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? outer : inner;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    points.push(`${cx + Math.cos(a) * r},${cy + Math.sin(a) * r}`);
  }
  return points.join(" ");
}

type Props = {
  currentColor?: string | null;
};

export function BoardArt({ currentColor = null }: Props) {
  return (
    <g className="board-art">
      <defs>
        <pattern id="wood-grain" width="1.2" height="0.42" patternUnits="userSpaceOnUse">
          <rect width="1.2" height="0.42" fill="#6b4528" />
          <rect y="0.18" width="1.2" height="0.05" fill="#54341c" opacity="0.5" />
          <rect x="0.4" y="0.02" width="0.55" height="0.03" fill="#7a5333" opacity="0.35" />
        </pattern>
        <pattern id="ivory-paper" width="0.5" height="0.5" patternUnits="userSpaceOnUse">
          <rect width="0.5" height="0.5" fill="#f6efe0" />
          <circle cx="0.12" cy="0.18" r="0.03" fill="#ead9b8" opacity="0.55" />
        </pattern>
        <pattern id="court-motif" width="0.7" height="0.7" patternUnits="userSpaceOnUse">
          <rect width="0.7" height="0.7" fill="#f3e6cc" />
          <path d="M0.35 0.08 L0.42 0.28 L0.62 0.28 L0.46 0.4 L0.52 0.6 L0.35 0.48 L0.18 0.6 L0.24 0.4 L0.08 0.28 L0.28 0.28 Z" fill="#e0c58a" opacity="0.28" />
        </pattern>
        <linearGradient id="gold-rim" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ead7a4" />
          <stop offset="45%" stopColor="#c9a227" />
          <stop offset="100%" stopColor="#7a5a22" />
        </linearGradient>
        <filter id="soft-inner" x="-5%" y="-5%" width="110%" height="110%">
          <feDropShadow dx="0" dy="0.04" stdDeviation="0.04" floodColor="#1a1008" floodOpacity="0.28" />
        </filter>
      </defs>
      <rect x={-0.18} y={-0.18} width={15.36} height={15.36} rx={0.42} fill="url(#gold-rim)" />
      <rect x={-0.08} y={-0.08} width={15.16} height={15.16} rx={0.34} fill="#4a2e1b" />
      <rect x={0} y={0} width={15} height={15} rx={0.28} className="board-wood" fill="url(#wood-grain)" />
      {COLORS.map((color) => {
        const origin = yardBounds(color);
        const glow = currentColor === color;
        return (
          <g key={`yard-${color}`}>
            <rect
              x={origin.x + 0.08}
              y={origin.y + 0.08}
              width={5.84}
              height={5.84}
              rx={0.22}
              className={`yard-fill yard-fill-${color} ${glow ? "is-turn-yard" : ""}`}
            />
            {glow ? (
              <rect
                x={origin.x + 0.08}
                y={origin.y + 0.08}
                width={5.84}
                height={5.84}
                rx={0.22}
                className="yard-turn-ring"
              />
            ) : null}
            <rect
              x={origin.x + 0.86}
              y={origin.y + 0.86}
              width={4.28}
              height={4.28}
              rx={0.28}
              fill="url(#court-motif)"
              className="yard-court"
            />
            {(YARD_SLOT_CELLS[color] ?? []).map((cell, index) => (
              <circle
                key={`${color}-pad-${index}`}
                cx={cell.x + 0.5}
                cy={cell.y + 0.5}
                r={0.38}
                className={`yard-pad yard-fill-${color}`}
              />
            ))}
          </g>
        );
      })}
      {TRACK_CELLS.map((cell, index) => {
        const startColor = COLORS.find((color) => START_TRACK_INDEX[color] === index);
        const isStar = INDIAN_FOUR_ARM_SAFE_INDICES.includes(index) && !startColor;
        return (
          <g key={`track-${index}`}>
            <rect
              x={cell.x + 0.05}
              y={cell.y + 0.05}
              width={0.9}
              height={0.9}
              rx={0.1}
              fill="url(#ivory-paper)"
              className={`track-sq ${startColor ? `track-start-${startColor}` : ""}`}
              filter="url(#soft-inner)"
            />
            {isStar ? (
              <polygon points={starPoints(cell.x + 0.5, cell.y + 0.5, 0.28, 0.11)} className="star-sq" />
            ) : null}
          </g>
        );
      })}
      {COLORS.map((color) =>
        (HOME_COLUMN_CELLS[color] ?? []).map((cell, index) => (
          <rect
            key={`home-${color}-${index}`}
            x={cell.x + 0.08}
            y={cell.y + 0.08}
            width={0.84}
            height={0.84}
            rx={0.1}
            className={`home-col home-col-${color}`}
          />
        )),
      )}
      <polygon points="6.08,8.92 8.92,8.92 7.5,7.5" className="home-tri home-col-red" />
      <polygon points="6.08,6.08 6.08,8.92 7.5,7.5" className="home-tri home-col-green" />
      <polygon points="6.08,6.08 8.92,6.08 7.5,7.5" className="home-tri home-col-yellow" />
      <polygon points="8.92,6.08 8.92,8.92 7.5,7.5" className="home-tri home-col-blue" />
      <circle cx={7.5} cy={7.5} r={0.18} fill="#f8f1e2" stroke="#c9a227" strokeWidth={0.045} />
      {COLORS.map((color) => {
        const start = TRACK_CELLS[START_TRACK_INDEX[color] ?? 0];
        if (!start) {
          return null;
        }
        return (
          <g key={`safe-mark-${color}`}>
            {INDIAN_FOUR_ARM_SAFE_INDICES.includes(START_TRACK_INDEX[color] ?? -1) ? (
              <circle cx={start.x + 0.5} cy={start.y + 0.5} r={0.1} className="start-pip" />
            ) : null}
          </g>
        );
      })}
    </g>
  );
}
