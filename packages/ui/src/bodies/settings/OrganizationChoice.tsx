import React from "react"
import { View, StyleSheet } from "react-native"
import { makeThemedStyles, useTheme } from "../../theme"
import { Icon, Text, iconMap } from "../../typography"
import { AVATAR_SIZE, Avatar } from "../../primitives"
import { RadioOptionRow } from "../../primitives/RadioOptionRow"
import { actableOrganizations, useMyOrganizations } from "../../data"
import { useT } from "../../i18n"

/**
 * Which organization shows next to your name: one choice among the organizations you can act for, drawn as a
 * form field (label, an outlined box of choices, a helper line) so it reads as part of the edit-profile form
 * it is saved with.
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
    <View>
      <Text variant="footnoteStrong" style={styles.label} nativeID="organization-choice-label">
        {t("organization.label")}
      </Text>
      <View style={styles.box} accessibilityRole="radiogroup" aria-labelledby="organization-choice-label">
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
          <React.Fragment key={org.id}>
            <View style={styles.divider} />
            <RadioOptionRow
              leading={
                <Avatar
                  name={org.name}
                  seed={org.id}
                  photoUrl={org.logoUrl ?? null}
                  size={AVATAR_SIZE.compact}
                  style={styles.logo}
                  decorative
                />
              }
              label={org.name}
              selected={value === org.id}
              pending={false}
              onPress={() => pick(org.id)}
            />
          </React.Fragment>
        ))}
      </View>
      <Text variant="footnote" style={styles.helper}>
        {t("organization.footer")}
      </Text>
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  label: {
    marginBottom: t.space["2"],
  },
  box: {
    borderWidth: 1,
    borderColor: t.colors.outline,
    borderRadius: t.radius.md,
    overflow: "hidden",
    backgroundColor: t.colors.surface,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: t.colors.separator,
    marginLeft: t.space["4"] + AVATAR_SIZE.compact + t.space["3"],
  },
  logoSlot: {
    width: AVATAR_SIZE.compact,
    height: AVATAR_SIZE.compact,
    alignItems: "center",
    justifyContent: "center",
  },
  logo: {
    borderRadius: t.radius.sm,
  },
  helper: {
    marginTop: t.space["2"],
  },
}))
