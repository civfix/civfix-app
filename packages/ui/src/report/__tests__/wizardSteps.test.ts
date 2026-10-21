import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { reportFlowPart, reportFlowSource } from "../../bodies/reportFlow/__tests__/reportFlowSource"
import {
  stepFor,
  missingForSend,
  readinessOf,
  viewfinderResumeGraceEligible,
  viewfinderSessionActive,
  pickLayerVisible,
  type DraftShape,
} from "../wizardSteps"

const flowSource = reportFlowSource()
const flatFlow = flowSource.replace(/\s+/g, " ")
const flowCode = flowSource.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1")

function draft(over: Partial<DraftShape> = {}): DraftShape {
  return {
    media: [],
    category: null,
    reportTypeId: null,
    title: "",
    description: "",
    flags: { blockingSidewalk: false, safetyHazard: false },
    lat: null,
    locationPrefilled: false,
    addrEdited: false,
    ...over,
  }
}
const photo = { id: "m1", uri: "x", kind: "image" as const, mime: "image/jpeg" }

describe("a camera start on native, the compose screen everywhere else", () => {
  it("starts on the viewfinder only where the host has one and the draft is empty", () => {
    expect(stepFor(draft(), true)).toBe("capture")
    expect(stepFor(draft(), false)).toBe("compose")
  })

  it("moves to compose the moment a photo lands", () => {
    expect(stepFor(draft({ media: [photo] }), true)).toBe("compose")
  })

  it("stays on compose when every photo is removed after something was written", () => {
    expect(stepFor(draft({ title: "Dumped couch" }), true)).toBe("compose")
    expect(stepFor(draft({ reportTypeId: "dump", category: "trash" }), true)).toBe("compose")
  })

  it("keeps a point prefilled from the map on the camera start, so the drop-pin entry still opens on it", () => {
    expect(stepFor(draft({ lat: 34, locationPrefilled: true }), true)).toBe("capture")
  })

  it("stays on compose for a hand-placed pin with no photo yet", () => {
    expect(stepFor(draft({ lat: 34, locationPrefilled: false }), true)).toBe("compose")
  })
})

describe("what still blocks Send", () => {
  const ready = { hasMedia: true, hasLocation: true, hasReportType: true, hasTitle: true }

  it("names nothing when the report is complete", () => {
    expect(missingForSend(ready)).toBeNull()
  })

  it("names the first gap in the order the compose screen shows its sections", () => {
    expect(missingForSend({ ...ready, hasMedia: false, hasReportType: false })).toBe("media")
    expect(missingForSend({ ...ready, hasReportType: false, hasLocation: false })).toBe("category")
    expect(missingForSend({ ...ready, hasLocation: false, hasTitle: false })).toBe("location")
    expect(missingForSend({ ...ready, hasTitle: false })).toBe("title")
  })

  it("reads readiness from the draft's own fields", () => {
    expect(
      readinessOf({ media: [photo], lat: 1, lng: 2, reportTypeId: "dump", title: "  " }),
    ).toEqual({ hasMedia: true, hasLocation: true, hasReportType: true, hasTitle: false })
  })

  it("tells the reporter why Send is off instead of only greying it out", () => {
    expect(flatFlow).toMatch(/t\(`footer\.missing\.\$\{missing\}`\)/)
    expect(flatFlow).toMatch(/<Button label=\{t\("footer\.send"\)\} onPress=\{runSubmit\} disabled=\{missing !== null\} \/>/)
  })
})

describe("the embedded viewfinder", () => {
  it("is the capture step's only face, and only a compact host with a viewfinder gets that step", () => {
    const body = reportFlowPart("../ReportFlowBody.tsx")
    expect(body).toContain('const viewfinderStart = Viewfinder != null && mode === "compact"')
    expect(body).toContain('const viewfinderVisible = step === "capture"')
  })

  it("runs the session only while it is up, uncovered and on the Report view", () => {
    expect(viewfinderSessionActive("capture", true, false, true)).toBe(true)
    expect(viewfinderSessionActive("compose", true, false, true)).toBe(false)
    expect(viewfinderSessionActive("capture", true, true, true)).toBe(false)
    expect(viewfinderSessionActive("capture", true, false, false)).toBe(false)
    expect(viewfinderSessionActive("capture", false, false, true)).toBe(false)
  })

  it("offers the resume grace only when the reporter glanced away from a live camera", () => {
    expect(viewfinderResumeGraceEligible("capture", true, false, false)).toBe(true)
    expect(viewfinderResumeGraceEligible("capture", true, false, true)).toBe(false)
    expect(viewfinderResumeGraceEligible("capture", true, true, false)).toBe(false)
    expect(viewfinderResumeGraceEligible("compose", true, false, false)).toBe(false)
  })

  it("sits outside the compose scroller", () => {
    const body = reportFlowPart("../ReportFlowBody.tsx")
    const viewfinderAt = body.indexOf("<Viewfinder")
    const scrollAt = body.indexOf("<ScrollView")
    expect(viewfinderAt).toBeGreaterThan(-1)
    expect(viewfinderAt).toBeLessThan(scrollAt)
  })
})

describe("the map picker layer", () => {
  it("renders only while picking on the live Report view", () => {
    expect(pickLayerVisible(true, false, true)).toBe(true)
    expect(pickLayerVisible(true, true, true)).toBe(false)
    expect(pickLayerVisible(true, false, false)).toBe(false)
    expect(pickLayerVisible(false, false, true)).toBe(false)
  })

  it("is opened by the location row, never forced open on arrival", () => {
    expect(flatFlow).toMatch(/<LocationSection onOpenPicker=\{openPicker\} \/>/)
    expect(reportFlowPart("usePickLayer.ts")).not.toMatch(/setPicking\(true\)\s*\n?\s*\}, \[/)
  })
})

describe("the photo strip", () => {
  it("keys and removes by the stable DraftMedia.id, never by the uri", () => {
    const strip = reportFlowPart("CaptureStep.tsx")
    expect(strip).toContain("key={m.id}")
    expect(strip).toContain("removeMedia(m.id)")
  })
})

describe("the camera start's wiring (source-pinned)", () => {
  const body = reportFlowPart("../ReportFlowBody.tsx")
  const viewfinderBranch = (): string => {
    const start = body.indexOf("{viewfinderVisible ? (")
    expect(start).toBeGreaterThan(-1)
    const end = body.indexOf(") : (", start)
    expect(end).toBeGreaterThan(start)
    return body.slice(start, end).replace(/\s+/g, " ")
  }

  it("derives the step from the draft, with no open/closed camera state left to go stale", () => {
    expect(body).toContain("const step = useDraftReportStore((s) => stepFor(s.draft, viewfinderStart))")
    expect(body).not.toMatch(/useState[^\n]*(stepFor|viewfinder(Visible|Open))/)
    expect(flowCode).not.toMatch(/setViewfinder(Visible|Open)/)
    expect(flowCode).not.toContain("setStep(")
  })

  it("defers constructing the camera past the tab transition, cancellably and once per mount", () => {
    const effect = /useEffect\(\(\) => \{\n\s*const handle = setTimeout[\s\S]*?\}, \[\]\)/.exec(body)?.[0]
    expect(effect).toBeTruthy()
    expect(effect).toContain("clearTimeout(handle)")
    expect(body).toContain("const viewfinderMounted = viewfinderVisible && viewfinderMountable")
    expect(viewfinderBranch()).toContain("{viewfinderMounted && Viewfinder ? (")
  })

  it("hands the host surface only the gated session, the resume grace and the landing callback", () => {
    const branch = viewfinderBranch()
    expect(branch).toContain(
      "<Viewfinder active={sessionActive} resumeGrace={sessionResumeGrace} onCaptured={onViewfinderCaptured} />",
    )
    expect(branch).not.toContain("onCancel")
    expect(branch).not.toContain("Pressable")
    expect(flowCode).not.toContain("closeViewfinder")
    expect(flowCode).not.toContain("viewfinder_cancel_a11y")
  })

  it("paints the camera slot on the app's own surface, edge to edge", () => {
    const layer = /viewfinderLayer: \{[^}]*\}/.exec(body)?.[0] ?? ""
    expect(layer).toContain("flex: 1")
    expect(layer).toContain("backgroundColor: t.colors.bg")
    expect(layer).not.toContain("neutral.ink")
    expect(layer).not.toContain("marginHorizontal")
    expect(layer).not.toContain("padding")
  })

  it("lands a camera or library pick through the one seed-or-append path, which moves no step itself", () => {
    const strip = reportFlowPart("CaptureStep.tsx")
    const land = /const land = useCallback\(\n\s*async \(produce[\s\S]*?\n {4}\[[^\]]*\],\n {2}\)/.exec(strip)?.[0]
    expect(land).toBeTruthy()
    expect(land).toContain("if (captureSeedsNewReport(useDraftReportStore.getState().draft)) startFromCapture(captured)")
    expect(land).toContain("else addCapture(captured)")
    expect(strip).toContain('kind === "capture" ? () => camera.capture({ orientation: "portrait" }) : () => camera.pickFromLibrary()')
    expect(strip).toContain('onPress={() => run("capture")}')
    expect(strip).toContain('onPress={() => run("library")}')
  })
})

describe("the Send footer", () => {
  it("is drawn only on the compose screen, never over the camera start", () => {
    const body = reportFlowPart("../ReportFlowBody.tsx").replace(/\s+/g, " ")
    expect(body).toContain('{step === "compose" ? ( <KeyboardPinnedFooter style={styles.footer}>')
    expect((body.match(/<KeyboardPinnedFooter/g) ?? []).length).toBe(1)
  })
})

describe("the compose scroller", () => {
  it("keeps its ref and lets a tap land on a control while the keyboard is up", () => {
    const body = reportFlowPart("../ReportFlowBody.tsx")
    const scroll = body.slice(body.indexOf("<ScrollView"), body.indexOf(">", body.indexOf("<ScrollView")))
    expect(scroll).toContain("ref={scrollRef}")
    expect(scroll).toContain('keyboardShouldPersistTaps="handled"')
  })
})

describe("the liveness predicates, exhaustively", () => {
  const bools = [false, true] as const
  const steps = ["capture", "compose"] as const

  it("runs the camera session for exactly one input combination", () => {
    const live: string[] = []
    for (const step of steps)
      for (const mounted of bools)
        for (const covered of bools)
          for (const isReportView of bools)
            if (viewfinderSessionActive(step, mounted, covered, isReportView)) live.push(`${step}/${mounted}/${covered}/${isReportView}`)
    expect(live).toEqual(["capture/true/false/true"])
  })

  it("offers the resume grace exactly when the session would run but for the view, for every input", () => {
    for (const step of steps)
      for (const mounted of bools)
        for (const covered of bools)
          for (const isReportView of bools)
            expect(
              viewfinderResumeGraceEligible(step, mounted, covered, isReportView),
              `${step}/${mounted}/${covered}/${isReportView}`,
            ).toBe(!isReportView && viewfinderSessionActive(step, mounted, covered, true))
  })

  it("gates the pick layer on the same two liveness inputs as the camera, so the two cannot drift", () => {
    for (const covered of bools) {
      for (const live of bools) {
        expect(pickLayerVisible(true, covered, live)).toBe(viewfinderSessionActive("capture", true, covered, live))
        expect(pickLayerVisible(false, covered, live)).toBe(false)
      }
    }
  })
})

describe("the pick layer's state (source-pinned)", () => {
  const hook = reportFlowPart("usePickLayer.ts")

  it("is fed the body's liveness inputs", () => {
    expect(reportFlowPart("../ReportFlowBody.tsx")).toMatch(
      /usePickLayer\(\{\s*hasMedia,\s*stackNonEmpty,\s*runActive\s*\}\)/,
    )
  })

  it("does NOT clear `picking` on detach - only open, confirm and cancel set it, so a tab switch keeps the picker", () => {
    expect(hook.match(/setPicking\(/g) ?? []).toHaveLength(3)
    expect(hook).toContain("const openPicker = useCallback(() => setPicking(true), [])")
    expect(hook).toContain("const onPickCancel = useCallback(() => setPicking(false), [])")
    expect(/const onPickConfirm = useCallback\([\s\S]*?\}, \[\]\)/.exec(hook)?.[0] ?? "").toContain("setPicking(false)")
    expect(hook).not.toMatch(/(runActive|view !== "report")[^\n]*setPicking/)
  })
})

describe("retired wizard copy stays out of the catalogs", () => {
  it("carries no progress-rail, viewfinder-cancel or camera GPS copy in any locale", () => {
    for (const locale of ["en", "es", "de", "ko"] as const) {
      const wizard = JSON.parse(
        readFileSync(new URL(`../../i18n/locales/${locale}/report-wizard.json`, import.meta.url), "utf8"),
      ) as { header?: Record<string, string>; capture?: Record<string, string> }
      expect(wizard.header?.progress, locale).toBeUndefined()
      expect(wizard.capture?.viewfinder_cancel_a11y, locale).toBeUndefined()
      const camera = JSON.parse(
        readFileSync(new URL(`../../i18n/locales/${locale}/mobile-report-camera.json`, import.meta.url), "utf8"),
      ) as Record<string, unknown>
      expect(camera.gps, locale).toBeUndefined()
      expect(camera.shutter, locale).toBeDefined()
    }
  })
})
