"use client"

import { useGrid, type Speed } from "@/contexts/grid-context"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ALGORITHM_DETAILS } from "@/lib/algorithm-details"
import { ALGORITHMS, type Algorithm } from "@/lib/pathfinding"

const SPEEDS: { value: Speed; label: string }[] = [
  { value: "slow", label: "Slow" },
  { value: "normal", label: "Normal" },
  { value: "fast", label: "Fast" },
]

const selectStyles = "bg-gray-700 border-gray-600 text-white"

export function ControlPanel() {
  const {
    selectedAlgorithm,
    setSelectedAlgorithm,
    speed,
    setSpeed,
    isVisualizing,
    clearBoard,
    clearPath,
    generateMaze,
    visualize,
  } = useGrid()

  return (
    <div className="rounded-lg bg-gray-800 p-4 sm:p-6">
      <div className="flex flex-wrap items-center gap-3">
        <Select
          value={selectedAlgorithm}
          onValueChange={(value) => setSelectedAlgorithm(value as Algorithm)}
          disabled={isVisualizing}
        >
          <SelectTrigger aria-label="Algorithm" className={`w-52 ${selectStyles}`}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent className={selectStyles}>
            {ALGORITHMS.map((algorithm) => (
              <SelectItem key={algorithm} value={algorithm}>
                {ALGORITHM_DETAILS[algorithm].name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={speed} onValueChange={(value) => setSpeed(value as Speed)} disabled={isVisualizing}>
          <SelectTrigger aria-label="Speed" className={`w-28 ${selectStyles}`}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent className={selectStyles}>
            {SPEEDS.map(({ value, label }) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Button onClick={visualize} disabled={isVisualizing} className="bg-green-700 text-white hover:bg-green-800">
          {isVisualizing ? "Visualizing…" : "Visualize"}
        </Button>
        <Button onClick={generateMaze} disabled={isVisualizing} className="bg-purple-600 text-white hover:bg-purple-700">
          Generate maze
        </Button>
        <Button onClick={clearPath} disabled={isVisualizing} className="bg-blue-600 text-white hover:bg-blue-700">
          Clear path
        </Button>
        <Button onClick={clearBoard} disabled={isVisualizing} className="bg-blue-600 text-white hover:bg-blue-700">
          Clear board
        </Button>
      </div>
      <p className="mt-4 text-sm text-gray-300">
        <span className="phone:hidden">Drag on empty cells to draw walls and on walls to erase them. </span>
        Drag the green or red cell to move the start or end.
      </p>
    </div>
  )
}
