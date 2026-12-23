import type { CellType } from "@/contexts/grid-context"
import type { Coordinate } from "@/lib/pathfinding"

/** Space toggles a wall, S and E place the start and end. */
export type EditKey = " " | "s" | "e"

const ARROWS: Record<string, readonly [number, number]> = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
}

const CELL_LABELS: Record<CellType, string> = {
  empty: "empty",
  wall: "wall",
  start: "start",
  end: "end",
  visited: "visited",
  path: "on the path",
}

const clamp = (value: number, size: number) => Math.min(Math.max(value, 0), size - 1)

/** The cell an arrow key moves to, stopping at the edges, or null for any other key. */
export function arrowTarget(key: string, { row, col }: Coordinate, rows: number, cols: number): Coordinate | null {
  const step = ARROWS[key]
  return step ? { row: clamp(row + step[0], rows), col: clamp(col + step[1], cols) } : null
}

export const describeCell = ({ row, col }: Coordinate, type: CellType) =>
  `Row ${row + 1}, column ${col + 1}, ${CELL_LABELS[type]}`

/** Why an edit can't be made on this kind of cell, or null when it can. */
export function refusal(key: EditKey, type: CellType): string | null {
  if (key === " ") return type === "start" || type === "end" ? `The ${type} can't be a wall` : null
  if (type === "wall") return "Remove this wall first"
  const [moving, other] = key === "s" ? ["start", "end"] : ["end", "start"]
  if (type === other) return "The start and end need different cells"
  if (type === moving) return `The ${moving} is already here`
  return null
}
