import { describe, expect, it, vi } from "vitest"
import { render, screen } from "@testing-library/react"
import type { ReactNode } from "react"
import type * as Season from "../../theme/season"
import { SeasonHat } from "../../primitives/SeasonHat"
import { BlendPin } from "../pins/BlendPin"
import { ClusterBubble } from "../pins/ClusterBubble"
import { EventPin } from "../pins/EventPin"
import { TeardropPin } from "../pins/TeardropPin"

vi.mock("../../theme/season", async (importOriginal) => ({
  ...(await importOriginal<typeof Season>()),
  ACTIVE_SEASON: "none",
}))

vi.mock("react-native-svg", async () => (await import("./seasonPinSvg")).seasonPinSvgModule)

// The real typography loads lucide's native build, which vitest cannot parse.
vi.mock("../../typography", () => ({
  Text: ({ children }: { children?: ReactNode }) => <span>{children}</span>,
  Icon: () => <i data-testid="pin-badge-icon" />,
  iconMap: { Check: "Check", Plus: "Plus" },
}))

/** The pin's box and viewBox on main: the tip sits on the box's bottom edge, where the marker anchors. */
function expectMainPinBox(root: Element, width: number) {
  const svg = root.querySelector("svg")
  expect(svg?.getAttribute("width")).toBe(String(width))
  expect(svg?.getAttribute("height")).toBe(String(width * (76 / 64)))
  expect(svg?.getAttribute("viewBox")).toBe("0 0 64 76")
}

function expectNoTopper(root: Element) {
  expect(root.querySelectorAll("rect, circle, line")).toHaveLength(0)
}

describe("T9: with the season off, pins are main's", () => {
  it("a report pin has no topper and main's box, at rest and active, with its badge on the corner", () => {
    const rest = render(<TeardropPin category="trash" badge="plus" />)
    expectNoTopper(rest.container)
    expectMainPinBox(rest.container, 38)
    const badge = screen.getByTestId("pin-badge-icon").parentElement as HTMLElement
    expect(getComputedStyle(badge).top).toBe("-2px")
    rest.unmount()

    const active = render(<TeardropPin category="trash" active />)
    expectNoTopper(active.container)
    expectMainPinBox(active.container, 50)
  })

  it("an event pin has no topper and main's box", () => {
    const { container } = render(<EventPin badge="check" />)
    expectNoTopper(container)
    expectMainPinBox(container, 38)
    const badge = screen.getByTestId("pin-badge-icon").parentElement as HTMLElement
    expect(getComputedStyle(badge).top).toBe("-2px")
  })

  it("an event pin with reports on it has no topper, main's box, and its count on the corner", () => {
    const { container } = render(<BlendPin count={3} />)
    expectNoTopper(container)
    expectMainPinBox(container, 38)
    const count = screen.getByText("3").parentElement as HTMLElement
    expect(getComputedStyle(count).top).toBe("-3px")
  })

  it("a cluster has no topper and main's size", () => {
    const { container } = render(<ClusterBubble count={12} />)
    expect(container.querySelector("svg")).toBeNull()
    const bubble = screen.getByText("12").parentElement as HTMLElement
    expect(getComputedStyle(bubble).width).toBe("40px")
    expect(getComputedStyle(bubble).height).toBe("40px")
  })
})

describe("T10: with the season off, the wordmark hat", () => {
  it("renders nothing", () => {
    const { container } = render(<SeasonHat size={24} scheme="light" />)
    expect(container.firstElementChild).toBeNull()
  })
})
