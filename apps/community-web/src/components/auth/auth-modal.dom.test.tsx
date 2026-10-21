import * as React from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import type * as ApiModule from "@/lib/api"

const otpRequest = vi.fn<(...args: unknown[]) => unknown>()
const otpVerify = vi.fn<(...args: unknown[]) => unknown>()
const focusCode = vi.fn()

vi.mock("@civfix/ui/i18n", async () => {
  const { makeI18nMock } = await import("@/components/console/__testing__/i18n-mock")
  return makeI18nMock()
})

// The steps and the sheet are the shared @civfix/ui sign-in (their typing and autofill rules are tested
// there); this file tests the web container: when it verifies and where focus goes after a wrong code.
vi.mock("@civfix/ui", async () => {
  const attempts = await import("../../../../../packages/ui/src/auth/otpAttempts")
  type CodeStepProps = {
    code: string
    onVerify: (code: string) => void
    verifying: boolean
    error?: string | null
    codeRef?: React.Ref<{ focus: () => void }>
  }
  function SignInCodeStep({ code, onVerify, verifying, error, codeRef }: CodeStepProps) {
    React.useImperativeHandle(codeRef, () => ({ focus: focusCode }), [])
    return (
      <div>
        <output aria-label="code">{code}</output>
        {error ? <p role="alert">{error}</p> : null}
        <button type="button" disabled={verifying} onClick={() => onVerify("123456")}>
          complete
        </button>
      </div>
    )
  }
  return {
    ...attempts,
    signInTitle: () => "title",
    ModalCardSheet: ({ visible, children }: { visible: boolean; children: React.ReactNode }) =>
      visible ? <div role="dialog">{children}</div> : null,
    SignInChoices: ({ onEmail }: { onEmail: () => void }) => (
      <button type="button" onClick={onEmail}>
        email
      </button>
    ),
    SignInEmailStep: ({
      email,
      onEmailChange,
      onSubmit,
    }: {
      email: string
      onEmailChange: (next: string) => void
      onSubmit: () => void
    }) => (
      <div>
        <input aria-label="email" value={email} onChange={(e) => onEmailChange(e.target.value)} />
        <button type="button" onClick={onSubmit}>
          send
        </button>
      </div>
    ),
    SignInCodeStep,
  }
})

vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof ApiModule>()),
  API_BASE_URL: "http://api.test",
  api: {
    otpRequest: (...args: unknown[]) => otpRequest(...args),
    otpVerify: (...args: unknown[]) => otpVerify(...args),
  },
}))

vi.mock("@/hooks/use-auth", () => ({ useRefreshSession: () => async () => true }))

const { AuthModal } = await import("@/components/auth/auth-modal")
const { useUiStore } = await import("@/store/ui-store")

async function openAtCodeStep() {
  render(<AuthModal />)
  act(() => useUiStore.getState().setAuthModalOpen(true))
  fireEvent.click(screen.getByText("email"))
  fireEvent.change(screen.getByLabelText("email"), { target: { value: " a@b.co " } })
  await act(async () => {
    fireEvent.click(screen.getByText("send"))
  })
}

beforeEach(() => {
  otpRequest.mockReset().mockResolvedValue({ resendAfterSec: 30 })
  otpVerify.mockReset()
  focusCode.mockReset()
})

afterEach(() => {
  act(() => useUiStore.getState().setAuthModalOpen(false))
  cleanup()
})

describe("AuthModal one-time code", () => {
  it("verifies the code the moment it is complete, with no deferred timer", async () => {
    otpVerify.mockReturnValue(new Promise(() => {}))
    await openAtCodeStep()
    fireEvent.click(screen.getByText("complete"))
    expect(otpVerify).toHaveBeenCalledWith({ email: "a@b.co", code: "123456" })
  })

  it("clears the code and returns focus to it after a wrong code, once the verify settles", async () => {
    otpVerify.mockRejectedValue(Object.assign(new Error("bad"), { name: "AppError", code: "UNAUTHORIZED" }))
    await openAtCodeStep()
    expect(focusCode).not.toHaveBeenCalled()
    await act(async () => {
      fireEvent.click(screen.getByText("complete"))
    })
    expect(screen.getByLabelText("code").textContent).toBe("")
    expect(screen.getByRole("alert").textContent).toBe("code.wrong")
    expect((screen.getByText("complete") as HTMLButtonElement).disabled).toBe(false)
    expect(focusCode).toHaveBeenCalled()
  })

  it("does not pull focus back into a code the server has locked", async () => {
    otpVerify.mockRejectedValue(Object.assign(new Error("slow down"), { name: "AppError", code: "RATE_LIMITED" }))
    await openAtCodeStep()
    await act(async () => {
      fireEvent.click(screen.getByText("complete"))
    })
    expect(focusCode).not.toHaveBeenCalled()
  })
})
