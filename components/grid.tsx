"use client"

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react"
import { DEFAULT_START, GRID_COLS, GRID_ROWS, useGrid, type CellType } from "@/contexts/grid-context"
import { Cell } from "@/components/cell"
import { Button } from "@/components/ui/button"
import { arrowTarget, describeCell, refusal, type EditKey } from "@/lib/grid-keyboard"
import { cellsBetween, type Coordinate } from "@/lib/pathfinding"
import { cn } from "@/lib/utils"

interface Drag {
  pointerId: number
  /** "tap" changes one wall when the finger lifts, so a swipe can still scroll. */
  kind: "start" | "end" | "draw" | "erase" | "tap"
  /** The cell a tap began on. Otherwise null until the pointer moves, and again after it leaves the grid. */
  last: Coordinate | null
}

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
  const [touchDraws, setTouchDraws] = useState(false)
  const [cursor, setCursor] = useState(DEFAULT_START)
  const [focused, setFocused] = useState(false)
  const [refused, setRefused] = useState<string | null>(null)
  const cursorBox = useRef<HTMLDivElement>(null)
  const cursorType = grid[cursor.row][cursor.col]

  // A run can start from the keyboard while a pointer is still held down.
  useEffect(() => {
    if (isVisualizing) drag.current = null
  }, [isVisualizing])

  // Does nothing while the cursor is hidden, so using a pointer never scrolls the grid.
  useEffect(() => {
    cursorBox.current?.scrollIntoView({ block: "nearest", inline: "nearest" })
  }, [cursor, focused])

  const moveCursor = ({ row, col }: Coordinate) => {
    setCursor({ row, col })
    setRefused(null)
  }

  const apply = (current: Drag, cell: Coordinate) => {
    if (current.kind === "start" || current.kind === "end") moveEndpoint(current.kind, cell)
    else for (const crossed of cellsBetween(current.last ?? cell, cell)) setWall(crossed, current.kind === "draw")
    current.last = cell
  }

  const handleDown = (event: PointerEvent<HTMLDivElement>) => {
    // A second finger must not take over the first one's stroke.
    if (drag.current && drag.current.pointerId !== event.pointerId) return
    const cell = cellAt(event)
    if (!cell || isVisualizing || event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    moveCursor(cell)

    const { type } = cell
    const wallKind = type === "wall" ? "erase" : "draw"
    // The CSS decides when a finger or pen scrolls, so ask it rather than repeat the breakpoint here.
    const swipeScrolls = event.pointerType !== "mouse" && getComputedStyle(event.currentTarget).touchAction !== "none"
    const kind = type === "start" || type === "end" ? type : swipeScrolls ? "tap" : wallKind
    drag.current = { pointerId: event.pointerId, kind, last: kind === "tap" ? cell : null }
    if (kind === wallKind) apply(drag.current, cell)
  }

  const handleMove = (event: PointerEvent<HTMLDivElement>) => {
    const current = drag.current
    if (current?.pointerId !== event.pointerId || current.kind === "tap") return
    const cell = cellAt(event)
    if (cell) apply(current, cell)
    else current.last = null
  }

  const handleUp = (event: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.pointerId !== event.pointerId) return
    const { kind, last } = drag.current
    const cell = kind === "tap" && cellAt(event)
    // A finger that slid on to another cell didn't mean to tap it.
    if (cell && cell.row === last?.row && cell.col === last.col) setWall(cell, cell.type !== "wall")
    drag.current = null
  }

  const handleCancel = (event: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.pointerId === event.pointerId) drag.current = null
  }

  const edit = (key: EditKey) => {
    const problem = isVisualizing ? "Wait for the run to finish" : refusal(key, cursorType)
    setRefused(problem)
    if (problem) return
    if (key === " ") setWall(cursor, cursorType !== "wall")
    else moveEndpoint(key === "s" ? "start" : "end", cursor)
  }

  const handleKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const target = arrowTarget(event.key, cursor, GRID_ROWS, GRID_COLS)
    const key = event.key.toLowerCase()
    if (target) moveCursor(target)
    else if (key === " " || key === "s" || key === "e") {
      if (!event.repeat) edit(key)
    } else return
    event.preventDefault()
  }

  return (
    <div className="mx-auto max-w-5xl">
      {/* Sticky, so there is always a way back to scrolling when the grid fills the screen. */}
      <div className="sticky top-0 z-10 hidden items-center gap-3 bg-gray-900 py-2 text-sm text-gray-300 phone:flex">
        <Button size="sm" onClick={() => setTouchDraws(!touchDraws)} className="bg-blue-600 text-white hover:bg-blue-700">
          {touchDraws ? "Back to scrolling" : "Draw by dragging"}
        </Button>
        <p>{touchDraws ? "Drag to draw or erase walls." : "Swipe to scroll. Tap to add or remove a wall."}</p>
      </div>
      {/* On phones and below `md` the cells stay 24px wide, big enough to touch, and the grid scrolls sideways in this box. */}
      <div className="overflow-x-auto rounded border-2 border-gray-600 bg-gray-800 p-1 has-[:focus-visible]:border-white sm:p-2">
        <div
          role="application"
          aria-label={`Pathfinding grid, ${GRID_ROWS} rows by ${GRID_COLS} columns`}
          aria-describedby="grid-keys"
          tabIndex={0}
          className={cn(
            "group relative grid min-w-[1200px] bg-gray-200 touch-none select-none outline-none md:min-w-0 phone:!min-w-[1200px]",
            !touchDraws && "phone:touch-manipulation",
          )}
          style={{ gridTemplateColumns: `repeat(${GRID_COLS}, minmax(0, 1fr))` }}
          onPointerDown={handleDown}
          onPointerMove={handleMove}
          onPointerUp={handleUp}
          onPointerCancel={handleCancel}
          onKeyDown={handleKey}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        >
          {grid.map((line, row) => line.map((type, col) => <Cell key={`${row}-${col}`} type={type} row={row} col={col} />))}
          <div
            ref={cursorBox}
            className="pointer-events-none absolute hidden scroll-m-6 phone:scroll-mt-20 outline outline-[3px] outline-purple-600 ring-2 ring-inset ring-white group-focus-visible:block"
            style={{
              top: `${(cursor.row / GRID_ROWS) * 100}%`,
              left: `${(cursor.col / GRID_COLS) * 100}%`,
              width: `${100 / GRID_COLS}%`,
              height: `${100 / GRID_ROWS}%`,
            }}
          />
        </div>
      </div>
      <p id="grid-keys" className="mt-2 text-sm text-gray-300">
        Keyboard: arrow keys move around the grid, Space adds or removes a wall, S and E place the start and end.
      </p>
      <p className="sr-only" aria-live="polite">
        {focused && (refused ?? describeCell(cursor, cursorType))}
      </p>
    </div>
  )
}
