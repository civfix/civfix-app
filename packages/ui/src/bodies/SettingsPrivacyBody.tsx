import React, { useCallback, useState } from "react"
import { View } from "react-native"
import { makeThemedStyles } from "../theme"
import { iconMap } from "../typography"
import {
  ListRow,
  SettingsSection,
  SignInPrompt,
  SkeletonGroup,
  SkeletonList,
} from "../primitives"
import {
  useAuthState,
  useRequireAuth,
  useUpdatePrivacySettings,
  type PrivacySettingsVars,
} from "../data"
import { useNavStore } from "../nav"
import { useT } from "../i18n"
import { SettingsPage } from "./settings/SettingsPage"

type PrivacyKey = "allowDms" | "showHours"

export function SettingsPrivacyBody() {
  const styles = useStyles()
  const { t } = useT("settings-privacy")
  const { isAuthenticated, isPending, user } = useAuthState()
  const requireAuth = useRequireAuth()
  const updatePrivacy = useUpdatePrivacySettings()
  // A failed save keeps its reason under the switch that failed until the next save of that switch works,
  // the same rule as notification settings; the switch itself snaps back through the optimistic rollback.
  const [failedKey, setFailedKey] = useState<PrivacyKey | null>(null)

  const allowDms = user?.allowDirectMessages ?? true
  const showHours = user?.showVolunteerHours === true

  const save = useCallback(
    (key: PrivacyKey, next: PrivacySettingsVars) => {
      updatePrivacy.mutate(next, {
        onError: () => setFailedKey(key),
        onSuccess: () => setFailedKey((current) => (current === key ? null : current)),
      })
    },
    [updatePrivacy],
  )

  const subFor = (key: PrivacyKey, helper: string) =>
    failedKey === key ? { sub: t("save_error"), subTone: "danger" as const } : { sub: helper }

  if (!isAuthenticated && !isPending) {
    return (
      <View style={styles.stateFill}>
        <SignInPrompt
          icon={iconMap.Lock}
          variant="detail"
          title={t("signedOut.title")}
          body={t("signedOut.body")}
          onSignIn={() => requireAuth(() => {}, { next: "/settings/privacy" })}
        />
      </View>
    )
  }

  if (isPending) {
    return (
      <SettingsPage>
        <SkeletonGroup>
          <SkeletonList rows={2} kind="settings" />
        </SkeletonGroup>
        <SkeletonGroup style={styles.sectionGap}>
          <SkeletonList rows={1} kind="settings" />
        </SkeletonGroup>
      </SettingsPage>
    )
  }

  return (
    <SettingsPage>
      <SettingsSection>
        <ListRow
          variant="setting"
          title={t("allowDms.label")}
          {...subFor("allowDms", t("allowDms.helper"))}
          toggle={{ value: allowDms, onValueChange: (next) => save("allowDms", next) }}
        />
        <ListRow
          variant="setting"
          title={t("showHours.label")}
          {...subFor("showHours", t("showHours.helper"))}
          toggle={{ value: showHours, onValueChange: (next) => save("showHours", { showVolunteerHours: next }) }}
        />
      </SettingsSection>

      <SettingsSection style={styles.sectionGap}>
        <ListRow
          variant="setting"
          title={t("blocked.label")}
          onPress={() => useNavStore.getState().push({ kind: "blocked" })}
          chevron
        />
      </SettingsSection>
    </SettingsPage>
  )
}

const useStyles = makeThemedStyles((t) => ({
  stateFill: {
    flex: 1,
  },
  sectionGap: {
    marginTop: t.space["6"],
  },
}))
