import * as React from "react"
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { UserDTO } from "@civfix/contract"

import type * as ApiModule from "@/lib/api"

const logout = vi.fn<(...args: unknown[]) => unknown>()

vi.mock("@civfix/ui/i18n", async () => {
  const { makeI18nMock } = await import("@/components/console/__testing__/i18n-mock")
  return makeI18nMock()
})
// The fields and actions are the shared @civfix/ui form; this file tests the web container around them.
vi.mock("@civfix/ui", () => ({
  Text: ({ children, nativeID }: { children: React.ReactNode; nativeID?: string }) => <h2 id={nativeID}>{children}</h2>,
  useLayoutMode: () => "compact",
  useFirstRunForm: () => ({}),
  FirstRunFields: () => <input aria-label="handle" />,
  FirstRunActions: ({ onSignOut }: { onSignOut: () => void }) => (
    <button type="button" onClick={onSignOut}>
      sign_out
    </button>
  ),
}))
vi.mock("@/hooks/use-profile-registration", () => ({
  useFirstRunRequired: () => true,
}))
vi.mock("@/hooks/use-visual-viewport-shift", () => ({ useVisualViewportShift: () => 0 }))
vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof ApiModule>()),
  api: { logout: (...args: unknown[]) => logout(...args) },
}))

const { FirstRunGate } = await import("./first-run-gate")
const { SignOutFailureNotice } = await import("@/components/auth/sign-out-failure-notice")
const { Z_SESSION_ALERT } = await import("@/styles/z-layers")
const { useAuthStore } = await import("@/store/auth-store")
const { useSignOutRetryStore } = await import("@/store/sign-out-retry-store")

const NEW_USER: UserDTO = {
  id: "11111111-1111-4111-8111-111111111111",
  displayName: "Ada Lovelace",
  handle: "ada",
  role: "citizen",
  locale: "en",
  profileComplete: false,
  createdAt: "2026-01-01T00:00:00.000Z",
}

function renderWithQuery(ui: React.ReactElement) {
  return render(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>)
}

function renderAppLayers(): void {
  renderWithQuery(
    <div>
      <FirstRunGate />
      <SignOutFailureNotice />
    </div>,
  )
}

beforeEach(() => {
  logout.mockReset()
  window.localStorage.clear()
  useSignOutRetryStore.setState({ pending: false, failed: false })
  useAuthStore.getState().setSession({ user: NEW_USER, csrfToken: "csrf-a" })
})

afterEach(() => {
  cleanup()
  useAuthStore.getState().clear()
})

describe("FirstRunGate as a blocking dialog", () => {
  it("makes the app behind it inert and moves focus into the dialog, then restores both", () => {
    const { unmount } = renderWithQuery(
      <div>
        <button type="button">behind</button>
        <FirstRunGate />
      </div>,
    )
    const behind = screen.getByText("behind")
    expect(behind.hasAttribute("inert")).toBe(true)
    expect(screen.getByRole("dialog").contains(document.activeElement)).toBe(true)
    unmount()
    expect(behind.hasAttribute("inert")).toBe(false)
  })

})

describe("a failed sign-out from the first-run gate", () => {
  it("shows its notice above the full-screen gate, with the retry reachable", async () => {
    logout.mockRejectedValue(new TypeError("Failed to fetch"))
    renderAppLayers()
    const gate = screen.getByRole("dialog")

    await act(async () => {
      fireEvent.click(within(gate).getByRole("button", { name: "sign_out" }))
    })

    const notice = await screen.findByRole("alert")
    expect(gate.contains(notice)).toBe(false)
    expect(notice.parentElement).toBe(document.body)
    expect(notice.className).toContain("z-session-alert")
    expect(Z_SESSION_ALERT).toBeGreaterThan(Number(gate.style.zIndex))

    const retry = within(notice).getByRole("button", { name: "sign_out_failed.retry" }) as HTMLButtonElement
    expect(retry.disabled).toBe(false)
    await act(async () => {
      fireEvent.click(retry)
    })
    expect(logout).toHaveBeenCalledTimes(2)
  })

  it("moves keyboard focus out of the gate's trap to the notice, and back to the gate on dismiss", async () => {
    logout.mockRejectedValue(new TypeError("Failed to fetch"))
    renderAppLayers()
    const gate = screen.getByRole("dialog")
    const signOut = within(gate).getByRole("button", { name: "sign_out" })
    signOut.focus()

    await act(async () => {
      fireEvent.click(signOut)
    })

    const notice = await screen.findByRole("alert")
    const retry = within(notice).getByRole("button", { name: "sign_out_failed.retry" })
    const close = within(notice).getByRole("button", { name: "close" })
    expect(document.activeElement).toBe(retry)

    // The gate's trap listens on its own card; Tab inside the notice must not be pulled back into it.
    close.focus()
    expect(fireEvent.keyDown(close, { key: "Tab" })).toBe(true)
    expect(close.closest("[inert]")).toBeNull()

    fireEvent.click(close)
    expect(screen.queryByRole("alert")).toBeNull()
    expect(document.activeElement).toBe(signOut)
  })

  it("keeps a notice already on screen when the gate opens out of the gate's inert layer", () => {
    useSignOutRetryStore.setState({ failed: true })
    renderAppLayers()

    const notice = screen.getByRole("alert")
    expect(notice.hasAttribute("inert")).toBe(false)
  })
})
