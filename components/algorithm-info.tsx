"use client"

import { useGrid } from "@/contexts/grid-context"
import { ALGORITHM_DETAILS } from "@/lib/algorithm-details"

const LEGEND = [
  ["Start", "bg-green-500"],
  ["End", "bg-red-500"],
  ["Wall", "bg-gray-900 ring-1 ring-gray-500"],
  ["Visited", "bg-blue-400"],
  ["Path", "bg-yellow-400"],
]

export function AlgorithmInfo() {
  const { selectedAlgorithm, summary } = useGrid()
  const details = ALGORITHM_DETAILS[selectedAlgorithm]

  return (
    <section className="grid gap-6 rounded-lg bg-gray-800 p-4 text-gray-200 sm:p-6 md:grid-cols-2">
      <div>
        <h2 className="text-lg font-semibold text-white">{details.name}</h2>
        <p className="mt-1 text-sm">{details.description}</p>
        <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          <dt className="text-gray-400">Time</dt>
          <dd>{details.time}</dd>
          <dt className="text-gray-400">Space</dt>
          <dd>{details.space}</dd>
          <dt className="text-gray-400">Shortest path</dt>
          <dd>{details.shortest ? "Guaranteed" : "Not guaranteed"}</dd>
        </dl>
      </div>
      <div>
        <h2 className="text-lg font-semibold text-white">Last run</h2>
        <p className="mt-1 text-sm" role="status">
          {!summary
            ? "Press Visualize to see how many cells the search explores."
            : summary.steps === null
              ? `${ALGORITHM_DETAILS[summary.algorithm].name} explored ${summary.visited} cells and found no route.`
              : `${ALGORITHM_DETAILS[summary.algorithm].name} explored ${summary.visited} cells and found a route of ${summary.steps} steps.`}
        </p>
        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm">
          {LEGEND.map(([label, colour]) => (
            <li key={label} className="flex items-center gap-2">
              <span className={`h-3 w-3 rounded-sm ${colour}`} />
              {label}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
