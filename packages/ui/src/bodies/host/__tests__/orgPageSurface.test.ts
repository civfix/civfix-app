import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { ORG_EVENTS_PAGE_SIZE } from "../../../data/hooks/orgs"

const read = (rel: string): string => readFileSync(new URL(rel, import.meta.url), "utf8")
const strip = (src: string): string =>
  src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "")

const body = strip(read("../OrgPageBody.tsx"))
const orgHooks = strip(read("../../../data/hooks/orgs.ts"))

describe("the organization page lists events three at a time", () => {
  it("asks the server for a page the size of the visible run, so Load more is a real fetch", () => {
    expect(ORG_EVENTS_PAGE_SIZE).toBe(3)
    expect(orgHooks).toContain("limit: ORG_EVENTS_PAGE_SIZE")
  })

  it("renders every row the pages hold rather than slicing a full list on the client", () => {
    expect(body).toContain("organizationEventRows(query.data?.pages)")
    expect(body).not.toContain(".slice(")
  })

  it("loads the next page from the cursor the infinite query already carries", () => {
    expect(body).toContain("query.hasNextPage")
    expect(body).toContain("query.fetchNextPage()")
    expect(body).toContain("events.load_more")
  })

  it("keeps both windows open: no collapse toggle, no enabled gate, no expanded state", () => {
    expect(body).not.toContain("collapsible")
    expect(body).not.toContain("accessibilityState={{ expanded")
    expect(body).not.toContain("ChevronDown")
    expect(body).toContain('<OrgEventsSection slug={slug} orgId={org.id} when="upcoming" />')
    expect(body).toContain('<OrgEventsSection slug={slug} orgId={org.id} when="past" />')
  })

  it("draws main's organizer line and no badge for the page's own organization", () => {
    expect(body).toMatch(/<EventRowView[\s\S]{0,120}?showOrganizer[\s\S]{0,60}?organizationContextId=\{orgId\}/)
  })

  it("keeps an empty window explained rather than blank", () => {
    expect(body).toContain("events.empty_upcoming")
    expect(body).toContain("events.empty_past")
  })
})

describe("the organization page header", () => {
  it("puts Share in the actions row as a worded button, named once for assistive tech", () => {
    expect(body).toContain('label={t("page.share")}')
    expect(body).toContain("icon={iconMap.Share}")
    expect(body.match(/actions\.share_a11y/g)).toHaveLength(1)
  })

  it("no longer seals an organization with a verified check: the verification is a word on the handle line", () => {
    expect(body).not.toContain("VerifiedBadge")
    expect(body).toContain("public.kind_${org.verifiedKind}")
  })
})

describe("the Manage button", () => {
  it("sits in the actions row beside Share and Donate, at the same compact size", () => {
    expect(body).toMatch(/icon=\{iconMap\.Settings\}\s+label=\{t\("manage\.action"\)\}/)
    expect(body).toContain("canOpenOrgManage(org)")
  })
})
