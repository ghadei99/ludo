import type { BoardConfig, Position } from "@natural-ludo/game-engine/client";
import type { Cell } from "./geometry";

export type RadialGeometry = {
  size: number; pad: number; colors: readonly string[];
  track: readonly Cell[]; trackAngles: readonly number[];
  homes: Record<string, Cell[]>; yards: Record<string, Cell[]>;
  yardCenters: Record<string, { x: number; y: number }>;
  armAngles: readonly number[]; yardAngles: Record<string, number>;
  startIndex: Readonly<Record<string, number>>; safe: readonly number[];
  positionToCell: (position: Position) => Cell | null;
  yardChip: (color: string) => { x: number; y: number; width: number };
};

const SIZE = 24;
const C = SIZE / 2;
const toCell = (x: number, y: number): Cell => ({ x: x - 0.5, y: y - 0.5 });

export function createRadialGeometry(board: Pick<BoardConfig, "colors" | "startIndex" | "safeTrackIndices">): RadialGeometry {
  const count = board.colors.length;
  const track: Cell[] = [];
  const trackAngles: number[] = [];
  const homes: Record<string, Cell[]> = {};
  const yards: Record<string, Cell[]> = {};
  const yardCenters: Record<string, { x: number; y: number }> = {};
  const yardAngles: Record<string, number> = {};
  const angleFor = (i: number) => -Math.PI / 2 + (i * Math.PI * 2) / count;
  const armForColor = (color: string) => Math.floor((board.startIndex[color] ?? 0) / 13) % count;

  // Every 13-cell segment follows the supplied physical boards: five cells
  // inward on one arm, one center transition, five cells outward on the next
  // arm, then the center and far-side cells of its three-cell outer row. The
  // next segment begins one row inward on that far side.
  for (let segment = 0; segment < count; segment += 1) {
    const fromAngle = angleFor(segment);
    const toAngle = angleFor((segment + 1) % count);
    const fromRadial = { x: Math.cos(fromAngle), y: Math.sin(fromAngle) };
    const fromTangent = { x: -fromRadial.y, y: fromRadial.x };
    const toRadial = { x: Math.cos(toAngle), y: Math.sin(toAngle) };
    const toTangent = { x: -toRadial.y, y: toRadial.x };
    for (let k = 0; k < 5; k += 1) {
      const radius = 6.8 - k * 0.92;
      track.push(toCell(C + fromRadial.x * radius + fromTangent.x * 0.92, C + fromRadial.y * radius + fromTangent.y * 0.92));
      trackAngles.push(fromAngle);
    }
    const mid = fromAngle + Math.PI / count;
    track.push(toCell(C + Math.cos(mid) * 2.12, C + Math.sin(mid) * 2.12));
    trackAngles.push(mid);
    for (let k = 0; k < 5; k += 1) {
      const radius = 3.12 + k * 0.92;
      track.push(toCell(C + toRadial.x * radius - toTangent.x * 0.92, C + toRadial.y * radius - toTangent.y * 0.92));
      trackAngles.push(toAngle);
    }
    track.push(toCell(C + toRadial.x * 7.72, C + toRadial.y * 7.72));
    trackAngles.push(toAngle);
    track.push(toCell(C + toRadial.x * 7.72 + toTangent.x * 0.92, C + toRadial.y * 7.72 + toTangent.y * 0.92));
    trackAngles.push(toAngle);
  }

  for (const color of board.colors) {
    const angle = angleFor(armForColor(color));
    const radial = { x: Math.cos(angle), y: Math.sin(angle) };
    const tangent = { x: -radial.y, y: radial.x };
    homes[color] = Array.from({ length: 5 }, (_, i) => {
      const radius = 6.8 - i * 0.92;
      return toCell(C + radial.x * radius, C + radial.y * radius);
    });
    const yardAngle = angle + Math.PI / count;
    const yardRadial = { x: Math.cos(yardAngle), y: Math.sin(yardAngle) };
    const yardTangent = { x: -yardRadial.y, y: yardRadial.x };
    const yardRadius = count === 5 ? 7.25 : 7.55;
    const yardCenter = { x: C + yardRadial.x * yardRadius, y: C + yardRadial.y * yardRadius };
    yardCenters[color] = yardCenter;
    yardAngles[color] = yardAngle;
    const yardSlots = [[0, -0.82], [-0.72, 0.32], [0.72, 0.32], [0, 0.92]];
    yards[color] = yardSlots.map(([tx, ry]) =>
      toCell(yardCenter.x + yardTangent.x * tx! + yardRadial.x * ry!, yardCenter.y + yardTangent.y * tx! + yardRadial.y * ry!),
    );
  }

  const finish = (color: string) => {
    const a = angleFor(armForColor(color));
    return toCell(C + Math.cos(a) * 1.05, C + Math.sin(a) * 1.05);
  };
  const positionToCell = (position: Position): Cell | null => {
    if (position.kind === "track") return track[position.index] ?? null;
    if (position.kind === "homeColumn") return homes[position.color]?.[position.index] ?? null;
    if (position.kind === "yard") return yards[position.color]?.[position.slot] ?? null;
    return finish(position.color);
  };
  return {
    size: SIZE, pad: 0.25, colors: board.colors, track, trackAngles, homes, yards, yardCenters,
    armAngles: board.colors.map((color) => angleFor(armForColor(color))), yardAngles,
    startIndex: board.startIndex, safe: board.safeTrackIndices, positionToCell,
    yardChip: (color) => {
      const p = yardCenters[color] ?? { x: C, y: C };
      const length = Math.hypot(p.x - C, p.y - C) || 1;
      const ux = (p.x - C) / length;
      const uy = (p.y - C) / length;
      const labelOffset = count === 5 ? 2.55 : 2.45;
      return { x: p.x - 1.55 + ux * labelOffset, y: p.y - .42 + uy * labelOffset, width: 3.1 };
    },
  };
}
