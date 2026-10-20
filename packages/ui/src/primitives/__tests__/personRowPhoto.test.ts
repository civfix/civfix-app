import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const ROW = readFileSync(new URL("../PersonRow.tsx", import.meta.url), "utf8")

// A person's photo is the same in every list as on their profile; the gradient disc is only the fallback
// when the DTO carries no avatarUrl (consistency review M5: the lists' DTOs arrive without it).
describe("PersonRow draws the person's photo", () => {
  it("passes the DTO's avatarUrl to Avatar as its photo, falling back to the gradient only when absent", () => {
    expect(ROW).toContain("photoUrl={person.avatarUrl ?? null}")
    expect(ROW).toMatch(/avatarUrl\?: string \| null/)
  })
})
