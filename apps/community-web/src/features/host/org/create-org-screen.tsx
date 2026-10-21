"use client"

import { useMyOrganizations } from "@civfix/ui/data"
import { useT } from "@civfix/ui/i18n"

import { hrefForRoute } from "@/components/console/route"

import { ConsoleShell } from "../layout/console-shell"
import { OrgSwitcher } from "../layout/org-switcher"
import { useConsoleHomeNav } from "../layout/home-nav"
import { useConsoleNavigation } from "../console-context"
import { OrgProfileForm } from "./org-profile-form"

/** The URL flag the overview reads to open with the post-creation "next steps" card expanded. */
const ORG_WELCOME_PARAM = { tab: "welcome" } as const

export function CreateOrgScreen() {
  const { t } = useT("host-org")
  const { go } = useConsoleNavigation()
  const orgs = useMyOrganizations()

  const navItems = useConsoleHomeNav(orgs.data, {
    portfolio: t("host-portfolio:nav.events"),
    newOrg: t("nav.new_org", { defaultValue: "New organization" }),
  })

  return (
    <ConsoleShell
      navItems={navItems}
      activeId="org-new"
      title={t("create.title", { defaultValue: "New organization" })}
      subtitle={t("create.subtitle")}
      headerActions={<OrgSwitcher orgId={null} />}
      up={{ label: t("breadcrumb.events"), href: hrefForRoute({ kind: "portfolio" }) }}
    >
      <div className="mx-auto w-full max-w-3xl">
        <OrgProfileForm
          mode="create"
          onSaved={(org) =>
            go({ kind: "org", orgId: org.id, section: "overview" }, ORG_WELCOME_PARAM)
          }
          onCancel={() => go({ kind: "portfolio" })}
        />
      </div>
    </ConsoleShell>
  )
}
