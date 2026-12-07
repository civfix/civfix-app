import { describe, expect, it, vi } from "vitest"
import { render } from "@testing-library/react"
import type { ReactNode } from "react"
import type * as Season from "../../theme/season"
import { EventPin } from "../pins/EventPin"
import { pinArtHeight } from "../pins/PinSvg"
import { pinHeadroom } from "../pins/SeasonPinTopper"
import { ACTIVE_PIN_SIZE, TeardropPin } from "../pins/TeardropPin"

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

function renderedHeight(root: Element): string | null | undefined {
  return root.querySelector("svg")?.getAttribute("height")
}

// The phone's onboarding stands each pin on its spot by this height, so it has to be the art's, cap included.
describe("pinArtHeight with the season's topper on", () => {
  it.each([26, 30, 34, 38])("is the rendered height of a %i px report pin", (size) => {
    const { container } = render(<TeardropPin category="trash" size={size} />)
    expect(renderedHeight(container)).toBe(String(pinArtHeight(size)))
  })

  it("is the rendered height of an event pin and of an active pin", () => {
    const event = render(<EventPin size={34} />)
    expect(renderedHeight(event.container)).toBe(String(pinArtHeight(34)))
    event.unmount()

    const active = render(<TeardropPin category="trash" active />)
    expect(renderedHeight(active.container)).toBe(String(pinArtHeight(50)))
  })

  // The Track stage lifts its selected pin by this width's extra headroom.
  it("draws an active pin ACTIVE_PIN_SIZE wide, whatever its size", () => {
    const { container } = render(<TeardropPin category="trash" size={30} active />)
    const svg = container.querySelector("svg")
    expect(svg?.getAttribute("width")).toBe(String(ACTIVE_PIN_SIZE))
    expect(svg?.getAttribute("height")).toBe(String(pinArtHeight(ACTIVE_PIN_SIZE)))
  })

  it("is main's pin height plus the topper's headroom", () => {
    expect(pinHeadroom(38)).toBeGreaterThan(0)
    expect(pinArtHeight(38) - pinHeadroom(38)).toBeCloseTo(38 * (76 / 64), 10)
  })
})
