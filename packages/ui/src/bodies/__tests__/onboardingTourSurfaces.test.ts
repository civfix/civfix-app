import { readFileSync } from "node:fs"
import { describe, it, expect, beforeEach } from "vitest"
import {
  getOnboardingTourPresenter,
  setOnboardingTourPresenter,
  useOnboardingTourPresenter,
} from "../onboardingTour"

const read = (rel: string): string => readFileSync(new URL(rel, import.meta.url), "utf8")

beforeEach(() => setOnboardingTourPresenter(null))

describe("the onboarding-tour presenter seam", () => {
  it("exports the setter, the plain reader and the subscribing hook", () => {
    expect(typeof setOnboardingTourPresenter).toBe("function")
    expect(typeof getOnboardingTourPresenter).toBe("function")
    expect(typeof useOnboardingTourPresenter).toBe("function")
  })

  it("starts unregistered, so a host that never registers keeps the row hidden", () => {
    expect(getOnboardingTourPresenter()).toBeNull()
  })

  it("hands back the exact function the host registered", () => {
    const present = () => {}
    setOnboardingTourPresenter(present)
    expect(getOnboardingTourPresenter()).toBe(present)
  })

  it("UNREGISTERS on null, so an unmounting host cannot leave a dead presenter behind", () => {
    setOnboardingTourPresenter(() => {})
    setOnboardingTourPresenter(null)
    expect(getOnboardingTourPresenter()).toBeNull()
  })

  it("stores the presenter itself rather than calling it as a state updater", () => {
    let calls = 0
    const present = () => {
      calls += 1
    }
    setOnboardingTourPresenter(present)
    expect(calls).toBe(0)
    getOnboardingTourPresenter()?.()
    expect(calls).toBe(1)
  })

  it("exports the host-facing setter from the bodies barrel, types included", () => {
    const barrel = read("../index.ts")
    expect(barrel).toContain("setOnboardingTourPresenter")
    expect(barrel).not.toContain("getOnboardingTourPresenter")
    expect(barrel).toContain('export type { OnboardingTourPresenter } from "./onboardingTour"')
  })
})

describe("ReportRowView's onPress override", () => {
  const SRC = read("../ReportRow.tsx")

  it("is optional, so every existing caller keeps the nav push", () => {
    expect(SRC).toContain("onPress?: () => void")
  })

  it("REPLACES the nav push when provided instead of firing alongside it", () => {
    expect(SRC).toContain("const press = onPress ?? (lat != null && lng != null ? pushDetail : undefined)")
    expect(SRC).toMatch(
      /const pushDetail = useCallback\(\(\) => \{\s*if \(lat == null \|\| lng == null\) return\s*useNavStore\.getState\(\)\.push\(\{ kind: "pin", id, lat, lng \}\)\s*\}, \[id, lat, lng\]\)/,
    )
    expect(SRC).not.toMatch(/onPress\?\.\(\)[\s\S]{0,120}useNavStore/)
  })

  it("keeps exactly one Pressable press handler on the row", () => {
    expect(SRC.match(/onPress=\{/g)).toHaveLength(1)
  })

  it("is exported from the bodies barrel with its props type", () => {
    const barrel = read("../index.ts")
    expect(barrel).toContain('export { ReportRowView } from "./ReportRow"')
    expect(barrel).toContain('export type { ReportRowViewProps } from "./ReportRow"')
  })
})
