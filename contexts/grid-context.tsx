"use client"

import type React from "react"
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react"
import {
  findPath,
  generateMaze as carveMaze,
  type Algorithm,
  type Coordinate,
  type PathfindingResult,
} from "@/lib/pathfinding"

export type CellType = "empty" | "wall" | "start" | "end" | "visited" | "path"
export type Speed = "slow" | "normal" | "fast"

export interface RunSummary {
  algorithm: Algorithm
  visited: number
  /** Moves from start to end, or null when there is no route. */
  steps: number | null
}

export interface GridContextType {
  grid: CellType[][]
  selectedAlgorithm: Algorithm
  speed: Speed
  isVisualizing: boolean
  summary: RunSummary | null
  setSelectedAlgorithm: (algorithm: Algorithm) => void
  setSpeed: (speed: Speed) => void
  setWall: (cell: Coordinate, isWall: boolean) => void
  moveEndpoint: (which: "start" | "end", to: Coordinate) => void
  clearBoard: () => void
  clearPath: () => void
  generateMaze: () => void
  visualize: () => Promise<void>
}

const GridContext = createContext<GridContextType | undefined>(undefined)

export const GRID_ROWS = 25
export const GRID_COLS = 50

const MS_PER_CELL: Record<Speed, number> = { slow: 40, normal: 10, fast: 2 }

const emptyWalls = () => Array.from({ length: GRID_ROWS }, () => Array<boolean>(GRID_COLS).fill(false))
const isAt = (a: Coordinate, row: number, col: number) => a.row === row && a.col === col

async function requestPath(
  grid: string[][],
  start: Coordinate,
  end: Coordinate,
  algorithm: Algorithm,
): Promise<PathfindingResult> {
  try {
    const response = await fetch("/api/pathfind", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ grid, start, end, algorithm }),
    })
    if (response.ok) return await response.json()
  } catch {
    // Offline or API down: the same solver runs in the browser.
  }
  return findPath(grid, start, end, algorithm)
}

export function GridProvider({ children }: { children: React.ReactNode }) {
  const [walls, setWalls] = useState(emptyWalls)
  const [start, setStart] = useState<Coordinate>({ row: 12, col: 10 })
  const [end, setEnd] = useState<Coordinate>({ row: 12, col: 39 })
  const [selectedAlgorithm, setSelectedAlgorithm] = useState<Algorithm>("dijkstra")
  const [speed, setSpeed] = useState<Speed>("normal")
  const [isVisualizing, setIsVisualizing] = useState(false)
  const [result, setResult] = useState<PathfindingResult | null>(null)
  const [shown, setShown] = useState(0)
  const [summary, setSummary] = useState<RunSummary | null>(null)
  const frame = useRef(0)

  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  const clearPath = useCallback(() => {
    setResult(null)
    setShown(0)
    setSummary(null)
  }, [])

  const clearBoard = useCallback(() => {
    clearPath()
    setWalls(emptyWalls())
  }, [clearPath])

  const setWall = useCallback(
    ({ row, col }: Coordinate, isWall: boolean) => {
      if (isAt(start, row, col) || isAt(end, row, col) || walls[row][col] === isWall) return
      clearPath()
      setWalls((previous) => previous.map((line, r) => (r === row ? line.map((was, c) => (c === col ? isWall : was)) : line)))
    },
    [start, end, walls, clearPath],
  )

  const moveEndpoint = useCallback(
    (which: "start" | "end", to: Coordinate) => {
      const other = which === "start" ? end : start
      if (walls[to.row][to.col] || isAt(other, to.row, to.col)) return
      clearPath()
      if (which === "start") setStart(to)
      else setEnd(to)
    },
    [start, end, walls, clearPath],
  )

  const generateMaze = useCallback(() => {
    clearPath()
    setWalls(carveMaze(GRID_ROWS, GRID_COLS, start, end))
  }, [start, end, clearPath])

  const visualize = useCallback(async () => {
    if (isVisualizing) return
    setIsVisualizing(true)
    clearPath()

    const cells = walls.map((line) => line.map((isWall) => (isWall ? "wall" : "empty")))
    const found = await requestPath(cells, start, end, selectedAlgorithm)
    const total = found.visitedNodes.length + found.path.length
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    setResult(found)

    const finish = () => {
      setShown(total)
      setSummary({
        algorithm: selectedAlgorithm,
        visited: found.visitedNodes.length,
        steps: found.success ? found.path.length - 1 : null,
      })
      setIsVisualizing(false)
    }
    if (reduceMotion) return finish()

    const began = performance.now()
    const tick = (now: number) => {
      // A frame's timestamp can be slightly earlier than `began`.
      const count = Math.max(0, Math.floor((now - began) / MS_PER_CELL[speed]))
      if (count >= total) return finish()
      setShown(count)
      frame.current = requestAnimationFrame(tick)
    }
    frame.current = requestAnimationFrame(tick)
  }, [isVisualizing, walls, start, end, selectedAlgorithm, speed, clearPath])

  const grid = useMemo(() => {
    const cells = walls.map((line) => line.map<CellType>((isWall) => (isWall ? "wall" : "empty")))
    if (result) {
      const { visitedNodes, path } = result
      for (const { row, col } of visitedNodes.slice(0, shown)) cells[row][col] = "visited"
      for (const { row, col } of path.slice(0, Math.max(0, shown - visitedNodes.length))) cells[row][col] = "path"
    }
    cells[start.row][start.col] = "start"
    cells[end.row][end.col] = "end"
    return cells
  }, [walls, result, shown, start, end])

  const value: GridContextType = {
    grid,
    selectedAlgorithm,
    speed,
    isVisualizing,
    summary,
    setSelectedAlgorithm,
    setSpeed,
    setWall,
    moveEndpoint,
    clearBoard,
    clearPath,
    generateMaze,
    visualize,
  }

  return <GridContext.Provider value={value}>{children}</GridContext.Provider>
}

export function useGrid() {
  const context = useContext(GridContext)
  if (context === undefined) throw new Error("useGrid must be used within a GridProvider")
  return context
}
