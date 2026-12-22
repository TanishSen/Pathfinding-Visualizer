import { NextRequest } from "next/server"
import { afterEach, expect, it, vi } from "vitest"
import { POST } from "@/app/api/pathfind/route"

const valid = {
  grid: [
    ["empty", "wall"],
    ["empty", "empty"],
  ],
  start: { row: 0, col: 0 },
  end: { row: 1, col: 1 },
  algorithm: "dijkstra",
}

const post = (body: unknown) =>
  POST(
    new NextRequest("http://test/api/pathfind", {
      method: "POST",
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  )

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

it("solves the grid without a backend", async () => {
  const response = await post(valid)
  expect(response.status).toBe(200)
  expect((await response.json()).path).toEqual([
    { row: 0, col: 0 },
    { row: 1, col: 0 },
    { row: 1, col: 1 },
  ])
})

it.each([
  ["malformed JSON", "{"],
  ["a missing field", { ...valid, end: undefined }],
  ["an unknown algorithm", { ...valid, algorithm: "greedy" }],
  ["an empty grid", { ...valid, grid: [] }],
  ["a ragged grid", { ...valid, grid: [["empty"], ["empty", "empty"]] }],
  ["a start outside the grid", { ...valid, start: { row: 9, col: 0 } }],
  ["a start on a wall", { ...valid, start: { row: 0, col: 1 } }],
  ["an end on a wall", { ...valid, end: { row: 0, col: 1 } }],
  ["a null cell", { ...valid, grid: [["empty", null], ["empty", "empty"]] }],
  ["a number cell", { ...valid, grid: [["empty", "wall"], [0, "empty"]] }],
  ["an oversized grid", { ...valid, grid: Array(101).fill(Array(100).fill("empty")) }],
])("rejects %s", async (_, body) => {
  const response = await post(body)
  expect(response.status).toBe(400)
  expect((await response.json()).error).toBeTruthy()
})

it("uses the configured backend, and solves locally when it is down", async () => {
  vi.stubEnv("PATHFINDING_API_URL", "http://backend:8080")
  const answer = { visitedNodes: [], path: [], success: false }
  const fetchMock = vi.fn().mockResolvedValueOnce(Response.json(answer)).mockRejectedValueOnce(new Error("down"))
  vi.stubGlobal("fetch", fetchMock)
  vi.spyOn(console, "warn").mockImplementation(() => {})

  expect(await (await post(valid)).json()).toEqual(answer)
  expect(String(fetchMock.mock.calls[0][0])).toBe("http://backend:8080/api/pathfind")
  expect((await (await post(valid)).json()).success).toBe(true)
})
