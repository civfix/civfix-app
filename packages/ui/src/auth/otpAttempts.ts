import { ErrorCode, appErrorCode } from "@civfix/contract"

/**
 * The server accepts three wrong codes per issued code (civfix-backend `OTP_MAX_ATTEMPTS`) and rejects
 * every later one as invalid, so the client counts the same three: past them, a fourth try can only fail
 * and the honest next step is a new code.
 */
export const OTP_MAX_ATTEMPTS = 3

export interface OtpAttemptState {
  attempts: number
  locked: boolean
}

export const OTP_ATTEMPTS_START: OtpAttemptState = { attempts: 0, locked: false }

export type OtpFailure = "wrong" | "rate_limited" | "other"

export function otpAfterFailure(state: OtpAttemptState, failure: OtpFailure): OtpAttemptState {
  if (failure === "rate_limited") return { attempts: state.attempts, locked: true }
  if (failure === "other") return state
  const attempts = state.attempts + 1
  return { attempts, locked: attempts >= OTP_MAX_ATTEMPTS }
}

export function otpTriesLeft(state: OtpAttemptState): number {
  return Math.max(0, OTP_MAX_ATTEMPTS - state.attempts)
}

/** A malformed code and a wrong one mean the same thing to the person typing it. */
export function otpFailureOf(err: unknown): OtpFailure {
  const code = appErrorCode(err)
  if (code === ErrorCode.UNAUTHORIZED || code === ErrorCode.VALIDATION) return "wrong"
  if (code === ErrorCode.RATE_LIMITED) return "rate_limited"
  return "other"
}

const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function isPlausibleEmail(raw: string): boolean {
  return EMAIL_SHAPE.test(raw.trim())
}
