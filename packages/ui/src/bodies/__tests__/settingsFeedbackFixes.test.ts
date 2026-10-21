import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import {
  draftFromSaved,
  profileFormView,
  socialLinksFrom,
  type HandleCheck,
  type SavedProfile,
} from "../settings/profileEditorModel"

const read = (rel: string): string => readFileSync(new URL(rel, import.meta.url), "utf8")

const SAVED: SavedProfile = {
  name: "Rosa Delgado",
  handle: "rosadelgado",
  bio: "Echo Park",
  socialLinks: { instagram: "rosa.ep" },
  donationUrl: null,
  organizationId: null,
}

const idle = (handle = "rosadelgado"): HandleCheck => ({ checkedHandle: handle, data: undefined, isFetching: false, isError: false })
const view = (patch: Partial<ReturnType<typeof draftFromSaved>>, check: HandleCheck = idle(), locked = false) =>
  profileFormView({ ...draftFromSaved(SAVED), ...patch }, SAVED, check, { handleLocked: locked, saving: false })

describe("edit profile: one form, one Save", () => {
  it("starts clean, filled with what is saved", () => {
    const v = view({})
    expect(v.dirty).toBe(false)
    expect(v.canSave).toBe(false)
    expect(v.handleLine.kind).toBe("rule")
  })

  it("turns Save on for any changed field and off again for an empty name", () => {
    expect(view({ bio: "Silver Lake" }).canSave).toBe(true)
    const empty = view({ name: "   " })
    expect(empty.nameValid).toBe(false)
    expect(empty.canSave).toBe(false)
  })

  it("holds Save while a changed handle is unchecked, taken or badly formed", () => {
    expect(view({ handle: "rosa_ep" }, { checkedHandle: "rosa_ep", data: undefined, isFetching: true, isError: false }).handleLine.kind).toBe("checking")
    const taken = view({ handle: "marcus_sl" }, { checkedHandle: "marcus_sl", data: { available: false, reason: "taken" }, isFetching: false, isError: false })
    expect(taken.handleLine).toEqual({ kind: "unavailable", handle: "marcus_sl", reason: "taken" })
    expect(taken.canSave).toBe(false)
    expect(view({ handle: "a b" }).handleLine.kind).toBe("invalid")
  })

  it("never labels a newer draft with an answer for an older one", () => {
    const stale = view({ handle: "rosa_ep2" }, { checkedHandle: "rosa_ep", data: { available: true }, isFetching: false, isError: false })
    expect(stale.handleLine.kind).toBe("checking")
    expect(stale.canSave).toBe(false)
  })

  it("lets an available handle save and says what changing it costs", () => {
    const ok = view({ handle: "rosa_ep" }, { checkedHandle: "rosa_ep", data: { available: true }, isFetching: false, isError: false })
    expect(ok.handleLine).toEqual({ kind: "available", handle: "rosa_ep" })
    expect(ok.canSave).toBe(true)
  })

  it("explains a locked handle instead of hiding the field", () => {
    expect(view({}, idle(), true).handleLine.kind).toBe("locked")
  })

  it("keeps a link's reason on its own field", () => {
    const v = view({ social: { ...draftFromSaved(SAVED).social, x: "https://x.com/rosa" } })
    expect(v.invalidSocial).toEqual(["x"])
    expect(v.canSave).toBe(false)
  })

  it("reads @ and spaces off usernames and keeps only the digits of a phone number", () => {
    expect(socialLinksFrom({ facebook: "", instagram: " @rosa.ep ", tiktok: "", x: "", whatsapp: "+1 (213) 555-0100" })).toEqual({
      instagram: "rosa.ep",
      whatsapp: "12135550100",
    })
  })

  it("saves the organization choice with the rest of the form", () => {
    const v = view({ organizationId: "org-1" })
    expect(v.organizationDirty).toBe(true)
    expect(v.profileDirty).toBe(false)
    expect(v.canSave).toBe(true)
  })
})

describe("settings feedback stays where it happened", () => {
  it("keeps a failed privacy save under the switch that failed, with its helper still there", () => {
    const src = read("../SettingsPrivacyBody.tsx")
    expect(src).toContain('({ sub: helper, error: failedKey === key ? t("save_error") : undefined })')
    expect(src).not.toContain("toast")
  })

  it("keeps a failed notification save on screen until the next save succeeds", () => {
    const src = read("../NotificationPrefsBody.tsx")
    expect(src).toContain("onError: () => setFailedKey(key), onSuccess: () => setFailedKey(null)")
    expect(src).toContain('({ sub: helper, error: failedKey === key ? t("save_error") : undefined })')
  })

  it("handles an About link that rejects or has no host capability", () => {
    const src = read("../SettingsBody.tsx")
    expect(src).toContain("openExternal.open(url).catch(showOpenError)")
    expect(src).toMatch(/if \(!openExternal\) \{\s*showOpenError\(\)/)
  })

  it("answers a data request on its own row, then announces it once from the request", () => {
    const src = read("../settings/DataExportRow.tsx")
    expect(src).toMatch(/request\.mutate\(undefined, \{\s*onSuccess:/)
    expect(src).toContain('subTone={request.isError ? "danger" : "default"}')
  })

  it("shows the avatar upload only after a photo is picked, guarded against a second picker", () => {
    const src = read("../SettingsAccountBody.tsx")
    const pick = src.indexOf("await camera.pickFromLibrary()")
    expect(pick).toBeGreaterThan(-1)
    expect(src.indexOf('setAvatarState("uploading")')).toBeGreaterThan(pick)
    expect(src).toContain("if (avatarBusyRef.current) return")
    expect(src).toContain("avatarBusyRef.current = false")
  })
})

describe("delete-account dialog", () => {
  const src = read("../DeleteAccountModal.tsx")

  it("focuses the code field from an effect that cancels its timer on close or unmount", () => {
    expect(src).toContain("setCodeFocusRequest((n) => n + 1)")
    expect(src).toMatch(/if \(!visible \|\| codeFocusRequest === 0\) return[\s\S]{0,120}return \(\) => clearTimeout\(timer\)/)
  })

  it("enters the code in the shared code step, not a one-off input", () => {
    expect(src).toContain("<CodeEntryStep")
    expect(src).not.toMatch(/<SegmentedCodeInput\s/)
    expect(src).not.toContain('placeholder="000000"')
  })

  it("keeps its destructive commit in place of Verify code, and the resend line with its timer", () => {
    expect(src).toContain("actions={verifyActions}")
    expect(src).not.toContain("onVerify=")
    expect(src).toContain("startResendCountdown(res.resendAfterSec)")
    expect(src).toContain("resendIn={resendIn}")
  })

  it("draws only the last step's button as destructive, Cancel first", () => {
    expect(src.match(/variant="destructive"/g) ?? []).toHaveLength(1)
    expect(src).toMatch(/<Button variant="secondary" label=\{t\("actions\.cancel"\)\}[\s\S]{0,80}\/>\s*<Button\s+label=\{t\("actions\.deleteConfirm"\)\}\s+variant="destructive"/)
    expect(src).not.toContain("dangerWash")
  })

  it("keeps the contested copy line as its own key for product and counsel", () => {
    expect(src).toContain('"warn.contentRemains"')
  })

  it("lists every consequence the erasure performs, and says the deletion happened", () => {
    for (const key of ["identity", "events", "organizations", "transcripts", "invitations", "messages"]) {
      expect(src).toContain(`"consequence.${key}"`)
    }
    expect(src).toContain('() => toast.show(t("done"), { variant: "success" })')
  })

  it("gives an account with no email a way out instead of a dead end", () => {
    expect(src).toContain("privacyRequestMailto(")
    expect(src).toContain('label={t("request.action")}')
  })
})

describe("settings radio rows", () => {
  it.each(["../LanguageSettingsBody.tsx", "../AppearanceOptionList.tsx", "../settings/OrganizationChoice.tsx"])(
    "%s draws its choices with the one radio row",
    (rel) => {
      expect(read(rel)).toContain("<RadioOptionRow")
    },
  )

  it("announces the radio row as checked on native and web", () => {
    const src = read("../../primitives/RadioOptionRow.tsx")
    expect(src).toContain("accessibilityState={{ checked: selected, busy: pending, disabled }}")
    expect(src).toContain("aria-checked={selected}")
  })
})
