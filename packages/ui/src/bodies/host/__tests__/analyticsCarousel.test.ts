import { existsSync, readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { surfaceSource } from "../../../__tests__/sourceGuards"
import { carouselPage } from "../analyticsModel"

const BAR_CHART = readFileSync(new URL("../../../charts/BarChart.tsx", import.meta.url), "utf8")

const MEASURE = readFileSync(
  new URL("../../../charts/useMeasuredWidth.ts", import.meta.url),
  "utf8",
)

const DASHBOARD = readFileSync(new URL("../EventDashboardBody.tsx", import.meta.url), "utf8")

const ANALYTICS_BODY = surfaceSource("eventAnalytics")

describe("the numbers behind a carousel page", () => {
  it("lands on the page whose width the container measured", () => {
    expect(carouselPage(0, 320, 4)).toBe(0)
    expect(carouselPage(320, 320, 4)).toBe(1)
    expect(carouselPage(960, 320, 4)).toBe(3)
  })

  it("never divides by an unmeasured width", () => {
    expect(carouselPage(640, 0, 4)).toBe(0)
    expect(carouselPage(640, Number.NaN, 4)).toBe(0)
    expect(carouselPage(Number.NaN, 320, 4)).toBe(0)
  })

  it("clamps a rubber-band overscroll to a real page", () => {
    expect(carouselPage(-80, 320, 4)).toBe(0)
    expect(carouselPage(9_999, 320, 4)).toBe(3)
    expect(carouselPage(320, 320, 0)).toBe(0)
  })
})

describe("the dashboard no longer carries an analytics carousel", () => {
  it("has deleted the card and sends the host to the analytics screen from one row", () => {
    expect(existsSync(new URL("../dashboard/AnalyticsCarouselCard.tsx", import.meta.url))).toBe(false)
    expect(DASHBOARD).not.toContain("AnalyticsCarouselCard")
    expect(DASHBOARD).toContain('push({ kind: "host-analytics" })')
  })
})

describe("the chart primitives size themselves from what a parent measured", () => {
  it("lets a horizontal bar row take a measured width instead of a percentage", () => {
    expect(BAR_CHART).toContain("const measured = width > 0 ? width : null")
    expect(BAR_CHART).toContain("measured ? { width: measured } : null")
    expect(BAR_CHART).toContain("barFraction(bar.value, max) * measured")
    expect(BAR_CHART).toContain("<View key={bar.key} style={styles.row}>")
  })

  it("measures inside the padded card on the full analytics page, not outside it", () => {
    expect(ANALYTICS_BODY).toContain("useMeasuredWidth")
    expect(ANALYTICS_BODY.match(/onLayout=\{onLayout\}/g) ?? []).toHaveLength(3)
    expect(ANALYTICS_BODY).not.toContain("chartWidth")
    expect(ANALYTICS_BODY).not.toContain("Dimensions")
    expect(MEASURE).not.toContain("Dimensions")
  })
})
