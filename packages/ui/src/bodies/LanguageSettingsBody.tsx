import React from "react"
import { View } from "react-native"
import { SettingsSection } from "../primitives"
import { RadioOptionRow } from "../primitives/RadioOptionRow"
import { useHaptics } from "../capabilities"
import { useLocale, useT, supportedLocales } from "../i18n"
import { SettingsPage } from "./settings/SettingsPage"

export function LanguageSettingsBody() {
  const { locale, setLocale } = useLocale()
  const haptics = useHaptics()
  const { t } = useT("language-settings")

  return (
    <SettingsPage>
      <View accessibilityRole="radiogroup" aria-label={t("title")}>
        <SettingsSection>
          {supportedLocales.map((l) => (
            <RadioOptionRow
              key={l.code}
              label={l.nativeName}
              selected={l.code === locale}
              pending={false}
              onPress={() => {
                if (l.code === locale) return
                haptics.selection()
                setLocale(l.code)
              }}
            />
          ))}
        </SettingsSection>
      </View>
    </SettingsPage>
  )
}
