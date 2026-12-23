import { describe, expect, it } from "vitest"
import { ALGORITHMS, cellsBetween, findPath, generateMaze, type Coordinate } from "@/lib/pathfinding"

/** "#" is a wall, "S" the start and "E" the end. */
function parse(drawing: string) {
  let start!: Coordinate
  let end!: Coordinate
  const grid = drawing
    .trim()
    .split("\n")
    .map((line, row) =>
      [...line.trim()].map((char, col) => {
        if (char === "S") start = { row, col }
        if (char === "E") end = { row, col }
        return char === "#" ? "wall" : "empty"
      }),
    )
  return { grid, start, end }
}

function seeded(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }
}

function expectConnected(path: Coordinate[], grid: string[][], start: Coordinate, end: Coordinate) {
  expect(path[0]).toEqual(start)
  expect(path.at(-1)).toEqual(end)
  path.forEach(({ row, col }) => expect(grid[row][col]).not.toBe("wall"))
  for (let i = 1; i < path.length; i++) {
    expect(Math.abs(path[i].row - path[i - 1].row) + Math.abs(path[i].col - path[i - 1].col)).toBe(1)
  }
}

const detour = parse(`
  S.#..
  ..#..
  ..#.E
  .....
`)

describe.each(ALGORITHMS)("%s", (algorithm) => {
  it("returns a connected route around a wall", () => {
    const { grid, start, end } = detour
    const result = findPath(grid, start, end, algorithm)
    expect(result.success).toBe(true)
    expectConnected(result.path, grid, start, end)
  })

  it("reports failure when the end is walled off", () => {
    const { grid, start, end } = parse(`
      S.#E
      ..##
    `)
    const result = findPath(grid, start, end, algorithm)
    expect(result).toMatchObject({ success: false, path: [] })
    expect(result.visitedNodes).toHaveLength(4)
  })

  it.each([["#.."], ["..#"], ["#"]])("finds no route when an endpoint is a wall: %s", (row) => {
    const { grid } = parse(row)
    const end = { row: 0, col: row.length - 1 }
    expect(findPath(grid, { row: 0, col: 0 }, end, algorithm)).toEqual({ success: false, visitedNodes: [], path: [] })
  })

  it("handles a start that is already the end", () => {
    const here = { row: 0, col: 0 }
    expect(findPath([["empty"]], here, here, algorithm)).toEqual({
      success: true,
      visitedNodes: [here],
      path: [here],
    })
  })

  it("never visits a cell twice", () => {
    const { grid, start, end } = detour
    const keys = findPath(grid, start, end, algorithm).visitedNodes.map(({ row, col }) => `${row},${col}`)
    expect(new Set(keys).size).toBe(keys.length)
  })
})

describe("route length", () => {
  it("is shortest for Dijkstra, A* and BFS", () => {
    const { grid, start, end } = detour
    for (const algorithm of ["dijkstra", "astar", "bfs"] as const) {
      expect(findPath(grid, start, end, algorithm).path).toHaveLength(9)
    }
  })

  it("lets A* explore fewer cells than Dijkstra on an open grid", () => {
    const grid = Array.from({ length: 25 }, () => Array<string>(50).fill("empty"))
    const [start, end] = [
      { row: 12, col: 10 },
      { row: 12, col: 39 },
    ]
    const explored = (algorithm: "astar" | "dijkstra") => findPath(grid, start, end, algorithm).visitedNodes.length
    expect(explored("astar")).toBeLessThan(explored("dijkstra") / 4)
  })
})

describe("generateMaze", () => {
  it("always leaves a route, and the optimal algorithms agree on its length", () => {
    const random = seeded(7)
    const anywhere = () => ({ row: Math.floor(random() * 25), col: Math.floor(random() * 50) })
    for (let i = 0; i < 200; i++) {
      const [start, end] = [anywhere(), anywhere()]
      const grid = generateMaze(25, 50, start, end, random).map((line) => line.map((w) => (w ? "wall" : "empty")))
      const results = ALGORITHMS.map((algorithm) => findPath(grid, start, end, algorithm))
      results.forEach(({ path }) => expectConnected(path, grid, start, end))
      const [dijkstra, astar, bfs, dfs] = results.map(({ path }) => path.length)
      expect(astar).toBe(dijkstra)
      expect(bfs).toBe(dijkstra)
      expect(dfs).toBeGreaterThanOrEqual(dijkstra)
    }
  })
})

describe("cellsBetween", () => {
  it("covers every row and column of a drag", () => {
    expect(cellsBetween({ row: 0, col: 0 }, { row: 2, col: 4 })).toEqual([
      { row: 0, col: 0 },
      { row: 1, col: 1 },
      { row: 1, col: 2 },
      { row: 2, col: 3 },
      { row: 2, col: 4 },
    ])
  })

  it("returns a single cell when nothing moved", () => {
    expect(cellsBetween({ row: 3, col: 3 }, { row: 3, col: 3 })).toEqual([{ row: 3, col: 3 }])
  })
})
