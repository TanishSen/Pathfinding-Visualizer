import { memo } from "react"
import type { CellType } from "@/contexts/grid-context"
import { cn } from "@/lib/utils"

const STYLES: Record<CellType, string> = {
  empty: "bg-white hover:bg-gray-200",
  wall: "bg-gray-900",
  start: "bg-green-500 cursor-grab",
  end: "bg-red-500 cursor-grab",
  visited: "bg-blue-400",
  path: "bg-yellow-400",
}

interface CellProps {
  type: CellType
  row: number
  col: number
}

export const Cell = memo(function Cell({ type, row, col }: CellProps) {
  return (
    <div
      data-row={row}
      data-col={col}
      data-type={type}
      className={cn("aspect-square cursor-pointer border-b border-r border-gray-300/60", STYLES[type])}
    />
  )
})
