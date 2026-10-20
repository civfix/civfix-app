import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanup, render, screen } from "@testing-library/react"

vi.mock("@civfix/ui/i18n", async () => {
  const { makeI18nMock } = await import("@/components/console/__testing__/i18n-mock")
  return makeI18nMock()
})

import { DetailShell } from "@/components/detail-shell"

afterEach(() => {
  cleanup()
})

describe("DetailShell", () => {
  it("offers the map through the wordmark, since most visitors arrive from an email or a printed code", () => {
    render(<DetailShell>content</DetailShell>)
    const home = screen.getByRole("link", { name: "detail.home" })
    expect(home.getAttribute("href")).toMatch(/^\/map\/?$/)
    expect(screen.queryByText("detail.back")).toBeNull()
  })

  it("puts the page in a main landmark", () => {
    render(<DetailShell>content</DetailShell>)
    expect(screen.getByRole("main").textContent).toBe("content")
  })
})
