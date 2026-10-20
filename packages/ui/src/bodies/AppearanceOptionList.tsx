import React, { useCallback, useEffect, useState } from "react"
import {
  APPEARANCE_PREFERENCES,
  setAppearancePreference,
  useAppearancePreference,
  type AppearancePreference,
} from "../theme"
import { View } from "react-native"
import { useHaptics } from "../capabilities"
import { SettingsSection } from "../primitives"
import { RadioOptionRow } from "../primitives/RadioOptionRow"
import { useT } from "../i18n"
import {
  appearanceCommit,
  appearancePressTarget,
  appearanceRowState,
  scheduleAfterPaint,
  type AppearancePending,
} from "./appearanceSelection"

const AppearanceRow = React.memo(function AppearanceRow({
  code,
  label,
  sub,
  selected,
  pending,
  onSelect,
}: {
  code: AppearancePreference
  label: string
  sub?: string
  selected: boolean
  pending: boolean
  onSelect: (code: AppearancePreference) => void
}) {
  const onPress = useCallback(() => onSelect(code), [onSelect, code])
  return (
    <RadioOptionRow
      label={label}
      sub={sub}
      selected={selected}
      pending={pending}
      onPress={onPress}
    />
  )
})

/** `framed` false inside a surface that is already a card (the map's appearance popover). */
export function AppearanceOptionList({ framed = true }: { framed?: boolean }) {
  const preference = useAppearancePreference()
  const haptics = useHaptics()
  const { t } = useT("appearance-settings")
  const [pending, setPending] = useState<AppearancePending | null>(null)

  const onSelect = useCallback(
    (code: AppearancePreference) => {
      const next = appearancePressTarget(code, pending, preference)
      if (next === pending) return
      haptics.selection()
      setPending(next)
    },
    [haptics, pending, preference],
  )

  useEffect(() => {
    const commit = appearanceCommit(pending, preference)
    if (commit.kind === "idle") return
    if (commit.kind === "clear") {
      setPending(null)
      return
    }
    return scheduleAfterPaint(() => setAppearancePreference(commit.preference))
  }, [pending, preference])

  const rows = APPEARANCE_PREFERENCES.map((code) => {
        const row = appearanceRowState(code, pending, preference)
        return (
          <AppearanceRow
            key={code}
            code={code}
            label={t(`option.${code}`)}
            sub={code === "system" ? t("option.system_sub") : undefined}
            selected={row.selected}
            pending={row.pending}
            onSelect={onSelect}
          />
        )
      })
  return (
    <View accessibilityRole="radiogroup">
      {framed ? <SettingsSection>{rows}</SettingsSection> : <View>{rows}</View>}
    </View>
  )
}
