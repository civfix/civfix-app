import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import type { CleanupDTO, EventInsights } from "@civfix/contract"
import type { HostStage } from "@civfix/contract/host"
import { hostButtons, hostManageRows, type HostSurfaceCapabilities } from "../hostSurfaceModel"
import { hostFactsLine } from "../hostModeCopy"

const read = (rel: string): string => readFileSync(new URL(rel, import.meta.url), "utf8")
const strip = (src: string): string =>
  src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "")

const body = strip(read("../HostModeBody.tsx"))
const sheets = strip(read("../HostModeSheets.tsx"))
const sheetActions = strip(read("../useHostSheetActions.ts"))
const copy = strip(read("../hostModeCopy.ts"))
const confirmSheet = strip(read("../../../primitives/ConfirmSheet.tsx"))
const choiceField = strip(read("../../../primitives/ChoiceField.tsx"))
const radioRow = strip(read("../../../primitives/RadioOptionRow.tsx"))
const manualEntry = strip(read("../checkin/CheckinManualEntry.tsx"))

const ALL: HostSurfaceCapabilities = {
  checkIn: true,
  broadcast: true,
  manageEvent: true,
  manageTickets: true,
  manageTeam: true,
  viewRoster: true,
  viewAnalytics: true,
  cancelEvent: true,
  requestResources: true,
  logHours: true,
}
const STAGES: HostStage[] = ["upcoming", "soon", "underway", "wrapping_up", "past", "cancelled"]
const keyEcho = (key: string, vars?: Record<string, unknown>) => (vars ? `${key}:${JSON.stringify(vars)}` : key)
const bodyState = strip(read("../HostBodyState.tsx"))
const model = strip(read("../hostSurfaceModel.ts"))
const roster = strip(read("../EventRosterBlock.tsx"))
const rosterList = strip(read("../RosterCheckinList.tsx"))
const rosterPaged = strip(read("../RosterPagedList.tsx"))
const announce = strip(read("../HostAnnounceBody.tsx"))
const invite = strip(read("../HostTeamInviteSheet.tsx"))
const inviteFields = strip(read("../InviteIdentifierFields.tsx"))
const checkin = strip(read("../HostCheckinBody.tsx"))
const ticket = strip(read("../MyTicketBody.tsx"))
const cancelSheet = strip(read("../../../primitives/CancelEventSheet.tsx"))
const target = strip(read("../../hostDashboardTarget.ts"))
const detail = strip(read("../../EventDetailBody.tsx"))
const hooks = strip(read("../../../data/hooks/host.ts"))
const reachSelector = strip(read("../../../primitives/consoleReach.ts"))
const reachWeb = strip(read("../../../primitives/consoleReach.web.ts"))
const reachNative = strip(read("../../../primitives/consoleReach.native.ts"))
const keys = strip(read("../../../data/keys.ts"))
const cleanupHooks = strip(read("../../../data/hooks/cleanups.ts"))

const HOST_SOURCES: Record<string, string> = {
  "HostModeBody.tsx": body,
  "HostModeSheets.tsx": sheets,
  "useHostSheetActions.ts": sheetActions,
  "hostModeCopy.ts": copy,
  "hostSurfaceModel.ts": model,
  "EventRosterBlock.tsx": roster,
  "RosterCheckinList.tsx": rosterList,
  "RosterPagedList.tsx": rosterPaged,
  "HostAnnounceBody.tsx": announce,
  "HostTeamInviteSheet.tsx": invite,
  "InviteIdentifierFields.tsx": inviteFields,
}

describe("the comms rework", () => {
  it("reaches the event group chat and the announcement composer, and emails nobody", () => {
    expect(body).toContain('kind: "thread"')
    expect(body).toContain('roomKind: "cleanup"')
    expect(body).toContain('kind: "host-announce"')
    expect(body).not.toContain("emailAttendeesPreset")
    expect(body).not.toContain("setBroadcastPreset")
    expect(body).not.toContain('t("row.email")')
    expect(model).not.toContain('"email"')
  })

  // Host tools (00587813) replaced the PhaseHeader CTAs with a button row over a manage list.
  it("leaves a manage row out when it is already a button above, from the pure model", () => {
    expect(body).toContain("shownAsButtons: buttons.map((button) => button.key),")
    for (const stage of STAGES) {
      const buttons = hostButtons({ stage, can: ALL, scannerAvailable: false, unmarked: 2 }).map((b) => b.key)
      const rows = hostManageRows({
        stage,
        can: ALL,
        hasOrganization: true,
        consoleReachable: true,
        linkReports: true,
        shownAsButtons: buttons,
      })
      expect(rows.filter((row) => (buttons as string[]).includes(row)), stage).toEqual([])
    }
  })

  it("lists what the host already sent, with the counts only this surface shows", () => {
    expect(body).toContain("<HostAnnouncementsBlock cleanupId={id} />")
    expect(strip(read("../HostAnnouncementsBlock.tsx"))).toContain("showDelivery")
    expect(strip(read("../EventAnnouncementsBlock.tsx"))).not.toContain("showDelivery")
  })

  it("sends through the announcement endpoint, never the draft-and-send broadcast machine", () => {
    expect(announce).toContain("useCreateAnnouncement")
    expect(announce).not.toContain("useQuickBroadcast")
    expect(announce).not.toContain("createEventBroadcast")
  })
})

describe("the host surface spends its primary once", () => {
  const primaries = (src: string) => src.match(/<Button\b(?![^>]*\bvariant=)/g) ?? []

  it("fills at most the one day-of button, and nothing before the event", () => {
    expect(primaries(`${body}\n${sheets}`)).toHaveLength(0)
    expect(body).toContain('variant={button.primary ? "primary" : "secondary"}')
    for (const stage of STAGES) {
      const buttons = hostButtons({ stage, can: ALL, scannerAvailable: true, unmarked: 2 })
      expect(buttons.filter((b) => b.primary).length, stage).toBeLessThanOrEqual(1)
    }
    expect(hostButtons({ stage: "upcoming", can: ALL, scannerAvailable: true, unmarked: 0 }).some((b) => b.primary)).toBe(false)
    expect(hostButtons({ stage: "underway", can: ALL, scannerAvailable: true, unmarked: 0 })[0]).toEqual({ key: "scan", primary: true })
    expect(hostButtons({ stage: "past", can: ALL, scannerAvailable: true, unmarked: 0 })[0]).toEqual({ key: "log_hours", primary: true })
  })

  it("takes the buttons and the manage rows from the pure model, not from inline phase branches", () => {
    expect(body).toContain("const buttons = hostButtons({ stage, can, scannerAvailable, unmarked })")
    expect(body).toContain("const rows = hostManageRows({")
    expect(body).not.toMatch(/phase === "ended" \?\s*t\("cta\./)
  })

  it("keeps every brand fill out of the host surface's own source", () => {
    for (const [name, source] of Object.entries(HOST_SOURCES)) {
      expect(source.match(/colors\.brand\.bloom/g) ?? [], `${name} still fills with the brand hue`)
        .toHaveLength(0)
      expect(source.match(/"#[0-9a-fA-F]{3,8}"/g) ?? [], `${name} hardcodes a colour`).toHaveLength(0)
      expect(source.match(/colors\.bloom\["700"\]/g) ?? [], `${name} uses the old danger hue`)
        .toHaveLength(0)
    }
  })

  it("spells destructive copy in the danger role everywhere it survived", () => {
    // The desk's error line moved into the manual-code field (00587813); the ticket's leave is a danger Button.
    expect(checkin).toContain("error={desk.errorText}")
    expect(manualEntry).toMatch(/color=\{th\.colors\.danger\} accessibilityRole="alert"/)
    expect(ticket).toMatch(/<Button\s+variant="tertiary"\s+danger\b/)
    expect(checkin).not.toContain('colors.bloom["700"]')
    for (const part of ["../checkin/CheckinDeskCards.tsx", "../checkin/CheckinRosterSection.tsx"]) {
      const src = strip(read(part))
      expect(src).toContain("colors.danger")
      expect(src).not.toContain('colors.bloom["700"]')
    }
    expect(ticket).not.toContain('colors.bloom["700"]')
  })
})

describe("cancelling lives in the danger card and nowhere else", () => {
  it("reaches CancelEventSheet from the host surface only", () => {
    expect(body).toContain("<HostModeSheets")
    expect(sheets).toContain("<CancelEventSheet")
    expect(detail).not.toContain("<CancelEventSheet")
    expect(detail).not.toContain('t("actions.cancel_event")')
  })

  // CancelEventSheet is the shared ConfirmSheet (8afcbf94), whose default tone is the destructive button.
  it("makes the confirm destructive rather than another coral button", () => {
    expect(cancelSheet).toContain("<ConfirmSheet")
    expect(cancelSheet).not.toContain("tone=")
    expect(confirmSheet).toContain('tone = "destructive"')
    expect(confirmSheet).toContain('variant={tone === "destructive" ? "destructive" : "primary"}')
    expect(cancelSheet).not.toMatch(/colors\.(bloom|brand|action)/)
  })

  it("renders the cancel row without a chevron, in the destructive variant, last", () => {
    expect(body).toContain('destructive={row === "cancel"}')
    expect(body).toMatch(/chevron=\{row !== "cancel" &&/)
    const rows = hostManageRows({
      stage: "upcoming",
      can: ALL,
      hasOrganization: true,
      consoleReachable: true,
      linkReports: true,
      shownAsButtons: [],
    })
    expect(rows[rows.length - 1]).toBe("cancel")
  })
})

describe("selection is neutral", () => {
  it("gives the roster FilterChips instead of a hand-rolled chip row", () => {
    expect(roster).toContain("<FilterChip")
    expect(roster).not.toContain("styles.chipOn")
  })

  // The audience became the shared ChoiceField (a811602a "message audience as choices"), and the invite's
  // Handle/Email switch became one field that tells the kinds apart as it is typed.
  it("gives the announcement audience a radio list with live counts, and the invite one field", () => {
    expect(announce).toContain("<ChoiceField")
    expect(announce).toContain('sub: t("announce.count", { count })')
    expect(choiceField).toContain('accessibilityRole="radiogroup"')
    expect(radioRow).toContain('accessibilityRole="radio"')
    expect(announce).toContain("useAudiencePreview")
    expect(announce).not.toContain("styles.segmentOn")
    expect(invite).toContain("<InviteIdentifierFields")
    expect(inviteFields).toContain("<TextField")
    expect(inviteFields).not.toContain("<SegmentedControl")
    expect(invite).not.toContain("styles.segmentOn")
    expect(inviteFields).not.toContain("styles.segmentOn")
  })
})

describe("the dashboard handoff is one file on both platforms", () => {
  it("pushes the shared host-mode route rather than leaving the shell", () => {
    expect(target).toContain('push({ kind: "host-mode", id: target.eventId })')
    expect(target).not.toContain("window.location")
    expect(target).not.toContain("openExternal")
  })

  it("answers in the app instead of sending the host out to the console", () => {
    expect(body).not.toContain("ConsoleLinkRow")
    expect(body).not.toContain("AnalyticsCarouselCard")
    expect(model).toContain('if (can.viewAnalytics && !cancelled) rows.push("analytics")')
    expect(body).toContain('push({ kind: "event-analytics", id })')
  })

  it("collapses the event detail's host block to the single dashboard row", () => {
    expect(detail).toContain("openHostDashboard({ eventId: cleanup.id })")
    expect(detail).toContain('label={t("host.dashboard")}')
    expect(detail).not.toContain("EventActionRow")
    expect(detail).not.toContain('t("host.request_resources")')
    expect(detail).not.toContain('t("complete.action")')
  })
})

describe("the tickets row is gated on the platform, not on a capability every host injects", () => {
  it("reads reachability from the seam rather than from the presence of openExternal", () => {
    expect(body).toContain("consoleReachable,")
    expect(body).not.toContain("ticketsReachable")
    expect(body).not.toContain("!!openExternal")
    expect(strip(read("../hostSurfaceModel.ts"))).toContain(
      'if (before && can.manageTickets && input.consoleReachable) configure.push("tickets")',
    )
  })

  it("answers true on the web and false on native, and the selector re-exports the web file", () => {
    expect(reachWeb).toContain("export const consoleReachable = true")
    expect(reachNative).toContain("export const consoleReachable = false")
    expect(reachSelector).toContain('from "./consoleReach.web"')
  })

  it("opens the console through the one helper the tickets row still needs", () => {
    expect(body).toContain("openConsolePath(managePath(id), openExternal)")
  })
})

describe("insights wiring", () => {
  it("polls on the live cadence and idles otherwise", () => {
    expect(hooks).toContain("opts.live ? INSIGHTS_LIVE_POLL_MS : INSIGHTS_IDLE_POLL_MS")
    expect(hooks).toContain("\nconst INSIGHTS_LIVE_POLL_MS = HOST_COUNTERS_POLL_MS")
    expect(body).toContain('live: clockPhase === "live"')
  })

  it("keeps the rendered frame across a refetch rather than flashing a skeleton", () => {
    expect(hooks).toContain("placeholderData: (previous) => previous")
  })

  // The hero went with the redesign; insights only sharpen the head's one facts line.
  it("feeds the head's facts line from insights when they arrive, and from the event until then", () => {
    expect(body).toContain("const facts = hostFactsLine({ phase, event, insights }, t)")
    expect(body).toContain("insights={insights.data}")
    const event = { registeredCount: 5, checkedInCount: 2 } as CleanupDTO
    expect(hostFactsLine({ phase: "live", event, insights: undefined }, keyEcho)).toBe(
      'facts.checked_in:{"checked":2,"registered":5}',
    )
    const insights = {
      seats: { registered: 9, checkedIn: 7, waitlisted: 0, capacity: 10 },
      hours: { credited: 12 },
    } as unknown as EventInsights
    expect(hostFactsLine({ phase: "live", event, insights }, keyEcho)).toBe(
      'facts.checked_in:{"checked":7,"registered":9}',
    )
  })

  it("asks for insights only when the viewer may read analytics", () => {
    expect(body).toContain("enabled: can.viewAnalytics")
    const noAnalytics = { ...ALL, viewAnalytics: false }
    const rows = hostManageRows({
      stage: "upcoming",
      can: noAnalytics,
      hasOrganization: true,
      consoleReachable: true,
      linkReports: true,
      shownAsButtons: [],
    })
    expect(rows).not.toContain("analytics")
  })

  it("refreshes the hero whenever anything about the event changes", () => {
    expect(keys).toContain('eventInsights: (id: string) => ["host", id, "insights"] as const')
    expect(hooks).toContain("void qc.invalidateQueries({ queryKey: queryKeys.eventInsights(cleanupId) })")
  })

  it("refreshes it after a shift claim too, so the hero and the shift board agree", () => {
    const claim = cleanupHooks.slice(
      cleanupHooks.indexOf("export function claimEventSlotMutationOptions"),
      cleanupHooks.indexOf("export function useClaimEventSlot"),
    )
    expect(claim).toContain(
      "void qc.invalidateQueries({ queryKey: queryKeys.eventInsights(cleanupId) })",
    )
  })

  it("covers loading, error and the viewer who may not open host tools", () => {
    expect(body).toContain("<RowsSkeleton rows={4} />")
    expect(body).toContain('<HostBodyState state="error" t={t} onRetry={() => void cleanup.refetch()} />')
    expect(body).toContain("if (!can.viewRoster && !can.checkIn) {")
    expect(body).toContain('<HostBodyState state="denied" t={t} eventId={id} />')
    expect(bodyState).toContain('title={t("state.denied_title")}')
  })

  it("reads the phase from the server once it arrives, and from the clock until then", () => {
    expect(body).toContain("const phase = insights.data?.phase ?? clockPhase")
    expect(body).toContain("eventPhase(")
  })
})

describe("density comes from the measured content, not from the window", () => {
  it("never reads a window dimension for layout - the shell mounts it in a 300-640px panel", () => {
    expect(body).not.toContain("useWindowDimensions")
    expect(body).not.toContain("Dimensions")
  })

  // No tiles are left to lay out: the page is one column capped at the event page's reading width.
  it("caps its one column at the event page's width rather than measuring for tiles", () => {
    expect(body).toContain("const HOST_COLUMN_MAX = 672")
    expect(body).toMatch(/column: \{\s*width: "100%",\s*maxWidth: HOST_COLUMN_MAX,/)
    expect(body).not.toContain("onLayout")
  })

  it("shares the one density threshold with the stat tiles instead of restating it", () => {
    expect(body).not.toMatch(/const WIDE_AT = \d+/)
    expect(strip(read("../../../primitives/statTileModel.ts"))).toContain(
      "export const STAT_TILE_WIDE_AT = 480",
    )
  })
})

// The insight panels (hero, tiles, sign-ups, arrivals, messages, top volunteers) left host mode in 00587813;
// the shifts board is drawn inline from the slot model.
describe("host mode draws only the shifts board, from the slot model", () => {
  it("renders no insight panel of its own", () => {
    for (const gone of ["hostPanels(", "<TopVolunteersCard", "<HeroSkeleton", "<TilesSkeleton", "<ShiftsPanel"]) {
      expect(body).not.toContain(gone)
    }
  })

  it("draws the shift board from the slot model, only when there is more than one slot or a limit", () => {
    expect(body).toContain("const slots = event.slots ?? []")
    expect(body).toContain(
      'const showSlots = phase !== "cancelled" && (slots.length > 1 || slots.some((slot) => slot.capacity != null))',
    )
    expect(body).toContain("slotDisplayOrder(slots).map((slot) => (")
    expect(body).toContain("<ShiftRow key={slot.id} slot={slot} timeZone={event.timezone ?? undefined} />")
  })
})

describe("one rhythm on the host page", () => {
  it("spaces its sections on the section gap", () => {
    expect(/column: \{[^}]*gap: t\.space\["6"\],/.test(body)).toBe(true)
  })

  it("says who came and the hours credited after the event, without a fraction for the hours", () => {
    const event = { registeredCount: 8, checkedInCount: 6 } as CleanupDTO
    const insights = {
      seats: { registered: 8, checkedIn: 6, waitlisted: 0, capacity: null },
      hours: { credited: 14 },
    } as unknown as EventInsights
    expect(hostFactsLine({ phase: "ended", event, insights }, keyEcho)).toBe(
      'facts.came:{"came":6,"registered":8} · facts.hours:{"count":14}',
    )
    expect(hostFactsLine({ phase: "cancelled", event, insights }, keyEcho)).toBeNull()
  })
})

describe("one hero size on the analytics screen that kept it", () => {
  it("keeps the skeleton hero the same height as the real one", () => {
    expect(strip(read("../HostSkeletons.tsx"))).toContain("const HERO_VALUE_HEIGHT = 42")
  })
})

describe("every t(...) key the surface uses exists in en/host-mode.json", () => {
  const catalog = JSON.parse(
    readFileSync(new URL("../../../i18n/locales/en/host-mode.json", import.meta.url), "utf8"),
  ) as Record<string, unknown>

  function has(path: string): boolean {
    const parts = path.split(".")
    const leaf = parts.pop()
    if (!leaf) return false
    let node: unknown = catalog
    for (const part of parts) {
      if (typeof node !== "object" || node === null) return false
      node = (node as Record<string, unknown>)[part]
    }
    if (typeof node !== "object" || node === null) return false
    const obj = node as Record<string, unknown>
    return leaf in obj || `${leaf}_one` in obj || `${leaf}_other` in obj
  }

  it.each(["HostModeBody.tsx", "HostModeSheets.tsx", "useHostSheetActions.ts", "hostModeCopy.ts"])("%s", (name) => {
    const source = HOST_SOURCES[name] as string
    const keys = [...source.matchAll(/\bt\("([a-z][a-z0-9_]*\.[a-z0-9_.]+)"/g)].map((m) => m[1] ?? "")
    expect(keys.length).toBeGreaterThan(0)
    expect(keys.filter((key) => !key.includes(":") && !has(key))).toEqual([])
  })

  it("covers the dynamic key families the surface builds from the model", () => {
    for (const prefix of ["cta", "row", "section", "tiles", "hero", "phase"]) {
      expect(catalog[prefix], prefix).toBeTypeOf("object")
    }
  })
})
