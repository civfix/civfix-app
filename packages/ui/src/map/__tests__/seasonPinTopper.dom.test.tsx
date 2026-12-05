import { describe, expect, it, vi } from "vitest"
import { render } from "@testing-library/react"
import type { ReactNode } from "react"
import type * as Season from "../../theme/season"
import { seasonLook } from "../../theme/season"
import { BlendPin } from "../pins/BlendPin"
import { ClusterBubble } from "../pins/ClusterBubble"
import { EventPin } from "../pins/EventPin"
import { TeardropPin } from "../pins/TeardropPin"
import { eventPinTarget, pinAppearanceFor, reportPinTarget } from "../pins/appearance"

vi.mock("../../theme/season", async (importOriginal) => ({
  ...(await importOriginal<typeof Season>()),
  ACTIVE_SEASON: "christmas",
}))

vi.mock("react-native-svg", async () => (await import("./seasonPinSvg")).seasonPinSvgModule)

// The real typography loads lucide's native build, which vitest cannot parse.
vi.mock("../../typography", () => ({
  Text: ({ children }: { children?: ReactNode }) => <span>{children}</span>,
  Icon: () => <i data-testid="pin-badge-icon" />,
  iconMap: { Check: "Check", Plus: "Plus" },
}))

const ornament = seasonLook("christmas")?.ornament?.light
if (!ornament) throw new Error("christmas has no ornament")
const reportFill = pinAppearanceFor(reportPinTarget("trash"), "light").fill
const eventFill = pinAppearanceFor(eventPinTarget("cleanup"), "light").fill

function attrs(root: Element, selector: string, name: "fill" | "stroke"): string[] {
  return [...root.querySelectorAll(selector)].map((el) => el.getAttribute(name) ?? "")
}

/** Cap and hanger: a cap-colored rect and the hanger loop stroked in the cap color. */
function expectOrnament(root: Element) {
  expect(attrs(root, "rect", "fill")).toContain(ornament?.cap)
  expect(attrs(root, "circle", "stroke")).toContain(ornament?.cap)
}

/** Every painted area is the category fill, the cap or nothing, so there is no snow anywhere. */
function expectOnlyFills(root: Element, allowed: readonly string[]) {
  const painted = attrs(root, "[fill]", "fill")
  expect(painted.length).toBeGreaterThan(0)
  for (const fill of painted) expect(allowed, fill).toContain(fill)
}

describe("T8: map pins hang like ornaments for christmas", () => {
  it("a report pin wears the cap and hanger, and no snow", () => {
    const { container } = render(<TeardropPin category="trash" />)
    expectOrnament(container)
    expectOnlyFills(container, [reportFill, ornament.cap, "none"])
  })

  it("an event pin wears the cap and hanger, and no snow", () => {
    const { container } = render(<EventPin />)
    expectOrnament(container)
    expectOnlyFills(container, [eventFill, ornament.cap, "none"])
  })

  it("an event pin with reports on it wears the cap and hanger, and no snow", () => {
    const { container } = render(<BlendPin count={3} />)
    expectOrnament(container)
    expectOnlyFills(container, [eventFill, ornament.cap, "none"])
  })

  it("a cluster wears the cap and hanger, and no snow", () => {
    const { container } = render(<ClusterBubble count={12} />)
    expectOrnament(container)
    expectOnlyFills(container, [ornament.cap, "none"])
  })
})
