import { describe, expect, it } from "vitest"
import {
  OTP_ATTEMPTS_START,
  OTP_MAX_ATTEMPTS,
  isPlausibleEmail,
  otpAfterFailure,
  otpFailureOf,
  otpTriesLeft,
} from "../otpAttempts"

describe("otp attempts", () => {
  it("locks after the server's three wrong codes, counting down the tries left", () => {
    let state = OTP_ATTEMPTS_START
    expect(otpTriesLeft(state)).toBe(OTP_MAX_ATTEMPTS)
    state = otpAfterFailure(state, "wrong")
    expect(state).toEqual({ attempts: 1, locked: false })
    expect(otpTriesLeft(state)).toBe(2)
    state = otpAfterFailure(otpAfterFailure(state, "wrong"), "wrong")
    expect(state.locked).toBe(true)
    expect(otpTriesLeft(state)).toBe(0)
  })

  it("locks at once on a rate limit, and does not spend a try on a network failure", () => {
    expect(otpAfterFailure(OTP_ATTEMPTS_START, "rate_limited")).toEqual({ attempts: 0, locked: true })
    expect(otpAfterFailure(OTP_ATTEMPTS_START, "other")).toBe(OTP_ATTEMPTS_START)
  })

  it("reads a wrong or malformed code as wrong and a 429 as rate limited", () => {
    expect(otpFailureOf({ name: "AppError", code: "UNAUTHORIZED", message: "x" })).toBe("wrong")
    expect(otpFailureOf({ name: "AppError", code: "VALIDATION", message: "x" })).toBe("wrong")
    expect(otpFailureOf({ name: "AppError", code: "RATE_LIMITED", message: "x" })).toBe("rate_limited")
    expect(otpFailureOf(new TypeError("Failed to fetch"))).toBe("other")
  })

  it("accepts an address with a domain and rejects one without", () => {
    expect(isPlausibleEmail(" a@b.co ")).toBe(true)
    expect(isPlausibleEmail("a@b")).toBe(false)
    expect(isPlausibleEmail("ab.co")).toBe(false)
  })
})
