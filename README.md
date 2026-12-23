# Pathfinding Visualizer

Watch Dijkstra, A*, breadth-first and depth-first search explore a grid, and compare how much work each one does to reach the same goal.

**[Try the live demo](https://pathfinding-visualizer-tanish.vercel.app)**

![A solved maze: explored cells in blue, the shortest route in yellow](docs/screenshot.jpg)

## Features

- Draw and erase walls by dragging, with a mouse or by touch
- Drag the start and end cells anywhere on the 25 × 50 grid
- Edit by keyboard: arrow keys move around the grid, Space adds or removes a wall, S and E place the start and end
- On phones the grid scrolls sideways: tap to change one wall, or switch to drawing by dragging
- Generate a random maze that always has a route
- Choose the animation speed; `prefers-reduced-motion` skips straight to the result
- See how many cells each run explored and how long the route is

## The algorithms

| Algorithm | Shortest path? | Time | Idea |
| --- | --- | --- | --- |
| Dijkstra | Yes | O((V + E) log V) | Always expand the closest unsettled cell |
| A* | Yes | O((V + E) log V) | Dijkstra plus the Manhattan distance to the goal |
| Breadth-first | Yes, when every step costs the same | O(V + E) | Expand outwards one ring at a time |
| Depth-first | No | O(V + E) | Follow one branch to its end, then back up |

Dijkstra and A* use a binary heap that breaks ties by insertion order, so the same grid always animates the same way. Mazes come from randomised Prim's algorithm.

## How it fits together

```
Browser ──POST /api/pathfind──► Next.js route ──► TypeScript solver (default)
                                       └────────► Spring Boot service (optional)
```

The solver is written twice: in TypeScript (`lib/pathfinding.ts`) and in Java (`backend/`). The live demo uses the TypeScript one. Set `PATHFINDING_API_URL` to send requests to the Java service instead. If that service is down, the route solves the grid itself, and if the route can't be reached or takes longer than 8 seconds, the browser does.

| Path | What it holds |
| --- | --- |
| `lib/pathfinding.ts` | Algorithms and maze generator, with no UI code |
| `contexts/grid-context.tsx` | Grid state and animation |
| `components/` | Grid, controls and run details |
| `app/api/pathfind/route.ts` | Validation and the choice of solver |
| `backend/` | Spring Boot 3 service, Java 17 |

## Run it

Needs Node.js 24.

```bash
npm install
npm run dev
```

To use the Java service as well (Java 17 and Maven):

```bash
cd backend && mvn spring-boot:run
```

```bash
PATHFINDING_API_URL=http://localhost:8080 npm run dev
```

## API

`POST /api/pathfind` takes the same body in both implementations:

```json
{
  "grid": [["empty", "wall"], ["empty", "empty"]],
  "start": { "row": 0, "col": 0 },
  "end": { "row": 1, "col": 1 },
  "algorithm": "astar"
}
```

`algorithm` is `dijkstra`, `astar`, `bfs` or `dfs`. The response lists `visitedNodes` in the order they were explored, the `path` from start to end, and `success`. Invalid input, including a start or end on a wall, returns 400.

## Tests

```bash
npm test
```

```bash
cd backend && mvn test
```

The TypeScript suite solves 200 seeded random mazes with all four algorithms and checks that every route is connected and that the three optimal algorithms agree on its length.

## Credits

Inspired by Clément Mihailescu's [Pathfinding Visualizer](https://github.com/clementmihailescu/Pathfinding-Visualizer).
