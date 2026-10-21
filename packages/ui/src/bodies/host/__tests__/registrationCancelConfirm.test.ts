import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const code = (src: string): string =>
  src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "")
const read = (rel: string): string => code(readFileSync(new URL(rel, import.meta.url), "utf8"))

const ticket = read("../MyTicketBody.tsx")
const detail = read("../../EventDetailBody.tsx")
const sheet = read("../../LeaveEventSheet.tsx")
const confirmSheet = read("../../../primitives/ConfirmSheet.tsx")

describe("cancelling a registration closes its confirm sheet only once the cancel lands", () => {
  it("MyTicketBody closes the sheet on success and keeps it open on a failure", () => {
    const onCancel = ticket.slice(ticket.indexOf("const onCancel = useCallback"), ticket.indexOf("if (query.isLoading)"))
    const success = onCancel.slice(onCancel.indexOf("onSuccess:"), onCancel.indexOf("onError:"))
    const failure = onCancel.slice(onCancel.indexOf("onError:"))
    expect(success).toContain("setConfirmingCancel(false)")
    expect(failure).not.toContain("setConfirmingCancel(false)")
    expect(failure).toContain("setErrorText(")
  })

  it("EventDetailBody closes the leave sheet on success and keeps it open on a failure", () => {
    const confirmLeave = detail.slice(detail.indexOf("const confirmLeave = useCallback"))
    const success = confirmLeave.slice(confirmLeave.indexOf("onSuccess:"), confirmLeave.indexOf("onError:"))
    expect(success).toContain("setLeaving(false)")
    expect(confirmLeave).toContain('onError: () => setLeaveError(t("leave.error")),')
  })
})

describe("the leave confirm keeps the destructive action distinct from the way out", () => {
  it("paints the confirm destructive and the way out as a plain secondary button", () => {
    expect(confirmSheet).toContain('tone = "destructive"')
    expect(confirmSheet).toContain('variant={tone === "destructive" ? "destructive" : "primary"}')
    expect(confirmSheet).toMatch(/<Button variant="secondary" label=\{cancelLabel\}/)
    expect(sheet).not.toMatch(/\btone=/)
  })
})
