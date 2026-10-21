import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { identifierKindOf } from "../../../data/inviteIdentifier"

const read = (rel: string): string => readFileSync(new URL(rel, import.meta.url), "utf8")
const strip = (src: string): string =>
  src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "")

const mode = strip(read("../HostModeBody.tsx"))
const body = strip(read("../HostTeamBody.tsx"))
const sheet = strip(read("../HostTeamInviteSheet.tsx"))
const bodyState = strip(read("../HostBodyState.tsx"))
const inviteForm = strip(read("../useInviteForm.ts"))
const identifierFields = strip(read("../InviteIdentifierFields.tsx"))
const members = strip(read("../../MembersBody.tsx"))
const choiceField = strip(read("../../../primitives/ChoiceField.tsx"))
const detail = strip(read("../../EventDetailBody.tsx"))

describe("host mode reaches the team", () => {
  it("gates the ONE Team row on manage_team, not on a role string", () => {
    expect(mode).toContain("hostSurfaceCapabilities(cleanupHostStanding(cleanup.data, viewerId))")
    expect(mode).not.toMatch(/myRole === "(organizer|cohost)"/)
    const model = strip(read("../hostSurfaceModel.ts"))
    expect(model).toContain('manageTeam: hasHostCapability(standing, "manage_team")')
    expect(model).not.toMatch(/myRole === "(organizer|cohost)"/)
    expect(model).toContain('if (!cancelled && can.manageTeam) configure.push("team")')
    expect(model).not.toContain("invite_team")
  })

  it("builds the standing once from the DTO plus the viewer, so a legacy organizer still passes", () => {
    expect(mode).toContain(
      "const can = hostSurfaceCapabilities(cleanupHostStanding(cleanup.data, viewerId))",
    )
    expect(mode).not.toContain('hasHostCapability(cleanup.data, "check_in")')
  })

  it("pushes the addressable team entry rather than opening a sheet in place", () => {
    expect(mode).toContain('useNavStore.getState().push({ kind: "host-team", id })')
  })

  it("leaves the event detail page's own host rows alone - it is not a mirror of host mode", () => {
    expect(detail).not.toContain('kind: "host-team"')
    expect(detail).toContain("openHostDashboard({ eventId: cleanup.id })")
  })
})

describe("HostTeamBody wiring", () => {
  it("gates the whole screen on manage_team with the same standing helper", () => {
    expect(body).toContain("const standing = cleanupHostStanding(cleanup.data, viewerId)")
    expect(body).toContain('const canManageTeam = hasHostCapability(standing, "manage_team")')
    expect(body).toContain("if (!canManageTeam) {")
    expect(body).toContain('<HostBodyState state="denied" t={t} eventId={id} />')
    // The denied state is the app's in-surface state now (00587813): no lock icon, the event page as the way out.
    expect(bodyState).toContain('title={t("state.denied_title")}')
    expect(bodyState).toContain('useNavStore.getState().push({ kind: "cleanup", id: eventId })')
  })

  it("only asks the server for the team once the viewer may manage it", () => {
    expect(body).toContain("useHostTeam(id, { enabled: canManageTeam })")
  })

  it("wires all four team mutations through the shared hooks", () => {
    for (const hook of [
      "useSetMemberRole()",
      "useRemoveMember()",
      "useRevokeEventTeamInvite(id)",
    ]) {
      expect(body, `HostTeamBody misses ${hook}`).toContain(hook)
    }
    expect(sheet).toContain("useInviteEventTeamMember(cleanupId)")
    expect(body).toContain("<HostTeamInviteSheet")
  })

  it("routes every mutation failure through the shared error-code mapping", () => {
    expect(body).toContain("t(teamManageErrorKey(appErrorCode(err)))")
    expect(sheet).toContain("errorKey: inviteErrorKey,")
    expect(inviteForm).toContain("t(errorKey(appErrorCode(err)))")
  })

  it("orders and gates the rows in the pure model, not inline in the view", () => {
    expect(body).toContain("orderedTeamMembers(team.data?.members ?? [])")
    expect(body).toContain("orderedTeamInvites(team.data?.invites ?? [])")
    expect(body).toContain("teamMemberActions({ member, viewerId, canManageTeam })")
    expect(body).not.toMatch(/\.sort\(/)
  })

  // A team of one (just the viewer) is the empty case now: the rows stay and a hint says who to invite.
  it("covers loading, error and empty for the team query", () => {
    expect(body).toContain("team.isLoading ? (")
    expect(body).toContain("team.isError ? (")
    expect(body).toContain("!team.isLoading && !team.isError && members.length <= 1 ? (")
    expect(body).toContain('t("members.empty_body")')
  })

  it("stops the invite CTA at the contract's per-event cap", () => {
    expect(body).toContain("inviteQuotaReached(team.data?.invites ?? [])")
    expect(body).toContain("disabled={quotaReached}")
    expect(body).toContain('t("invite.limit_reached")')
  })

  it("reuses the roster row and reads each member's role as a word on its meta line", () => {
    expect(body).toContain("<RosterRow")
    expect(body).toMatch(/members\.role_joined", \{ role: tEnums\(`cleanupMemberRole\.\$\{member\.role\}`\)/)
    // Since 00587813 a pending invite reads its role as a word too; neither row carries a chip.
    expect(body).toContain('t("invites.as_role", { role: tEnums(`cleanupMemberRole.${invite.role}`) })')
    expect(body).not.toContain("<RoleChip")
    expect(members).not.toContain("<RoleChip")
    expect(members).toMatch(/meta=\{\[roleWord, slotTitle\]/)
    expect(members).not.toContain("styles.roleChip")
  })
})

describe("the invite sheet", () => {
  it("draws its tiers from the shared helper, hint included", () => {
    expect(sheet).toContain("const tiers = eventTeamTiers()")
    expect(sheet).toContain("t(tier.labelKey)")
    expect(sheet).toContain("t(tier.hintKey)")
    expect(sheet).not.toContain('"cohost", "coordinator", "staff"')
  })

  it("validates the identifier client-side before it ever reaches the wire", () => {
    expect(sheet).toContain("useInviteForm<EventTeamRole>(")
    expect(sheet).toContain("identifierErrorKey: inviteIdentifierErrorKey,")
    expect(inviteForm).toContain("inviteIdentifierValue(identifierKind, identifier)")
    expect(inviteForm).toContain("t(identifierErrorKey(identifierKind))")
    expect(inviteForm).toContain("{ identifierKind, identifier: value, role }")
  })

  it("rides the existing modal sheet's keyboard handling rather than adding a second one", () => {
    expect(sheet).toContain("<ModalCardSheet")
    expect(sheet).not.toContain("KeyboardAvoidingView")
    expect(sheet).not.toContain("useKeyboardInset")
  })

  // The Handle/Email radio group became one field that tells the kinds apart as it is typed; the
  // remaining choice, the role tier, is the shared ChoiceField's radio group.
  it("takes either identifier kind in one field, telling them apart as it is typed", () => {
    expect(sheet).toContain("<InviteIdentifierFields")
    expect(identifierFields).toContain(
      "export type InviteIdentifierKind = EventTeamInviteIdentifierKind | OrgInviteIdentifierKind",
    )
    expect(identifierFields).toContain("const kind = identifierKindOf(next)")
    expect(identifierFields).toContain("if (kind !== identifierKind) onPickKind(kind)")
    expect(identifierKindOf("sam@example.org")).toBe("email")
    expect(identifierKindOf("@sam")).toBe("handle")
    expect(identifierKindOf("sam@localhost")).toBe("handle")
  })

  it("offers the role tiers as one accessible radio group", () => {
    expect(sheet).toContain("<ChoiceField")
    expect(sheet).toContain("options={tiers.map((tier) => ({ key: tier.role, label: t(tier.labelKey), sub: t(tier.hintKey) }))}")
    expect(choiceField).toContain('accessibilityRole="radiogroup"')
  })
})
