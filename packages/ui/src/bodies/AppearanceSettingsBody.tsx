import React from "react"
import { AppearanceOptionList } from "./AppearanceOptionList"
import { SettingsPage } from "./settings/SettingsPage"

export function AppearanceSettingsBody() {
  return (
    <SettingsPage>
      <AppearanceOptionList />
    </SettingsPage>
  )
}
