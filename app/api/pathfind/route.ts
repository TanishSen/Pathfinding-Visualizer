import { NextResponse, type NextRequest } from "next/server"
import { ALGORITHMS, findPath, isWall, type Algorithm, type Coordinate } from "@/lib/pathfinding"

const MAX_CELLS = 10_000

interface PathfindRequest {
  grid: string[][]
  start: Coordinate
  end: Coordinate
  algorithm: Algorithm
}

/** Returns a message describing the first problem, or null when the request is usable. */
function validate(body: Partial<PathfindRequest> | null): string | null {
  if (!body?.grid || !body.start || !body.end || !body.algorithm) {
    return "grid, start, end and algorithm are required"
  }
  const { grid, start, end, algorithm } = body
  if (!ALGORITHMS.includes(algorithm)) return `algorithm must be one of: ${ALGORITHMS.join(", ")}`

  const cols = Array.isArray(grid) && Array.isArray(grid[0]) ? grid[0].length : 0
  if (cols === 0 || !grid.every((row) => Array.isArray(row) && row.length === cols)) {
    return "grid must be a non-empty rectangle"
  }
  if (grid.length * cols > MAX_CELLS) return `grid is limited to ${MAX_CELLS} cells`
  if (!grid.flat().every((cell) => typeof cell === "string")) return "every grid cell must be a string"

  const inside = ({ row, col }: Coordinate) =>
    Number.isInteger(row) && Number.isInteger(col) && row >= 0 && row < grid.length && col >= 0 && col < cols
  if (!inside(start) || !inside(end)) return "start and end must be inside the grid"
  if (isWall(grid, start) || isWall(grid, end)) return "start and end must not be walls"
  return null
}

/** Uses the Spring Boot service when one is configured. Null means "compute it here instead". */
async function askBackend(baseUrl: string, body: PathfindRequest) {
  try {
    const response = await fetch(new URL("/api/pathfind", baseUrl), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(5_000),
    })
    return response.ok ? await response.json() : null
  } catch (error) {
    console.warn("Pathfinding backend unavailable, using the built-in solver", error)
    return null
  }
}

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as PathfindRequest | null
  const problem = validate(body)
  if (problem) return NextResponse.json({ error: problem }, { status: 400 })

  const { grid, start, end, algorithm } = body!
  const backend = process.env.PATHFINDING_API_URL
  const result = (backend && (await askBackend(backend, body!))) || findPath(grid, start, end, algorithm)
  return NextResponse.json(result)
}
