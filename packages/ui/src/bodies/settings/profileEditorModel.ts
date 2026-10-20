import {
  DISPLAY_NAME_MAX_LENGTH,
  MAX_BIO_LENGTH,
  SOCIAL_PLATFORMS,
  SocialLinksSchema,
  isValidHandle,
  type HandleAvailableResponse,
  type SocialLinks,
  type SocialPlatform,
} from "@civfix/contract"
import { donationLinkFieldError, normalizeDonationLink } from "./donationLinkField"

/**
 * The edit-profile form as data: what was saved, what is typed, and what the page should say about it. Pure,
 * so the rules (when Save is live, what each field's line says) unit-test without a renderer.
 */

export type SocialDrafts = Record<SocialPlatform, string>

export interface ProfileDraft {
  name: string
  handle: string
  bio: string
  social: SocialDrafts
  donationUrl: string
  /** null is "Automatic" (the organization joined first). */
  organizationId: string | null
}

export interface SavedProfile {
  name: string
  handle: string | null | undefined
  bio: string | null | undefined
  socialLinks: SocialLinks | null | undefined
  donationUrl: string | null | undefined
  organizationId: string | null | undefined
}

export function normalizeSocialValue(platform: SocialPlatform, raw: string): string {
  if (platform === "whatsapp") return raw.replace(/\D/g, "")
  return raw.trim().replace(/^@+/, "").trim()
}

export function stripHandleAt(raw: string): string {
  return raw.replace(/^@+/, "")
}

export function draftFromSaved(saved: SavedProfile): ProfileDraft {
  const social = {} as SocialDrafts
  for (const platform of SOCIAL_PLATFORMS) {
    const value = saved.socialLinks?.[platform]
    social[platform] = typeof value === "string" ? value : ""
  }
  return {
    name: saved.name,
    handle: saved.handle ?? "",
    bio: saved.bio ?? "",
    social,
    donationUrl: saved.donationUrl ?? "",
    organizationId: saved.organizationId ?? null,
  }
}

export function socialLinksFrom(drafts: SocialDrafts): SocialLinks {
  const out: SocialLinks = {}
  for (const platform of SOCIAL_PLATFORMS) {
    const value = normalizeSocialValue(platform, drafts[platform] ?? "")
    if (value.length > 0) out[platform] = value
  }
  return out
}

/** Which link fields the schema refuses, so each reason can sit under its own field. */
export function invalidSocialPlatforms(drafts: SocialDrafts): SocialPlatform[] {
  const parsed = SocialLinksSchema.safeParse(socialLinksFrom(drafts))
  if (parsed.success) return []
  const bad = new Set<SocialPlatform>()
  for (const issue of parsed.error.issues) {
    const key = issue.path[0]
    if (typeof key === "string" && (SOCIAL_PLATFORMS as readonly string[]).includes(key)) {
      bad.add(key as SocialPlatform)
    }
  }
  return [...bad]
}

export type HandleLine =
  | { kind: "rule" }
  | { kind: "locked" }
  | { kind: "invalid" }
  | { kind: "checking" }
  | { kind: "available"; handle: string }
  | { kind: "unavailable"; handle: string; reason: "taken" | "reserved" | "invalid" }
  | { kind: "check_failed" }

export interface HandleCheck {
  /** The handle the query answered for (debounced), so a stale answer never labels a newer draft. */
  checkedHandle: string
  data: HandleAvailableResponse | undefined
  isFetching: boolean
  isError: boolean
}

export interface ProfileFormView {
  nameTrimmed: string
  nameValid: boolean
  handleTrimmed: string
  handleChanged: boolean
  handleLine: HandleLine
  handleBlocksSave: boolean
  bioTrimmed: string
  bioCount: number
  donationInvalid: boolean
  invalidSocial: SocialPlatform[]
  profileDirty: boolean
  organizationDirty: boolean
  dirty: boolean
  canSave: boolean
}

export function profileFormView(
  draft: ProfileDraft,
  saved: SavedProfile,
  check: HandleCheck,
  { handleLocked, saving }: { handleLocked: boolean; saving: boolean },
): ProfileFormView {
  const nameTrimmed = draft.name.trim()
  const nameValid = nameTrimmed.length > 0 && nameTrimmed.length <= DISPLAY_NAME_MAX_LENGTH

  const handleTrimmed = draft.handle.trim()
  const savedHandle = (saved.handle ?? "").trim()
  const handleChanged = handleTrimmed.toLowerCase() !== savedHandle.toLowerCase()
  const handleFormatOk = isValidHandle(handleTrimmed)
  const answered = check.checkedHandle === handleTrimmed && !check.isFetching
  let handleLine: HandleLine
  if (handleLocked) handleLine = { kind: "locked" }
  else if (!handleChanged) handleLine = { kind: "rule" }
  else if (!handleFormatOk) handleLine = { kind: "invalid" }
  else if (!answered) handleLine = check.isError && check.checkedHandle === handleTrimmed ? { kind: "check_failed" } : { kind: "checking" }
  else if (check.isError || !check.data) handleLine = { kind: "check_failed" }
  else if (check.data.available) handleLine = { kind: "available", handle: handleTrimmed }
  else handleLine = { kind: "unavailable", handle: handleTrimmed, reason: check.data.reason ?? "taken" }
  const handleBlocksSave = handleChanged && handleLine.kind !== "available"

  const bioTrimmed = draft.bio.trim()
  const donationInvalid = donationLinkFieldError(draft.donationUrl) !== null
  const invalidSocial = invalidSocialPlatforms(draft.social)

  const savedSocial = socialLinksFrom(draftFromSaved(saved).social)
  const nextSocial = socialLinksFrom(draft.social)
  const socialDirty = SOCIAL_PLATFORMS.some((p) => (savedSocial[p] ?? "") !== (nextSocial[p] ?? ""))
  const profileDirty =
    nameTrimmed !== saved.name.trim() ||
    handleChanged ||
    bioTrimmed !== (saved.bio ?? "").trim() ||
    socialDirty ||
    normalizeDonationLink(draft.donationUrl) !== (saved.donationUrl ?? null)
  const organizationDirty = draft.organizationId !== (saved.organizationId ?? null)
  const dirty = profileDirty || organizationDirty

  const canSave =
    dirty &&
    !saving &&
    nameValid &&
    bioTrimmed.length <= MAX_BIO_LENGTH &&
    !donationInvalid &&
    invalidSocial.length === 0 &&
    !handleBlocksSave

  return {
    nameTrimmed,
    nameValid,
    handleTrimmed,
    handleChanged,
    handleLine,
    handleBlocksSave,
    bioTrimmed,
    bioCount: draft.bio.length,
    donationInvalid,
    invalidSocial,
    profileDirty,
    organizationDirty,
    dirty,
    canSave,
  }
}
