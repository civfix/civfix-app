import React, { useCallback } from "react"
import { View } from "react-native"
import { useAppearancePreference, makeThemedStyles } from "../theme"
import { iconMap } from "../typography"
import {
  SettingsRow,
  SettingsSection,
  SignInPrompt,
  DONATE_URL,
  PRIVACY_URL,
  TERMS_URL,
  sourceCommit,
  sourceUrl,
  useToast,
} from "../primitives"
import { useAuthState, useLogout, useRequireAuth } from "../data"
import { useOpenExternal } from "../capabilities"
import { useNavStore, type DetailKind } from "../nav"
import { useScrollHost } from "../shell/ScrollHost"
import { useLocale, useT, supportedLocales } from "../i18n"
import { useOnboardingTourPresenter } from "./onboardingTour"

const SHORT_COMMIT_LENGTH = 7

export function SettingsBody() {
  const { ScrollView } = useScrollHost()
  const styles = useStyles()
  const { t } = useT("settings")
  const { isAuthenticated, isPending } = useAuthState()
  const requireAuth = useRequireAuth()
  const logout = useLogout()
  const openExternal = useOpenExternal()
  const toast = useToast()
  const { locale } = useLocale()
  const appearance = useAppearancePreference()
  const { t: tAppearance } = useT("appearance-settings")
  const presentTour = useOnboardingTourPresenter()

  const pushKind = useCallback((kind: DetailKind) => {
    useNavStore.getState().push({ kind })
  }, [])

  const openUrl = useCallback(
    (url: string) => {
      const showOpenError = () => toast.show(t("open_error"), { variant: "error" })
      if (!openExternal) {
        showOpenError()
        return
      }
      openExternal.open(url).catch(showOpenError)
    },
    [openExternal, toast, t],
  )

  const localeName =
    supportedLocales.find((entry) => entry.code === locale)?.nativeName ?? locale
  const appearanceName = tAppearance(`option.${appearance}`)
  const signedOut = !isAuthenticated && !isPending

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {signedOut ? (
        <View style={styles.promptBox}>
          <SignInPrompt
            icon={iconMap.Settings}
            variant="detail"
            title={t("signedOut.title")}
            body={t("signedOut.body")}
            onSignIn={() => requireAuth(() => {}, { next: "/settings" })}
          />
        </View>
      ) : null}

      {signedOut ? null : (
        <SettingsSection label={t("section.account")}>
          <SettingsRow
            icon="AtSign"
            label={t("account.label")}
            sub={t("account.sub")}
            onPress={() => pushKind("settings-account")}
          />
          <SettingsRow
            icon="Bell"
            label={t("notifications.label")}
            sub={t("notifications.sub")}
            onPress={() => pushKind("notification-prefs")}
          />
          <SettingsRow
            icon="ShieldCheck"
            label={t("privacy.label")}
            sub={t("privacy.sub")}
            onPress={() => pushKind("settings-privacy")}
          />
        </SettingsSection>
      )}

      <SettingsSection label={t("section.app")} style={signedOut ? undefined : styles.sectionGap}>
        <SettingsRow
          icon="Languages"
          label={t("language.label")}
          value={localeName}
          onPress={() => pushKind("language-settings")}
        />
        <SettingsRow
          icon="SunMoon"
          label={t("appearance.label")}
          value={appearanceName}
          onPress={() => pushKind("appearance-settings")}
        />
        {presentTour ? (
          <SettingsRow
            icon="Compass"
            label={t("tour.label")}
            sub={t("tour.sub")}
            onPress={presentTour}
          />
        ) : null}
      </SettingsSection>

      <SettingsSection label={t("section.about")} style={styles.sectionGap}>
        <SettingsRow icon="Heart" label={t("support_civfix")} onPress={() => openUrl(DONATE_URL)} />
        <SettingsRow icon="FileText" label={t("terms")} onPress={() => openUrl(TERMS_URL)} />
        <SettingsRow icon="Lock" label={t("privacy_policy")} onPress={() => openUrl(PRIVACY_URL)} />
        <SettingsRow
          icon="ExternalLink"
          label={t("source_code")}
          value={sourceCommit().slice(0, SHORT_COMMIT_LENGTH) || undefined}
          onPress={() => openUrl(sourceUrl())}
        />
      </SettingsSection>

      {signedOut ? null : (
        <SettingsSection style={styles.sectionGap}>
          <SettingsRow
            icon="LogOut"
            label={t("sign_out")}
            variant="destructive"
            onPress={() => void logout()}
          />
        </SettingsSection>
      )}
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
  promptBox: {
    minHeight: 300,
    marginBottom: t.space["6"],
  },
  sectionGap: {
    marginTop: t.space["6"],
  },
}))
