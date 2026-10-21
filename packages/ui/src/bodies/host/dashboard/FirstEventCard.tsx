import React from "react"
import { EmptyState } from "../../../primitives"
import { iconMap } from "../../../typography"
import { useT } from "../../../i18n"

/**
 * Nothing hosted yet: the shared empty state, saying what the list will hold and how hosting works in
 * one sentence, with the one way to start. The organization's name is used when the list is scoped to it,
 * so someone who hosts on their own is not told they never have.
 */
export function FirstEventCard({ onCreate, orgName }: { onCreate: () => void; orgName: string | null }) {
  const { t } = useT("event-dashboard")
  return (
    <EmptyState
      variant="detail"
      icon={iconMap.Calendar}
      title={orgName ? t("first_event.title_org", { org: orgName }) : t("first_event.title")}
      body={orgName ? t("first_event.body_org", { org: orgName }) : t("first_event.body")}
      cta={{ label: t("first_event.cta"), onPress: onCreate }}
    />
  )
}
