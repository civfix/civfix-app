import React, { useMemo } from "react"
import { View } from "react-native"
import type { OrganizationDTO } from "@civfix/contract"
import { makeThemedStyles } from "../../../theme"
import { iconMap, type LucideIcon } from "../../../typography"
import { Avatar, PopoverMenu, Button } from "../../../primitives"
import { OrgLogo } from "../OrgLogo"
import { useAuthState } from "../../../data"
import { useT } from "../../../i18n"
import type { DashboardScope } from "./dashboardModel"
import type { ScopeMenuState } from "./useScopeMenu"

const SCOPE_AVATAR = 20

const SCOPE_MENU_SELF = "self"

const SCOPE_PILL_MAX_WIDTH = "60%"

function scopeMarkIcon(name: string, seed: string, photoUrl: string | null, org: boolean): LucideIcon {
  return function ScopeMark() {
    return org ? (
      <OrgLogo name={name} logoUrl={photoUrl} size={SCOPE_AVATAR} />
    ) : (
      <Avatar name={name} seed={seed} photoUrl={photoUrl} size={SCOPE_AVATAR} decorative />
    )
  }
}

export interface DashboardHeaderProps {
  scope: DashboardScope
  teaching: boolean
  scopeMenu: ScopeMenuState
  onCreate: () => void
}

/**
 * One line above the list: whose events these are (when you also host for an organization) and the way to
 * add one. The page title is the toolbar's; a count of the list below it would only repeat the list.
 */
export function DashboardHeader({ scope, teaching, scopeMenu, onCreate }: DashboardHeaderProps) {
  const styles = useStyles()
  const { t } = useT("event-dashboard")
  const { user } = useAuthState()

  const scopeName = scope.org?.name ?? t("scope.you")
  const avatarName = scope.org ? scope.org.name : (user?.displayName ?? t("scope.you"))
  const avatarSeed = scope.org ? scope.org.id : (user?.id ?? SCOPE_MENU_SELF)
  const avatarPhoto = scope.org ? (scope.org.logoUrl ?? null) : (user?.avatarUrl ?? null)
  // A new component type per render would remount the mark's image on every dashboard tick.
  const scopeIcon = useMemo(
    () => scopeMarkIcon(avatarName, avatarSeed, avatarPhoto, scope.org !== null),
    [avatarName, avatarSeed, avatarPhoto, scope.org],
  )

  if (!scope.selectorVisible && teaching) return null

  return (
    <View style={styles.header}>
      {scope.selectorVisible ? (
        <View ref={scopeMenu.anchorRef} style={styles.scopeSlot}>
          <Button
            variant="secondary"
            size="compact"
            menu
            icon={scopeIcon}
            label={scopeName}
            accessibilityLabel={t("scope.a11y", { name: scopeName })}
            onPress={scopeMenu.show}
          />
        </View>
      ) : (
        <View style={styles.spacer} />
      )}
      {teaching ? null : (
        <Button
          variant="secondary"
          size="compact"
          icon={iconMap.Plus}
          label={t("create.short")}
          accessibilityLabel={
            scope.org ? t("create.a11y_org", { org: scope.org.name }) : t("create.a11y_personal")
          }
          onPress={onCreate}
        />
      )}
    </View>
  )
}

export interface ScopeMenuProps {
  scopeMenu: ScopeMenuState
  orgs: readonly OrganizationDTO[]
  activeOrgId: string | null
  onSelect: (orgId: string | null) => void
}

export function ScopeMenu({ scopeMenu, orgs, activeOrgId, onSelect }: ScopeMenuProps) {
  const { t } = useT("event-dashboard")
  return (
    <PopoverMenu
      visible={scopeMenu.open}
      anchorRect={scopeMenu.rect}
      align="left"
      onClose={scopeMenu.close}
      items={[
        {
          key: SCOPE_MENU_SELF,
          label: t("scope.you"),
          accessibilityLabel: t("scope.menu_a11y"),
          ...(activeOrgId === null ? { icon: "Check" as const } : {}),
          onPress: () => {
            scopeMenu.close()
            onSelect(null)
          },
        },
        ...orgs.map((org) => ({
          key: org.id,
          label: org.name,
          ...(activeOrgId === org.id ? { icon: "Check" as const } : {}),
          onPress: () => {
            scopeMenu.close()
            onSelect(org.id)
          },
        })),
      ]}
    />
  )
}

const useStyles = makeThemedStyles((t) => ({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: t.space["3"],
  },
  scopeSlot: {
    flexShrink: 1,
    maxWidth: SCOPE_PILL_MAX_WIDTH,
  },
  spacer: {
    flex: 1,
  },
}))
