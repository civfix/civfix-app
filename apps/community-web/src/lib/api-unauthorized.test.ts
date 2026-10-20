import { describe, expect, it, vi } from "vitest"
import { confirmSessionEnded } from "./api"

describe("a 401 clears the local session only when the session really ended", () => {
  it("keeps the session when the server still knows it (a refused delete code)", async () => {
    const clear = vi.fn()
    await confirmSessionEnded({ session: async () => ({ authenticated: true }) as never }, clear)
    expect(clear).not.toHaveBeenCalled()
  })

  it("clears when the server says the session is gone", async () => {
    const clear = vi.fn()
    await confirmSessionEnded({ session: async () => ({ authenticated: false }) as never }, clear)
    expect(clear).toHaveBeenCalledTimes(1)
  })

  it("clears when the session check itself fails, as before", async () => {
    const clear = vi.fn()
    await confirmSessionEnded({ session: async () => Promise.reject(new Error("offline")) }, clear)
    expect(clear).toHaveBeenCalledTimes(1)
  })

  it("runs one check for a burst of 401s", async () => {
    const session = vi.fn(async () => ({ authenticated: false }) as never)
    const clear = vi.fn()
    await Promise.all([confirmSessionEnded({ session }, clear), confirmSessionEnded({ session }, clear)])
    expect(session).toHaveBeenCalledTimes(1)
  })
})
