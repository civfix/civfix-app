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
