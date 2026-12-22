import type { Algorithm } from "@/lib/pathfinding"

export const ALGORITHM_DETAILS: Record<
  Algorithm,
  { name: string; description: string; time: string; space: string; shortest: boolean }
> = {
  dijkstra: {
    name: "Dijkstra's algorithm",
    description: "Always expands the closest unsettled cell. Handles weighted graphs with non-negative weights.",
    time: "O((V + E) log V)",
    space: "O(V)",
    shortest: true,
  },
  astar: {
    name: "A* search",
    description: "Dijkstra plus an estimate of the distance left, here Manhattan distance, so it heads for the goal.",
    time: "O((V + E) log V)",
    space: "O(V)",
    shortest: true,
  },
  bfs: {
    name: "Breadth-first search",
    description: "Expands outwards one ring at a time, which finds the shortest route when every step costs the same.",
    time: "O(V + E)",
    space: "O(V)",
    shortest: true,
  },
  dfs: {
    name: "Depth-first search",
    description: "Follows one branch as far as it goes before backing up. It finds a route, rarely the shortest.",
    time: "O(V + E)",
    space: "O(V)",
    shortest: false,
  },
}
