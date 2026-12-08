import { describe, expect, it, vi } from "vitest"
import { render } from "@testing-library/react"
import type { ReactNode } from "react"
import type * as Season from "../../theme/season"
import { pinArtHeight } from "../pins/PinSvg"
import { pinHeadroom } from "../pins/SeasonPinTopper"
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

describe("pinArtHeight with the season off", () => {
  it.each([26, 30, 34, 38])("is main's height for a %i px pin, with no headroom", (size) => {
    expect(pinHeadroom(size)).toBe(0)
    expect(pinArtHeight(size)).toBe(size * (76 / 64))
    const { container } = render(<TeardropPin category="trash" size={size} />)
    expect(container.querySelector("svg")?.getAttribute("height")).toBe(String(pinArtHeight(size)))
  })
})
