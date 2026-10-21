import { afterEach, describe, expect, it } from "vitest"
import { act, cleanup, render, screen } from "@testing-library/react"

import { ConsoleTopbar } from "./topbar"

afterEach(() => {
  cleanup()
  Object.defineProperty(window, "scrollY", { configurable: true, value: 0 })
})

function header(): HTMLElement {
  return screen.getByRole("banner")
}

describe("ConsoleTopbar on a phone", () => {
  it("is the app's detail toolbar: a 24pt chevron on a 44pt box at the frame's side, the title in title3", () => {
    render(
      <ConsoleTopbar
        compact
        title="Team"
        subtitle="Echo Park Lake Saturday sweep"
        back={{ label: "Back to the event", href: "/manage/events/e1/" }}
      />,
    )
    const back = screen.getByRole("link", { name: "Back to the event" })
    expect(back.className).toContain("h-11 w-11")
    expect(back.className).toContain("-ml-token-3")
    expect(back.querySelector("svg")?.getAttribute("class")).toContain("h-6 w-6")
    expect(back.parentElement?.className).toContain("px-[14px]")
    expect(screen.getByRole("heading", { level: 1, name: "Team" }).className).toContain("text-title3")
    expect(screen.getByText("Echo Park Lake Saturday sweep")).toBeTruthy()
  })

  it("draws no hairline at rest and the scroll-edge hairline once content is under it", () => {
    render(<ConsoleTopbar compact title="Team" back={{ label: "Back", href: "/manage/" }} />)
    expect(header().className).toContain("border-transparent")
    act(() => {
      Object.defineProperty(window, "scrollY", { configurable: true, value: 120 })
      window.dispatchEvent(new Event("scroll"))
    })
    expect(header().className).toContain("border-console-line")
    expect(header().className).not.toContain("border-transparent")
  })

  it("leaves the console for the app with a plain link", () => {
    render(<ConsoleTopbar compact title="Events you host" back={{ label: "civfix home", href: "/" }} />)
    expect(screen.getByRole("link", { name: "civfix home" }).getAttribute("href")).toBe("/")
  })
})
