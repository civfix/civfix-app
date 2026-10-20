"use client"

import { stripTrailingSlashes } from "@civfix/ui/helpers"
import { createApiClient, type ApiClient } from "@civfix/contract/client"

import { getCsrfToken, useAuthStore, waitForSessionSettled } from "@/store/auth-store"

const LOCAL_API_URL = "http://localhost:8080"

/** NEXT_PUBLIC_ vars are inlined into the static export, so changing this needs a rebuild. */
const CONFIGURED_API_URL = process.env.NEXT_PUBLIC_API_URL

export const API_BASE_URL: string =
  CONFIGURED_API_URL === undefined ? LOCAL_API_URL : stripTrailingSlashes(CONFIGURED_API_URL)

/**
 * The Next prerender of the shell has no window, so this falls back to globalThis.fetch and module
 * evaluation never throws.
 */
function resolveFetch(): typeof fetch {
  if (typeof window !== "undefined" && typeof window.fetch === "function") {
    return window.fetch.bind(window)
  }
  return globalThis.fetch
}

/**
 * An optimistic boot restores "authenticated" from the snapshot with no CSRF token until the session
 * check lands, so a mutation in that window would get a silent 403. It waits for the check to settle
 * (bounded by SESSION_SETTLE_TIMEOUT_MS); an expired session or a timeout still has no token and fails
 * through the normal error path. No deadlock: GET /auth/session is csrf:false and never enters here.
 */
export async function resolveCsrfToken(): Promise<string | undefined> {
  if (useAuthStore.getState().optimistic) await waitForSessionSettled()
  return getCsrfToken()
}

let confirmingSignOut: Promise<void> | null = null

/**
 * A 401 does not always mean the session ended: DELETE /me answers a wrong confirmation code with 401 while the
 * cookie is still good, and clearing on that showed the person signed out mid-deletion. The local session is
 * cleared once GET /auth/session (which answers 200 either way) says it is gone, or cannot be reached, which
 * keeps the old behaviour for a dead backend. One check at a time.
 */
export function confirmSessionEnded(client: Pick<ApiClient, "session">, clear: () => void): Promise<void> {
  if (confirmingSignOut) return confirmingSignOut
  confirmingSignOut = client
    .session()
    .then(
      (res) => {
        if (!res.authenticated) clear()
      },
      () => clear(),
    )
    .finally(() => {
      confirmingSignOut = null
    })
  return confirmingSignOut
}

/** Safe to import on the server: createApiClient performs no I/O until a method is called. */
export const api: ApiClient = createApiClient({
  baseURL: API_BASE_URL,
  fetchImpl: resolveFetch(),
  defaultHeaders: {
    "x-client": "web",
  },
  getCsrfToken: resolveCsrfToken,
  onUnauthorized: () => void confirmSessionEnded(api, () => useAuthStore.getState().clear()),
})

