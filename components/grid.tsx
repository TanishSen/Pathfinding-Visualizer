"use client"

import { useRef, type PointerEvent } from "react"
import { useGrid, type CellType } from "@/contexts/grid-context"
import { Cell } from "@/components/cell"
import { cellsBetween, type Coordinate } from "@/lib/pathfinding"

type Drag = "start" | "end" | "draw" | "erase"

/** Reads the cell under the pointer. Works for touch, where the event target never changes. */
function cellAt(event: PointerEvent): (Coordinate & { type: CellType }) | null {
  const element = document.elementFromPoint(event.clientX, event.clientY)
  if (!(element instanceof HTMLElement) || element.dataset.row === undefined) return null
  return {
    row: Number(element.dataset.row),
    col: Number(element.dataset.col),
    type: element.dataset.type as CellType,
  }
}

export function Grid() {
  const { grid, isVisualizing, setWall, moveEndpoint } = useGrid()
  const drag = useRef<Drag | null>(null)
  const last = useRef<Coordinate | null>(null)

  const apply = (cell: Coordinate) => {
    if (drag.current === "start" || drag.current === "end") moveEndpoint(drag.current, cell)
    else if (drag.current) {
      for (const crossed of cellsBetween(last.current ?? cell, cell)) setWall(crossed, drag.current === "draw")
    }
    last.current = cell
  }

  const handleDown = (event: PointerEvent<HTMLDivElement>) => {
    const cell = cellAt(event)
    if (!cell || isVisualizing || event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    if (cell.type === "start" || cell.type === "end") drag.current = cell.type
    else {
      drag.current = cell.type === "wall" ? "erase" : "draw"
      apply(cell)
    }
  }

  const handleMove = (event: PointerEvent<HTMLDivElement>) => {
    const cell = drag.current && cellAt(event)
    if (cell) apply(cell)
  }

  const stop = () => {
    drag.current = null
    last.current = null
  }

  return (
    <div className="mx-auto max-w-5xl rounded border-2 border-gray-600 bg-gray-800 p-1 sm:p-2">
      <div
        role="img"
        aria-label="Pathfinding grid. Drag to draw walls, or drag the green and red cells to move the start and end."
        className="grid touch-none select-none"
        style={{ gridTemplateColumns: `repeat(${grid[0].length}, minmax(0, 1fr))` }}
        onPointerDown={handleDown}
        onPointerMove={handleMove}
        onPointerUp={stop}
        onPointerCancel={stop}
      >
        {grid.map((line, row) => line.map((type, col) => <Cell key={`${row}-${col}`} type={type} row={row} col={col} />))}
      </div>
    </div>
  )
}
