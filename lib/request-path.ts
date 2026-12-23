import { findPath, type Algorithm, type Coordinate, type PathfindingResult } from "@/lib/pathfinding"

// Longer than the 5 seconds the API route itself waits for the Java service.
const TIMEOUT_MS = 8_000

export async function requestPath(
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
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (response.ok) return await response.json()
  } catch {
    // Offline, or the API is down or too slow: the same solver runs in the browser.
  }
  return findPath(grid, start, end, algorithm)
}
