import { afterEach, expect, it, vi } from "vitest"
import { requestPath } from "@/lib/request-path"

const solve = () => requestPath([["empty", "empty"]], { row: 0, col: 0 }, { row: 0, col: 1 }, "bfs")
const solvedLocally = { success: true, path: [{ row: 0, col: 0 }, { row: 0, col: 1 }] }

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it("uses the API's answer", async () => {
  const answer = { visitedNodes: [], path: [], success: false }
  vi.stubGlobal("fetch", async () => Response.json(answer))
  expect(await solve()).toEqual(answer)
})

it.each([
  ["fails", async () => Promise.reject(new TypeError("offline"))],
  ["returns an error", async () => new Response(null, { status: 500 })],
])("solves locally when the API %s", async (_, fetchMock) => {
  vi.stubGlobal("fetch", fetchMock)
  expect(await solve()).toMatchObject(solvedLocally)
})

it("solves locally when the API never answers", async () => {
  const timer = new AbortController()
  const timeout = vi.spyOn(AbortSignal, "timeout").mockReturnValue(timer.signal)
  vi.stubGlobal(
    "fetch",
    (_: string, { signal }: RequestInit) =>
      new Promise((_, reject) => signal!.addEventListener("abort", () => reject(signal!.reason))),
  )

  const result = solve()
  timer.abort()
  expect(await result).toMatchObject(solvedLocally)
  expect(timeout.mock.calls[0][0]).toBeLessThanOrEqual(10_000)
})
