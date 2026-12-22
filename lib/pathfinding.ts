export const ALGORITHMS = ["dijkstra", "astar", "bfs", "dfs"] as const

export type Algorithm = (typeof ALGORITHMS)[number]

export interface Coordinate {
  row: number
  col: number
}

export interface PathfindingResult {
  /** Cells in the order the algorithm expanded them. Drives the animation. */
  visitedNodes: Coordinate[]
  /** Start to end inclusive, or empty when the end is unreachable. */
  path: Coordinate[]
  success: boolean
}

/** Any value other than "wall" is walkable. */
export type CellGrid = readonly (readonly string[])[]

const DIRECTIONS = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
] as const

const same = (a: Coordinate, b: Coordinate) => a.row === b.row && a.col === b.col

const manhattan = (a: Coordinate, b: Coordinate) => Math.abs(a.row - b.row) + Math.abs(a.col - b.col)

export const isWall = (grid: CellGrid, { row, col }: Coordinate) => grid[row][col] === "wall"

const inBounds = (grid: CellGrid, { row, col }: Coordinate) =>
  row >= 0 && row < grid.length && col >= 0 && col < grid[row].length

function neighbours(grid: CellGrid, { row, col }: Coordinate): Coordinate[] {
  return DIRECTIONS.map(([dr, dc]) => ({ row: row + dr, col: col + dc })).filter(
    (cell) => inBounds(grid, cell) && !isWall(grid, cell),
  )
}

/** Binary min-heap. Equal priorities come out in insertion order, so runs are repeatable. */
class PriorityQueue<T> {
  private heap: { value: T; priority: number; order: number }[] = []
  private inserted = 0

  get size() {
    return this.heap.length
  }

  push(value: T, priority: number) {
    this.heap.push({ value, priority, order: this.inserted++ })
    let i = this.heap.length - 1
    while (i > 0) {
      const parent = (i - 1) >> 1
      if (!this.before(i, parent)) break
      this.swap(i, parent)
      i = parent
    }
  }

  pop(): T | undefined {
    if (this.heap.length === 0) return undefined
    this.swap(0, this.heap.length - 1)
    const { value } = this.heap.pop()!
    let i = 0
    for (;;) {
      const left = 2 * i + 1
      const right = left + 1
      let next = i
      if (left < this.heap.length && this.before(left, next)) next = left
      if (right < this.heap.length && this.before(right, next)) next = right
      if (next === i) break
      this.swap(i, next)
      i = next
    }
    return value
  }

  private before(a: number, b: number) {
    const x = this.heap[a]
    const y = this.heap[b]
    return x.priority < y.priority || (x.priority === y.priority && x.order < y.order)
  }

  private swap(a: number, b: number) {
    ;[this.heap[a], this.heap[b]] = [this.heap[b], this.heap[a]]
  }
}

function tracePath(parents: Map<string, Coordinate>, end: Coordinate, key: (c: Coordinate) => string): Coordinate[] {
  const path = [end]
  for (let cell = parents.get(key(end)); cell; cell = parents.get(key(cell))) path.unshift(cell)
  return path
}

const keyOf = ({ row, col }: Coordinate) => `${row},${col}`

function breadthFirst(grid: CellGrid, start: Coordinate, end: Coordinate): PathfindingResult {
  const visitedNodes: Coordinate[] = []
  const parents = new Map<string, Coordinate>()
  const seen = new Set([keyOf(start)])
  const queue = [start]

  for (let head = 0; head < queue.length; head++) {
    const current = queue[head]
    visitedNodes.push(current)
    if (same(current, end)) return { visitedNodes, path: tracePath(parents, current, keyOf), success: true }

    for (const next of neighbours(grid, current)) {
      if (seen.has(keyOf(next))) continue
      seen.add(keyOf(next))
      parents.set(keyOf(next), current)
      queue.push(next)
    }
  }
  return { visitedNodes, path: [], success: false }
}

function depthFirst(grid: CellGrid, start: Coordinate, end: Coordinate): PathfindingResult {
  const visitedNodes: Coordinate[] = []
  const parents = new Map<string, Coordinate>()
  const visited = new Set<string>()
  const stack: { cell: Coordinate; from?: Coordinate }[] = [{ cell: start }]

  while (stack.length > 0) {
    const { cell, from } = stack.pop()!
    if (visited.has(keyOf(cell))) continue
    visited.add(keyOf(cell))
    if (from) parents.set(keyOf(cell), from)
    visitedNodes.push(cell)
    if (same(cell, end)) return { visitedNodes, path: tracePath(parents, cell, keyOf), success: true }

    // Reversed so the first direction is explored first.
    for (const next of neighbours(grid, cell).reverse()) {
      if (!visited.has(keyOf(next))) stack.push({ cell: next, from: cell })
    }
  }
  return { visitedNodes, path: [], success: false }
}

/** Dijkstra when the heuristic is zero, A* when it estimates the remaining distance. */
function bestFirst(
  grid: CellGrid,
  start: Coordinate,
  end: Coordinate,
  heuristic: (cell: Coordinate) => number,
): PathfindingResult {
  const visitedNodes: Coordinate[] = []
  const parents = new Map<string, Coordinate>()
  const distance = new Map([[keyOf(start), 0]])
  const settled = new Set<string>()
  const queue = new PriorityQueue<Coordinate>()
  queue.push(start, heuristic(start))

  while (queue.size > 0) {
    const current = queue.pop()!
    const currentKey = keyOf(current)
    if (settled.has(currentKey)) continue
    settled.add(currentKey)
    visitedNodes.push(current)
    if (same(current, end)) return { visitedNodes, path: tracePath(parents, current, keyOf), success: true }

    const candidate = distance.get(currentKey)! + 1
    for (const next of neighbours(grid, current)) {
      const nextKey = keyOf(next)
      if (settled.has(nextKey) || candidate >= (distance.get(nextKey) ?? Infinity)) continue
      distance.set(nextKey, candidate)
      parents.set(nextKey, current)
      queue.push(next, candidate + heuristic(next))
    }
  }
  return { visitedNodes, path: [], success: false }
}

export function findPath(
  grid: CellGrid,
  start: Coordinate,
  end: Coordinate,
  algorithm: Algorithm,
): PathfindingResult {
  if (isWall(grid, start) || isWall(grid, end)) return { visitedNodes: [], path: [], success: false }

  switch (algorithm) {
    case "bfs":
      return breadthFirst(grid, start, end)
    case "dfs":
      return depthFirst(grid, start, end)
    case "dijkstra":
      return bestFirst(grid, start, end, () => 0)
    case "astar":
      return bestFirst(grid, start, end, (cell) => manhattan(cell, end))
  }
}

/**
 * Randomised Prim's maze, returned as a wall mask. It is carved outwards from the
 * start and then joined to the end, so there is always a route between the two.
 */
export function generateMaze(
  rows: number,
  cols: number,
  start: Coordinate,
  end: Coordinate,
  random: () => number = Math.random,
): boolean[][] {
  const walls = Array.from({ length: rows }, () => Array<boolean>(cols).fill(true))
  const fits = ({ row, col }: Coordinate) => row >= 0 && row < rows && col >= 0 && col < cols
  const step = ({ row, col }: Coordinate, size: number) =>
    DIRECTIONS.map(([dr, dc]) => ({ row: row + dr * size, col: col + dc * size })).filter(fits)
  const isOpen = ({ row, col }: Coordinate) => !walls[row][col]
  const open = ({ row, col }: Coordinate) => {
    walls[row][col] = false
  }

  open(start)
  const frontier = step(start, 2)
  while (frontier.length > 0) {
    const [cell] = frontier.splice(Math.floor(random() * frontier.length), 1)
    if (isOpen(cell)) continue
    const carved = step(cell, 2).filter(isOpen)
    const from = carved[Math.floor(random() * carved.length)]
    open(cell)
    open({ row: (cell.row + from.row) / 2, col: (cell.col + from.col) / 2 })
    frontier.push(...step(cell, 2).filter((next) => !isOpen(next)))
  }

  // The end may sit on a wall between corridors: dig to the nearest open cell.
  if (!isOpen(end)) {
    const parents = new Map<string, Coordinate>()
    const seen = new Set([keyOf(end)])
    const queue = [end]
    for (let head = 0; head < queue.length; head++) {
      const current = queue[head]
      if (isOpen(current)) {
        tracePath(parents, current, keyOf).forEach(open)
        break
      }
      for (const next of step(current, 1)) {
        if (seen.has(keyOf(next))) continue
        seen.add(keyOf(next))
        parents.set(keyOf(next), current)
        queue.push(next)
      }
    }
  }
  return walls
}

/** Cells on the straight line between two points, so a fast drag leaves no gaps. */
export function cellsBetween(from: Coordinate, to: Coordinate): Coordinate[] {
  const steps = Math.max(Math.abs(to.row - from.row), Math.abs(to.col - from.col))
  if (steps === 0) return [to]
  return Array.from({ length: steps + 1 }, (_, i) => ({
    row: Math.round(from.row + ((to.row - from.row) * i) / steps),
    col: Math.round(from.col + ((to.col - from.col) * i) / steps),
  }))
}
