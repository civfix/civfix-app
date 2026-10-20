import { readdirSync, readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const read = (rel: string): string => readFileSync(new URL(rel, import.meta.url), "utf8")

const EDITORS = [
  "../settings/DisplayNameEditor.tsx",
  "../settings/BioEditor.tsx",
  "../settings/ChangeUsernameEditor.tsx",
  "../settings/SocialLinksEditor.tsx",
  "../settings/DonationLinkEditor.tsx",
]

const SHEET = "../settings/SettingsEditorSheet.tsx"

describe("every Settings > Account editor is a row that opens a modal", () => {
  it("the shared editor sheet renders a SettingsRow and edits inside ModalCardSheet", () => {
    const src = read(SHEET)
    expect(src).toContain("<SettingsRow")
    expect(src).toContain("onPress={editor.begin}")
    expect(src).toContain("<ModalCardSheet")
    expect(src).toContain("visible={editor.editing}")
    expect(src).toContain("onClose={editor.cancel}")
    expect(src).toContain("onCommit={onCommit}")
  })

  it.each(EDITORS)("%s mounts the shared editor sheet with its own commit", (rel) => {
    const src = read(rel)
    expect(src).toContain("<SettingsEditorSheet")
    expect(src).toContain("editor={editor}")
    expect(src).toContain("onCommit={save}")
  })

  it("the shared editor sheet takes the house dialog buttons, not hand-rolled Pressables", () => {
    const src = read(SHEET)
    expect(src).toContain('<Button variant="secondary"')
    expect(src).toMatch(/<Button\s+(?!variant)/)
    expect(src).toContain("loading={saving}")
    expect(src).toContain("disabled={!canSave}")
    expect(src).not.toContain("ActivityIndicator")
  })

  it.each(EDITORS)("%s hands the sheet its saving and canSave gates", (rel) => {
    const src = read(rel)
    expect(src).toContain("saving={saving}")
    expect(src).toContain("canSave={canSave}")
    expect(src).not.toContain("ActivityIndicator")
  })

  it("the shared editor sheet surfaces the mapped submit error in the dialog's error slot", () => {
    expect(read(SHEET)).toContain("error={editor.submitError}")
  })

  it.each(EDITORS)("%s names the dialog's dismiss label", (rel) => {
    expect(read(rel)).toContain("dismissLabel=")
  })

  it.each(EDITORS)("%s keeps its fields uneditable while a save is in flight", (rel) => {
    expect(read(rel)).toContain("editable={!saving}")
  })

  it("gates Save on validity AND on a real change, per editor", () => {
    expect(read("../settings/DisplayNameEditor.tsx")).toContain(
      "const canSave = !saving && valid && !unchanged",
    )
    expect(read("../settings/BioEditor.tsx")).toContain(
      "const canSave = !saving && valid && !unchanged",
    )
    expect(read("../settings/ChangeUsernameEditor.tsx")).toMatch(
      /const canSave =\s*!saving && valid && !unchanged && !checking && \(availability\.data\?\.available \?\? false\)/,
    )
    const social = read("../settings/SocialLinksEditor.tsx")
    expect(social).toContain("const canSave = !saving && dirty")
    expect(social).toContain("SocialLinksSchema.safeParse(normalizedLinks(drafts))")
    const donation = read("../settings/DonationLinkEditor.tsx")
    expect(donation).toContain("const canSave = !saving && valid && dirty")
    expect(donation).toContain("donationLinkFieldError(draft)")
  })

  it("clears the donation link to NULL when it is emptied or removed, matching UpdateProfileRequest", () => {
    const donation = read("../settings/DonationLinkEditor.tsx")
    expect(donation).toContain("commit(normalizeDonationLink(draft))")
    expect(donation).toContain("commit(null)")
    expect(read("../SettingsAccountBody.tsx")).toContain(
      "(donationUrl: string | null): Promise<void> => saveProfile({ donationUrl })",
    )
  })

  it("keeps the handle cooldown a DISABLED ROW - a locked field has no dialog to open", () => {
    const src = read("../settings/ChangeUsernameEditor.tsx")
    const locked = src.slice(src.indexOf("if (locked) {"), src.indexOf("return (\n    <SettingsEditorSheet"))
    expect(locked).toContain("<SettingsRow")
    expect(locked).toContain("disabled")
    expect(locked).toContain('t("handle.cooldown_locked"')
    expect(locked).not.toContain("ModalCardSheet")
    expect(locked).not.toContain("SettingsEditorSheet")
  })

  it("caps the bio at the contract's own maximum rather than a re-typed 500", () => {
    const src = read("../settings/BioEditor.tsx")
    expect(src).toContain('import { MAX_BIO_LENGTH } from "@civfix/contract"')
    expect(src).toContain("maxLength={MAX_BIO_LENGTH}")
    expect(src).toContain('t("bio.count", { current: draft.length, max: MAX_BIO_LENGTH })')
    expect(src).toContain("bio: string")
  })

  it("clears the bio to NULL when it is emptied, matching UpdateProfileRequest", () => {
    expect(read("../SettingsAccountBody.tsx")).toContain("bio: bio.length > 0 ? bio : null")
  })

  it("mounts all five editors in the identity section", () => {
    const account = read("../SettingsAccountBody.tsx")
    for (const tag of [
      "<DisplayNameEditor",
      "<BioEditor",
      "<ChangeUsernameEditor",
      "<SocialLinksEditor",
      "<DonationLinkEditor",
    ]) {
      expect(account).toContain(tag)
    }
  })
})

describe("the cross-fading Collapsible primitive", () => {
  it("is gone from the package, primitive and barrel alike", () => {
    const primitives = readdirSync(new URL("../../primitives/", import.meta.url))
    expect(primitives.filter((name) => name.startsWith("Collapsible"))).toEqual([])
    expect(read("../../primitives/index.ts")).not.toContain("Collapsible")
    for (const rel of [...EDITORS, SHEET]) expect(read(rel)).not.toContain("Collapsible")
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
    expect(src).toContain('sub={t("showHours.helper")}')
    expect(src).toContain('sub={t("allowDms.helper")}')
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
