import { readdirSync, readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { describe, expect, it } from "vitest"
import { viewerTimeZone } from "../../i18n/useViewerTimeZone"
import { surfaceSource } from "../../__tests__/sourceGuards"

const read = (rel: string) => readFileSync(new URL(rel, import.meta.url), "utf8")
const code = (src: string) => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "")

const SURFACES: Record<string, string> = {
  "primitives/DateBadge.tsx": code(read("../../primitives/DateBadge.tsx")),
  "bodies/EventsBody.tsx": code(read("../EventsBody.tsx")),
  "bodies/PersonDetailBody.tsx": code(surfaceSource("personDetail")),
  "bodies/search/SearchResults.tsx": code(read("../search/SearchResults.tsx")),
  "bodies/EventRow.tsx": code(read("../EventRow.tsx")),
  "bodies/MembersBody.tsx": code(read("../MembersBody.tsx")),
  "bodies/SlotGroupHeader.tsx": code(read("../SlotGroupHeader.tsx")),
  "bodies/EventSlotsBlock.tsx": code(read("../EventSlotsBlock.tsx")),
  "bodies/EventSlotRow.tsx": code(read("../EventSlotRow.tsx")),
  "bodies/eventSlotsModel.ts": code(read("../eventSlotsModel.ts")),
  "bodies/profile/ProfileEventsSection.tsx": code(read("../profile/ProfileEventsSection.tsx")),
  "bodies/host/EventRosterBlock.tsx": code(read("../host/EventRosterBlock.tsx")),
  "bodies/host/EventAnalyticsBody.tsx": code(read("../host/EventAnalyticsBody.tsx")),
  "bodies/host/HostModeBody.tsx": code(read("../host/HostModeBody.tsx")),
  "bodies/EventDetailBody.tsx": code(read("../EventDetailBody.tsx")),
  "bodies/host/dashboard/HostedEventRow.tsx": code(read("../host/dashboard/HostedEventRow.tsx")),
  "bodies/EventHoursBlock.tsx": code(read("../EventHoursBlock.tsx")),
}

const RAW_DATE_READ = /new Date\([^)]*\)\.(getDate|getDay|getHours|getMinutes|toLocale\w*)\(/

const UI_SRC = fileURLToPath(new URL("../..", import.meta.url))

function tsxFilesUnder(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const child = `${dir}/${entry.name}`
    if (entry.isDirectory()) return entry.name === "__tests__" ? [] : tsxFilesUnder(child)
    return entry.isFile() && entry.name.endsWith(".tsx") ? [child] : []
  })
}

describe("viewerTimeZone", () => {
  it("resolves a usable IANA zone rather than an empty string", () => {
    const zone = viewerTimeZone()
    expect(zone.length).toBeGreaterThan(0)
    expect(() => new Intl.DateTimeFormat("en-US", { timeZone: zone })).not.toThrow()
  })
})

describe("event surfaces render in the event's zone", () => {
  it("never reads a wall clock off the host Date for an event instant", () => {
    for (const [name, src] of Object.entries(SURFACES)) {
      expect(RAW_DATE_READ.test(src), `${name} formats an instant off the host clock`).toBe(false)
    }
  })

  it("passes the event's zone into every shared formatter it calls", () => {
    // The Events tab, profiles (own and other) and search draw events through the one shared row.
    expect(SURFACES["bodies/EventsBody.tsx"]).toContain("<EventRowView")
    expect(SURFACES["bodies/EventRow.tsx"]).toContain("eventChip(event.scheduledAt, locale, when.timeZone)")
    for (const name of [
      "bodies/PersonDetailBody.tsx",
      "bodies/search/SearchResults.tsx",
      "bodies/profile/ProfileEventsSection.tsx",
    ]) {
      expect(SURFACES[name], `${name} must draw events with EventRowView`).toMatch(/<(EventRowView|EventHitRow|ProfileEventsSection)\b/)
    }
    expect(SURFACES["bodies/SlotGroupHeader.tsx"]).toContain(
      "timeRangeLabel(startsAt, endsAt, locale, timeZone)",
    )
    expect(SURFACES["bodies/eventSlotsModel.ts"]).toContain(
      "window.end.toISOString(), locale, timeZone)",
    )
    for (const name of ["bodies/EventSlotRow.tsx"]) {
      expect(SURFACES[name], `${name} must print windows in the event's zone`).toContain(
        "slotWindowRangeLabel(",
      )
      expect(SURFACES[name]).toMatch(/slotWindowRangeLabel\([^)]*, locale, timeZone\)/)
    }
    // The insights panels' "updated at <clock>" line became the analytics page's relative "updated ago",
    // which carries no wall clock to put in a zone.
    expect(SURFACES["bodies/host/EventAnalyticsBody.tsx"]).toContain(
      "generatedAt === null ? null : relative(generatedAt, now)",
    )
  })

  it("takes the composite when-line from the shared parts, suffix included", () => {
    for (const name of [
      "bodies/EventRow.tsx",
      "bodies/host/dashboard/HostedEventRow.tsx",
    ]) {
      expect(SURFACES[name], `${name} must use the shared when-parts`).toContain("useEventWhen(")
      expect(SURFACES[name], `${name} must print the zone suffix`).toContain("when.timeWithZone")
    }
  })

  it("tells the composite label which zone the VIEWER is in, or no suffix ever renders", () => {
    for (const name of ["bodies/EventDetailBody.tsx", "bodies/host/HostModeBody.tsx"]) {
      const src = SURFACES[name] ?? ""
      expect(src, `${name} must read the viewer zone`).toContain("useViewerTimeZone()")
      for (const call of src.match(/eventWhenLabel\([\s\S]*?\)/g) ?? []) {
        expect(call, `${name} drops the viewer zone`).toContain("viewerTimeZone")
      }
    }
  })

  it("hands the event's own zone down to every block that renders a shift window", () => {
    expect(SURFACES["bodies/EventDetailBody.tsx"]).toMatch(
      /<EventSlotsBlock[\s\S]*?timeZone=\{cleanup\.timezone \?\? undefined\}/,
    )
    expect(SURFACES["bodies/host/HostModeBody.tsx"]).toContain("timeZone={event.timezone ?? undefined}")
    // The shifts panel and the next-up strip are gone; host tools' shifts section is the ShiftRow mount
    // now, and any future mount must hand the zone down too.
    expect(SURFACES["bodies/host/HostModeBody.tsx"]).toMatch(
      /<ShiftRow[^>]*timeZone=\{event\.timezone \?\? undefined\}/,
    )
    let shiftRows = 0
    for (const file of tsxFilesUnder(UI_SRC)) {
      for (const mount of code(readFileSync(file, "utf8")).match(/<ShiftRow\b[^>]*>/g) ?? []) {
        shiftRows += 1
        expect(mount, `${file.slice(UI_SRC.length)} mounts a ShiftRow on the device zone`).toContain("timeZone=")
      }
    }
    expect(shiftRows).toBeGreaterThanOrEqual(1)
  })

  it("gives the date chip the event zone rather than the device's", () => {
    expect(SURFACES["primitives/DateBadge.tsx"]).toContain("wallClockInZone(d.getTime(), zone).day")
  })

  it("passes a timeZone at every <DateBadge/> mount in the package", () => {
    let mounted = 0
    for (const file of tsxFilesUnder(UI_SRC)) {
      const src = code(readFileSync(file, "utf8"))
      const relative = file.slice(UI_SRC.length)
      for (const mount of src.match(/<DateBadge\b[^>]*>/g) ?? []) {
        mounted += 1
        expect(mount, `${relative} mounts a DateBadge on the device zone`).toContain("timeZone=")
      }
    }
    // The redesign retired the last DateBadge mounts (the host rows now draw the one event face), so the
    // chip is the DateTile, fed strings the caller already formatted in the event's zone.
    expect(mounted).toBe(0)
    expect(SURFACES["bodies/EventRow.tsx"]).toContain("<DateTile day={day} month={month} />")
    expect(SURFACES["bodies/host/dashboard/HostedEventRow.tsx"]).toMatch(/<EventFaceLines\b/)
    expect(SURFACES["bodies/host/dashboard/HostedEventRow.tsx"]).toContain(
      "eventChip(event.startsAt, locale, when.timeZone)",
    )
    const linkedCard = code(read("../linkedEventCardModel.ts"))
    expect(linkedCard).toContain("safeDateFormat(event.scheduledAt, locale, DAY_OPTIONS, timeZone)")
    expect(linkedCard).toContain("safeDateFormat(event.scheduledAt, locale, MONTH_OPTIONS, timeZone)")
  })

  it("prints the volunteer-hours receipt's shift window in the event's zone", () => {
    const src = SURFACES["bodies/EventHoursBlock.tsx"] ?? ""
    expect(src).toContain("timeZone={cleanup.timezone ?? undefined}")
    const calls = src.match(/timeRangeLabel\([^;]*?\)\s*$/gm) ?? []
    expect(calls.length).toBeGreaterThan(0)
    for (const call of calls) {
      expect(call, "the receipt drops the event zone").toContain("timeZone")
    }
  })

  it("takes the zone off the event row it is rendering, never off the device", () => {
    expect(SURFACES["bodies/host/EventRosterBlock.tsx"]).toContain(
      "cleanup.data?.timezone ?? undefined",
    )
    // Chat info draws the event as its row, which reads the zone off the event it is handed.
    expect(SURFACES["bodies/MembersBody.tsx"]).toContain("<EventRowView")
    expect(SURFACES["bodies/MembersBody.tsx"]).toContain("event={cleanup}")
  })
})

describe("the attached-event card is told which zone the event is in", () => {
  const CALLERS: Record<string, string> = {
    "post/PostAttachments.tsx": code(read("../post/PostAttachments.tsx")),
    "PostComposer.tsx": code(surfaceSource("postComposer")),
    "thread/ReplyAttachSheet.tsx": code(read("../thread/ReplyAttachSheet.tsx")),
  }

  it("passes a timeZone at every <LinkedEventCard/> mount", () => {
    for (const [name, src] of Object.entries(CALLERS)) {
      const mounts = src.match(/<LinkedEventCard\b/g)?.length ?? 0
      const zoned = src.match(/timeZone=\{[^}]*\.timezone \?\? undefined\}/g)?.length ?? 0
      expect(mounts, `${name} should still mount the card`).toBeGreaterThan(0)
      expect(zoned, `${name} leaves a card on the device zone`).toBe(mounts)
    }
  })

  it("keeps the zone on the ref the composer builds, so an attached draft is not device-local", () => {
    expect(code(read("../postComposerModel.ts"))).toContain("timezone: event.timezone ?? null")
  })

  it("keeps the zone on the cleanup a report's linked-event card is built from", () => {
    const src = code(read("../reportDetailModel.ts"))
    expect(src).toContain("timezone: event.timezone ?? null")
    expect(src).toContain("endsAt: event.endsAt ?? null")
  })
})
