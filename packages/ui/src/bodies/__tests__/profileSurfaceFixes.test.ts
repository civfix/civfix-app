import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { surfaceSource } from "../../__tests__/sourceGuards"

const read = (rel: string): string => readFileSync(new URL(rel, import.meta.url), "utf8")

describe("another person's profile", () => {
  const src = surfaceSource("personDetail")

  it("draws its events tab with the own profile's section, so both read the same roles and tenses", () => {
    expect(src).toMatch(/<ProfileEventsSection\b[^>]*viewer="public"/)
    const events = read("../profile/ProfileEventsSection.tsx")
    for (const key of ["role_hosting", "role_going", "role_hosted", "role_went"]) {
      expect(events).toContain(`t("events.${key}")`)
    }
  })

  it("confirms a block in the house danger dialog with a destructive confirm and a busy state", () => {
    expect(src).not.toMatch(/import \{[^}]*\bModal\b[^}]*\} from "react-native"/)
    expect(src).not.toContain('accessibilityRole="alert"')
    expect(src).toMatch(/<ConfirmSheet\s*visible=\{confirmingBlock\}/)
    expect(src).toContain('confirmLabel={t("block.confirm")}')
    expect(src).toContain("onConfirm={confirmBlock}")
    expect(src).toContain("pending={blockUser.isPending}")
  })
})

describe("blocked accounts", () => {
  it("unblocks through the shared Button, whose loading state is the in-flight state and whose box is 44pt", () => {
    const src = read("../BlockedAccountsBody.tsx")
    expect(src).toMatch(/<PersonRow\b/)
    expect(src).toMatch(/<Button\b[\s\S]{0,300}loading=\{pending\}/)
    expect(src).toContain('accessibilityLabel={t("row.unblockA11y", { name: person.name })}')
    expect(src).not.toMatch(/<Pressable\b/)
  })
})

describe("notifications list", () => {
  const src = read("../NotificationsBody.tsx")

  it("rebuilds the empty state on a theme switch", () => {
    expect(src).toContain(
      "}, [isAuthenticated, isPending, query.isLoading, query.isError, refetchNotifications, requireAuth, t, styles])",
    )
  })

  it("announces the sentence, the detail and the time, with unread spoken", () => {
    expect(src).toMatch(
      /const label = \[item\.read \? headline : t\("row\.unreadSuffix", \{ title: headline \}\), detail, age\]/,
    )
    expect(src).toContain("accessibilityLabel={label}")
  })
})

describe("service-hours transcript card", () => {
  const src = surfaceSource("certificateCard")

  it("tells the person when copying failed instead of swallowing it", () => {
    expect(src).toContain('.catch(() => toast.show(t("transcript.copy_error"), { variant: "error" }))')
    expect(src).not.toContain(".catch(() => {})")
  })

  it("draws revoke and both confirm buttons with the shared Button, which owns the 44pt target", () => {
    const revoke = read("../profile/certificate/CertificateRevokeControl.tsx")
    expect(revoke.match(/<Button\b/g) ?? []).toHaveLength(1)
    // The question and both buttons are the shared ConfirmSheet's, so the 44pt target is its Button's.
    expect(revoke).toMatch(/<ConfirmSheet\b[\s\S]*?confirmLabel=\{t\("transcript\.revoke_ok"\)\}/)
    expect(revoke).not.toMatch(/<Pressable\b/)
  })
})

describe("profile invitations", () => {
  it("keeps the invitations that loaded when the other source failed", () => {
    const card = read("../profile/InvitationsCard.tsx")
    expect(card).toMatch(/if \(slice\.total === 0 && !errorNotice\) return null/)
    expect(card).toMatch(/\{rows\}\s*\{errorNotice \? <View style=\{styles\.notice\}>\{errorNotice\}<\/View> : null\}\s*<\/SectionCard>/)
  })

  it("exposes the decline link as disabled while the invite is in flight", () => {
    const rows = read("../profile/InviteRows.tsx")
    expect(rows).toMatch(/disabled=\{pending\}\s*onPress=\{onDecline\}/)
    expect(rows).not.toContain("() => {}")
  })
})

describe("profile events tab", () => {
  it("lists Upcoming and Past as plain sections, with no second segmented control under the tabs", () => {
    const src = read("../profile/ProfileEventsSection.tsx")
    expect(src).not.toMatch(/accessibilityRole="tablist"/)
    expect(src).not.toMatch(/segBtn/)
    expect(src.match(/<SectionHeader\b/g) ?? []).toHaveLength(2)
    expect(src).toMatch(/<EventRowView\b/)
  })
})
