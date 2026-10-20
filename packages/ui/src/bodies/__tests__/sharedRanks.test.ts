import { describe, expect, it } from "vitest"
import { sharedRanks } from "../leaderboardRanks"

describe("sharedRanks", () => {
  it("gives equal hours the same rank and skips ahead after a tie", () => {
    const entries = [
      { rank: 1, hours: 3 },
      { rank: 2, hours: 3 },
      { rank: 3, hours: 2.5 },
      { rank: 4, hours: 1 },
      { rank: 5, hours: 1 },
      { rank: 6, hours: 1 },
    ]
    expect(sharedRanks(entries)).toEqual([1, 1, 3, 4, 4, 4])
  })

  it("keeps the server's rank when nothing ties", () => {
    expect(sharedRanks([{ rank: 1, hours: 5 }, { rank: 2, hours: 4 }])).toEqual([1, 2])
  })
})
