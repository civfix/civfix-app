import { useState } from "react"
import { afterEach, describe, expect, it } from "vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { SectionTabs } from "./section-tabs"

afterEach(cleanup)

const TABS = [
  { value: "registration", label: "Registration" },
  { value: "attendance", label: "Attendance" },
  { value: "page", label: "Sign-up page" },
] as const

function Harness() {
  const [value, setValue] = useState<(typeof TABS)[number]["value"]>("registration")
  return <SectionTabs label="Sections" tabs={TABS} value={value} onChange={setValue} />
}

describe("SectionTabs", () => {
  it("is one tab stop whose arrows move the selection, wrapping at the ends", async () => {
    const user = userEvent.setup()
    render(<Harness />)
    screen.getByRole("tablist", { name: "Sections" })
    const tab = (name: string) => screen.getByRole("tab", { name })

    expect(tab("Registration").tabIndex).toBe(0)
    expect(tab("Attendance").tabIndex).toBe(-1)

    await user.tab()
    expect(document.activeElement).toBe(tab("Registration"))
    await user.keyboard("{ArrowRight}")
    expect(document.activeElement).toBe(tab("Attendance"))
    expect(tab("Attendance").getAttribute("aria-selected")).toBe("true")
    expect(tab("Registration").getAttribute("aria-selected")).toBe("false")

    await user.keyboard("{End}")
    expect(tab("Sign-up page").getAttribute("aria-selected")).toBe("true")
    await user.keyboard("{ArrowRight}")
    expect(document.activeElement).toBe(tab("Registration"))
    await user.keyboard("{ArrowLeft}")
    expect(document.activeElement).toBe(tab("Sign-up page"))
    await user.keyboard("{Home}")
    expect(tab("Registration").getAttribute("aria-selected")).toBe("true")
  })

  it("draws the selected tab on a lozenge with no underline", () => {
    render(<Harness />)
    const selected = screen.getByRole("tab", { name: "Registration" })
    expect(selected.className).toContain("bg-console-quiet")
    expect(selected.className).not.toContain("border-b")
    expect(screen.getByRole("tab", { name: "Attendance" }).className).toContain("text-console-ink-2")
  })
})
