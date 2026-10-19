import React, { useCallback } from "react"
import { View } from "react-native"
import { makeThemedStyles } from "../theme"
import { iconMap } from "../typography"
import {
  SettingsRow,
  SettingsSection,
  SignInPrompt,
  SkeletonGroup,
  SkeletonList,
  SkeletonText,
  useToast,
} from "../primitives"
import {
  useAuthState,
  useRequireAuth,
  useUpdatePrivacySettings,
  type PrivacySettingsVars,
} from "../data"
import { useNavStore } from "../nav"
import { useScrollHost } from "../shell/ScrollHost"
import { useT } from "../i18n"

export function SettingsPrivacyBody() {
  const { ScrollView } = useScrollHost()
  const styles = useStyles()
  const { t } = useT("settings-privacy")
  const { isAuthenticated, isPending, user } = useAuthState()
  const requireAuth = useRequireAuth()
  const updatePrivacy = useUpdatePrivacySettings()
  const toast = useToast()

  const allowDms = user?.allowDirectMessages ?? true
  const showHours = user?.showVolunteerHours === true

  const savePrivacy = useCallback(
    (next: PrivacySettingsVars) => {
      updatePrivacy.mutate(next, {
        onError: () => toast.show(t("save_error"), { variant: "error" }),
      })
    },
    [updatePrivacy, toast, t],
  )

  const openBlocked = useCallback(() => {
    useNavStore.getState().push({ kind: "blocked" })
  }, [])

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
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <SkeletonGroup>
          <SkeletonText width="30%" height={11} style={styles.skeletonLabel} />
          <SkeletonList rows={2} kind="settings" />
        </SkeletonGroup>
        <SkeletonGroup style={styles.skeletonSection}>
          <SkeletonText width="26%" height={11} style={styles.skeletonLabel} />
          <SkeletonList rows={2} kind="settings" />
        </SkeletonGroup>
      </ScrollView>
    )
  }

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <SettingsSection label={t("section.visibility")}>
        <SettingsRow
          label={t("allowDms.label")}
          sub={t("allowDms.helper")}
          toggle={{ value: allowDms, onValueChange: (next) => savePrivacy(next) }}
        />
        <SettingsRow
          label={t("showHours.label")}
          sub={t("showHours.helper")}
          toggle={{
            value: showHours,
            onValueChange: (next) => savePrivacy({ showVolunteerHours: next }),
          }}
        />
      </SettingsSection>

      <SettingsSection label={t("section.safety")} style={styles.sectionGap}>
        <SettingsRow
          icon="Ban"
          label={t("blocked.label")}
          sub={t("blocked.sub")}
          onPress={openBlocked}
        />
      </SettingsSection>
    </ScrollView>
  )
}

const useStyles = makeThemedStyles((t) => ({
  scroll: {
    flex: 1,
    backgroundColor: t.colors.bgGrouped,
  },
  content: {
    paddingHorizontal: t.space["4"],
    paddingTop: t.space["2"],
    paddingBottom: t.space["10"],
  },
  stateFill: {
    flex: 1,
  },
  sectionGap: {
    marginTop: t.space["6"],
  },
  skeletonLabel: {
    marginBottom: t.space["3"],
  },
  skeletonSection: {
    marginTop: t.space["6"],
  },
}))
