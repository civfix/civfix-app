import { afterEach, describe, expect, it } from "vitest"
import { cleanup, render, screen } from "@testing-library/react"

import { ConsoleButton } from "./button"
import type { ConsoleButtonVariant } from "./button"

afterEach(cleanup)

const FILLED: readonly ConsoleButtonVariant[] = ["primary", "destructive"]

describe("ConsoleButton", () => {
  it("draws disabled as the quiet fill with tertiary ink for every filled variant, never as opacity", () => {
    for (const variant of FILLED) {
      render(
        <ConsoleButton variant={variant} disabled>
          {variant}
        </ConsoleButton>,
      )
      const classes = screen.getByRole("button", { name: variant }).className
      expect(classes, variant).toContain("disabled:bg-console-quiet")
      expect(classes, variant).toContain("disabled:text-console-ink-3")
      expect(classes, variant).not.toMatch(/opacity-50/)
    }
  })

  it("keeps a disabled ghost bare, in tertiary ink", () => {
    render(
      <ConsoleButton variant="ghost" disabled>
        ghost
      </ConsoleButton>,
    )
    const classes = screen.getByRole("button", { name: "ghost" }).className
    expect(classes).toContain("disabled:text-console-ink-3")
    expect(classes).not.toContain("disabled:bg-console-quiet")
  })

  it("draws secondary and outline as the app's white outlined pill", () => {
    for (const variant of ["secondary", "outline"] as const) {
      render(<ConsoleButton variant={variant}>{variant}</ConsoleButton>)
      const classes = screen.getByRole("button", { name: variant }).className.split(/\s+/)
      expect(classes, variant).toContain("bg-console-surface")
      expect(classes, variant).toContain("rounded-pill")
      expect(classes, variant).toContain("border-console-line-strong")
      expect(classes, variant).toContain("disabled:text-console-ink-3")
      expect(classes.join(" "), variant).not.toMatch(/opacity-50/)
    }
  })
})
