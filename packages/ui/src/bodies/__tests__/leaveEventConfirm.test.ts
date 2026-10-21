import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const code = (src: string): string =>
  src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "")
const read = (rel: string): string => code(readFileSync(new URL(rel, import.meta.url), "utf8"))

const detail = read("../EventDetailBody.tsx")
const ticket = read("../host/MyTicketBody.tsx")
const sheet = read("../LeaveEventSheet.tsx")
const confirmSheet = read("../../primitives/ConfirmSheet.tsx")

describe("leaving an event asks first, the same way from the event page and the ticket", () => {
  it.each([
    ["EventDetailBody", detail, "confirmLeave"],
    ["MyTicketBody", ticket, "onCancel"],
  ])("%s opens the one leave sheet instead of leaving on the first tap", (_name, src, handler) => {
    expect(src).not.toContain(`onPress={${handler}}`)
    expect(src).toContain("<LeaveEventSheet")
    expect(src).toContain(`onConfirm={${handler}}`)
  })

  it("keeps the sheet open on a failure, with the reason in it", () => {
    expect(detail).toContain('onError: () => setLeaveError(t("leave.error"))')
    expect(detail).toContain("error={leaveError}")
    expect(ticket).toContain("error={errorText}")
  })

  it("leaves a ticketed registration through its cancel, and a member through the membership", () => {
    expect(detail).toContain("if (ticketed && registration) mutateCancel({ registrationId: registration.id }, done)")
    expect(detail).toContain("else mutateJoin(true, done)")
  })
})

describe("LeaveEventSheet", () => {
  it("is the shared ConfirmSheet, which cannot be dismissed or confirmed twice while leaving is in flight", () => {
    expect(sheet).toContain("<ConfirmSheet")
    expect(sheet).toContain("pending={pending}")
    expect(confirmSheet).toContain("if (!pending) onCancel()")
    // The host confirms added confirmDisabled (8afcbf94); the in-flight guard still comes first.
    expect(confirmSheet).toContain("if (!pending && !confirmDisabled) onConfirm()")
    expect(confirmSheet).toContain("disabled={pending || confirmDisabled}")
    expect(confirmSheet).toContain("backdropDismissDisabled={pending}")
    expect(confirmSheet).toContain("loading={pending}")
  })

  it("puts Cancel first and repeats the question's verb on the destructive button", () => {
    const cancel = confirmSheet.indexOf("label={cancelLabel}")
    const confirm = confirmSheet.indexOf("label={confirmLabel}")
    expect(cancel).toBeGreaterThan(-1)
    expect(cancel).toBeLessThan(confirm)
    expect(sheet).toContain('cancelLabel={t("common:cancel")}')
    expect(sheet).toContain('waitlist ? t("leave.confirm_waitlist") : t("leave.confirm")')
  })

  it("names what is given up: the slot, the spots, or the place in line", () => {
    expect(sheet).toContain('t("leave.body_slot", { slot: slotTitle })')
    expect(sheet).toContain('t("leave.body_registration", { count: spots })')
    expect(sheet).toContain('t("leave.body_waitlist")')
  })
})
