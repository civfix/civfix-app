import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import type { HostStage } from "@civfix/contract/host"
import { hostRelativeLine, hostStatusWhen } from "../hostModeCopy"
import { relativeLineFor } from "../hostSurfaceModel"

const read = (rel: string): string => readFileSync(new URL(rel, import.meta.url), "utf8")

const t = (key: string, options?: Record<string, unknown>): string =>
  options ? `${key}${JSON.stringify(options)}` : key

const unparsed = (): string => ""

describe("relativeLineFor", () => {
  it("phrases a relative time that could be computed", () => {
    expect(relativeLineFor("3h", (when) => `Starts in ${when}`)).toBe("Starts in 3h")
  })

  it("drops the line when the timestamp did not parse, instead of a dangling 'Starts in '", () => {
    expect(relativeLineFor("", (when) => `Starts in ${when}`)).toBeNull()
  })
})

describe("the host surfaces never render a relative phrase with nothing in it", () => {
  const base = { now: 1_000, startsAt: Number.NaN, endsAt: null, scheduledAt: "not a date" }

  it.each<HostStage>(["upcoming", "soon", "underway", "wrapping_up", "past"])(
    "hostRelativeLine drops the %s line when its time did not parse",
    (stage) => {
      expect(hostRelativeLine({ ...base, stage }, t, unparsed)).toBeNull()
    },
  )

  it("hostRelativeLine still says the event was cancelled, which needs no time", () => {
    expect(hostRelativeLine({ ...base, stage: "cancelled" }, t, unparsed)).toBe("phase.cancelled")
  })

  it("hostRelativeLine routes each relative phrase through the helper", () => {
    const copy = read("../hostModeCopy.ts")
    expect(copy).toContain("relativeLineFor(relativeUntil(relative, input.startsAt, now), (when) =>")
    expect(copy).toContain('relativeLineFor(relative(input.scheduledAt, now), (when) => t("phase.started", { when }))')
    expect(copy).toContain("relativeLineFor(relative(input.endsAt ?? input.scheduledAt, now), (when) =>")
    expect(copy).not.toMatch(/t\("phase\.(starts|started|ended_on)", \{ when: relative/)
  })

  it.each<HostStage>(["upcoming", "soon", "underway", "wrapping_up", "past"])(
    "hostStatusWhen drops the %s span when its time did not parse",
    (stage) => {
      expect(hostStatusWhen({ stage, now: 1_000, startsAt: Number.NaN, endsAt: null }, t)).toBeNull()
    },
  )

  it("HostModeBody hands the nullable span straight to the status line, which drops its separator with it", () => {
    const body = read("../HostModeBody.tsx")
    expect(body).toContain("const relative = hostStatusWhen(")
    expect(body).toContain("<StatusLine phase={phase} when={relative} />")
    expect(body).toContain("{when ? <Text")
    expect(body).not.toContain("hostRelativeLine(")
  })

  it("PhaseHeader leaves out the relative caption and its separator when there is none", () => {
    const header = read("../PhaseHeader.tsx")
    expect(header).toContain("relative: string | null")
    expect(header).toMatch(/relative !== null \? \(/)
  })

  it("hostStatusWhen still phrases a span it could compute", () => {
    expect(hostStatusWhen({ stage: "upcoming", now: 0, startsAt: 3 * 3_600_000, endsAt: null }, t)).toBe(
      'status.starts_in{"span":"span.hours{\\"count\\":3}"}',
    )
  })
})
