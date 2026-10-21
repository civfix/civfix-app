import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { OrgVerificationKindSchema } from "@civfix/contract"
import { safeDonationUrl, safeHttpsLink } from "../../../primitives/donationUrl"

const read = (rel: string): string => readFileSync(new URL(rel, import.meta.url), "utf8")
const code = (src: string): string => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "")

const body = code(read("../OrgPageBody.tsx"))
const websiteGate = body.slice(body.indexOf("const websiteUrl ="), body.indexOf("const donateUrl ="))
const LOCALES = ["en", "es", "de", "ko"] as const
const catalog = (locale: string) =>
  JSON.parse(read(`../../../i18n/locales/${locale}/host-org.json`)) as {
    page: Record<string, string>
    public: Record<string, string>
  }

describe("the organization page, which is also its public link, speaks only from the catalog", () => {
  it("renders no English fallback copy", () => {
    expect(body).not.toContain("defaultValue")
    expect(body).not.toMatch(/\bdefaults=/)
  })

  it("has a verification word for every kind in every locale, since the key is built at runtime", () => {
    expect(body).toContain("t(`public.kind_${org.verifiedKind}`)")
    for (const locale of LOCALES) {
      for (const kind of OrgVerificationKindSchema.options) {
        expect(catalog(locale).public[`kind_${kind}`], `${locale} kind_${kind}`).toBeTruthy()
      }
    }
  })

  it("tells a missing organization from a failed load", () => {
    expect(body).toContain("appErrorCode(query.error) === ErrorCode.NOT_FOUND")
    expect(body).toContain('t("page.not_found_title")')
    expect(body).toContain('t("page.error_title")')
    expect(body).toContain("onRetry={() => void query.refetch()}")
  })
})

describe("the organization page's outbound links", () => {
  it("offers Donate only for a URL that passes the shared safe-link rule", () => {
    expect(body).toContain("const donateUrl = safeDonationUrl(org?.donationUrl)")
    expect(body).toMatch(/\{donateUrl \? \(/)
    expect(safeDonationUrl("https://give.example.org/")).toBe("https://give.example.org/")
    expect(safeDonationUrl("https://user@give.example.org/")).toBeNull()
    expect(safeDonationUrl("https://203.0.113.9/")).toBeNull()
    expect(safeDonationUrl("http://give.example.org/")).toBeNull()
  })

  it("never links a non-https website", () => {
    expect(websiteGate).toContain("safeHttpsLink(org?.websiteUrl)")
    expect(body).toMatch(/\{websiteUrl \? \(/)
  })

  it("puts the website through the same safe-link rule as Donate (no credentials, no IP literal)", () => {
    expect(websiteGate).toMatch(/safeHttpsLink/)
    expect(read("../../../primitives/donationUrl.ts")).toMatch(/SafeHttpsLinkSchema\.safeParse/)
    expect(safeHttpsLink("https://203.0.113.9/")).toBeNull()
    expect(safeHttpsLink("https://user:secret@ktowncleanstreets.org/")).toBeNull()
    expect(safeHttpsLink("https://ktowncleanstreets.org")).toBe("https://ktowncleanstreets.org")
  })
})
