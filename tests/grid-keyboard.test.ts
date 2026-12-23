import { describe, expect, it } from "vitest"
import { arrowTarget, describeCell, refusal } from "@/lib/grid-keyboard"

describe("arrowTarget", () => {
  it.each([
    ["ArrowUp", { row: 0, col: 1 }],
    ["ArrowDown", { row: 2, col: 1 }],
    ["ArrowLeft", { row: 1, col: 0 }],
    ["ArrowRight", { row: 1, col: 2 }],
  ])("moves one cell with %s", (key, expected) => {
    expect(arrowTarget(key, { row: 1, col: 1 }, 3, 3)).toEqual(expected)
  })

  it.each([
    ["ArrowUp", { row: 0, col: 0 }],
    ["ArrowLeft", { row: 0, col: 0 }],
    ["ArrowDown", { row: 2, col: 4 }],
    ["ArrowRight", { row: 2, col: 4 }],
  ])("stops at the edge with %s", (key, corner) => {
    expect(arrowTarget(key, corner, 3, 5)).toEqual(corner)
  })

  it("ignores other keys", () => {
    expect(arrowTarget("Tab", { row: 1, col: 1 }, 3, 3)).toBeNull()
  })
})

it("describes a cell counting from one", () => {
  expect(describeCell({ row: 12, col: 10 }, "start")).toBe("Row 13, column 11, start")
})

describe("refusal", () => {
  it("allows walls and endpoints on open cells", () => {
    for (const key of [" ", "s", "e"] as const) {
      for (const type of ["empty", "visited", "path"] as const) expect(refusal(key, type)).toBeNull()
    }
    expect(refusal(" ", "wall")).toBeNull()
  })

  it("keeps walls and endpoints on different cells", () => {
    for (const [key, type] of [[" ", "start"], [" ", "end"], ["s", "wall"], ["e", "wall"], ["s", "end"], ["e", "start"]] as const) {
      expect(refusal(key, type)).toBeTruthy()
    }
  })

  it("does nothing when the start or end is already there", () => {
    expect(refusal("s", "start")).toBe("The start is already here")
    expect(refusal("e", "end")).toBe("The end is already here")
  })
})
