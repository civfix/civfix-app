import { readdirSync, readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const read = (rel: string): string => readFileSync(new URL(rel, import.meta.url), "utf8")

const PAGE = "../SettingsAccountBody.tsx"
const MODEL = "../settings/profileEditorModel.ts"

describe("Edit profile is one page of labelled fields with one Save", () => {
  const page = read(PAGE)

  it("draws every field with the shared TextField and a visible label, never a placeholder alone", () => {
    for (const label of ['t("name.label")', 't("handle.label")', 't("bio.label")', 'SOCIAL_PLATFORM_LABELS[platform]', 't("donation.label")']) {
      expect(page).toContain(`label={${label}}`)
    }
    expect(page).not.toContain("ModalCardSheet")
  })

  it("pins one Save under the form, inside the surface that scopes the keyboard reserve", () => {
    expect(page).toContain("<KeyboardPinnedSurface")
    expect(page).toContain("<KeyboardPinnedFooter style={styles.footer}>")
    expect(page.match(/label=\{saving \? t\("saving"\) : t\("save"\)\}/g) ?? []).toHaveLength(1)
    expect(page).toContain("disabled={!view.canSave}")
  })

  it("keeps the fields uneditable while a save is in flight", () => {
    expect(page.match(/editable=\{!saving/g)?.length ?? 0).toBeGreaterThanOrEqual(5)
  })

  it("clears an emptied bio and donation link to NULL, matching UpdateProfileRequest", () => {
    expect(page).toContain("bio: view.bioTrimmed.length > 0 ? view.bioTrimmed : null")
    expect(page).toContain("donationUrl: normalizeDonationLink(draft.donationUrl)")
  })

  it("caps the bio at the contract's own maximum", () => {
    expect(page).toContain("maxLength={MAX_BIO_LENGTH}")
    expect(read(MODEL)).toContain("bioTrimmed.length <= MAX_BIO_LENGTH")
  })

  it("keeps a locked handle on the page, read-only, with the date it opens again", () => {
    expect(page).toContain("editable={!saving && !handleLocked}")
    expect(page).toContain('t("handle.locked", { date: lockedDate })')
  })

  it("puts a handle the server refuses under the handle field, other failures above Save", () => {
    expect(page).toContain("setHandleError(")
    expect(page).toContain("setSaveError(t(key))")
  })

  it("leaves the page for the screen it came from once everything saved", () => {
    expect(page).toContain("useNavStore.getState().back()")
  })
})

describe("the cross-fading Collapsible primitive", () => {
  it("is gone from the package, primitive and barrel alike", () => {
    const primitives = readdirSync(new URL("../../primitives/", import.meta.url))
    expect(primitives.filter((name) => name.startsWith("Collapsible"))).toEqual([])
    expect(read("../../primitives/index.ts")).not.toContain("Collapsible")
    for (const rel of [PAGE, "../SettingsBody.tsx"]) expect(read(rel)).not.toContain("Collapsible")
  })
})

describe("the profile is display-only - the bio is edited in Settings > Account", () => {
  const VIEW = read("../profile/ProfileHeader.tsx")
  const BODY = read("../ProfileBody.tsx")

  it("renders the bio TEXT and nothing else - no edit link, no empty prompt", () => {
    // The one control beside the bio is Show more / Show less for a long one, never an editor.
    expect(VIEW).toMatch(/\{bio \? \(/)
    expect(VIEW).toContain('t("bio.more")')
    expect(VIEW).not.toContain("EditableBio")
    expect(VIEW).not.toContain("bioEmpty")
    expect(VIEW).not.toContain("empty_prompt")
    expect(VIEW).not.toMatch(/bioEdit|bioSave|bioCancel|bioCount|bioActions|bioBtn|TextInput/)
  })

  it("takes no bio-editing props from the host", () => {
    expect(VIEW).not.toMatch(/editableBio|onSaveBio|bioSaving/)
    expect(BODY).not.toMatch(/editableBio|onSaveBio|bioSaving/)
  })

  it("leaves no bio editor copy in any of the four profile-view catalogs", () => {
    for (const lng of ["en", "es", "de", "ko"]) {
      const catalog = JSON.parse(
        readFileSync(new URL(`../../i18n/locales/${lng}/profile-view.json`, import.meta.url), "utf8"),
      ) as Record<string, unknown>
      const bio = catalog.bio as Record<string, unknown> | undefined
      expect(Object.keys(bio ?? {}).sort(), `${lng}/profile-view carries only the show-more toggle`).toEqual(["less", "more"])
      const account = JSON.parse(
        readFileSync(
          new URL(`../../i18n/locales/${lng}/settings-account.json`, import.meta.url),
          "utf8",
        ),
      ) as Record<string, Record<string, unknown>>
      expect(account.bio?.label, `${lng}/settings-account is missing the bio editor copy`).toBeTruthy()
    }
  })
})

describe("the page-level reassurance footers are gone", () => {
  it.each(["../SettingsPrivacyBody.tsx", "../NotificationPrefsBody.tsx"])(
    "%s renders no trailing note",
    (rel) => {
      const src = read(rel)
      expect(src).not.toContain('t("note")')
      expect(src).not.toMatch(/\n {2}note: \{/)
    },
  )

  it("keeps the per-toggle helper copy, which is not reassurance but disclosure", () => {
    const src = read("../SettingsPrivacyBody.tsx")
    expect(src).toContain('subFor("showHours", t("showHours.helper"))')
    expect(src).toContain('subFor("allowDms", t("allowDms.helper"))')
  })

  it("drops the footer strings from all four catalogs", () => {
    for (const lng of ["en", "es", "de", "ko"]) {
      for (const ns of ["settings-privacy", "notifications-prefs"]) {
        const catalog = JSON.parse(
          readFileSync(new URL(`../../i18n/locales/${lng}/${ns}.json`, import.meta.url), "utf8"),
        ) as Record<string, unknown>
        expect(catalog.note, `${lng}/${ns} still carries the footer`).toBeUndefined()
      }
    }
  })
})
