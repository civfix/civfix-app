import React from "react"
import { View, StyleSheet } from "react-native"
import { makeThemedStyles, useTheme } from "../../theme"
import { Icon, iconMap } from "../../typography"
import { Avatar, LIST_LEADING, SettingsSection } from "../../primitives"
import { RadioOptionRow } from "../../primitives/RadioOptionRow"
import { actableOrganizations, useMyOrganizations } from "../../data"
import { useT } from "../../i18n"

/**
 * Which organization shows next to your name: one choice among the organizations you can act for. Controlled,
 * so the edit-profile form saves it with everything else.
 */
export function OrganizationChoice({
  value,
  onChange,
  disabled,
}: {
  value: string | null
  onChange: (next: string | null) => void
  disabled: boolean
}) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("settings-account")
  const orgs = useMyOrganizations()
  const rows = actableOrganizations(orgs.data) ?? []
  if (rows.length === 0) return null

  const pick = (next: string | null) => {
    if (!disabled && next !== value) onChange(next)
  }

  return (
    <View accessibilityRole="radiogroup" aria-label={t("organization.label")}>
      <SettingsSection label={t("organization.label")} footer={t("organization.footer")} dividerInset="icon">
        <RadioOptionRow
          leading={
            <View style={styles.logoSlot}>
              <Icon icon={iconMap.Building2} size="md" color={th.colors.text2} />
            </View>
          }
          label={t("organization.automatic")}
          sub={t("organization.automatic_sub")}
          selected={value === null}
          pending={false}
          onPress={() => pick(null)}
        />
        {rows.map((org) => (
          <RadioOptionRow
            key={org.id}
            leading={
              <Avatar
                name={org.name}
                seed={org.id}
                photoUrl={org.logoUrl ?? null}
                size={LIST_LEADING}
                style={styles.logo}
                decorative
              />
            }
            label={org.name}
            selected={value === org.id}
            pending={false}
            onPress={() => pick(org.id)}
          />
        ))}
      </SettingsSection>
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  logoSlot: {
    width: LIST_LEADING,
    height: LIST_LEADING,
    alignItems: "center",
    justifyContent: "center",
  },
  logo: {
    borderRadius: t.radius.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.separator,
  },
}))
