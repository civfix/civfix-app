import React, { useCallback, useState } from "react"
import { View } from "react-native"
import { useAppearancePreference, makeThemedStyles, useTheme } from "../theme"
import { Icon, Text, iconMap } from "../typography"
import {
  Avatar,
  ListRow,
  LIST_LEADING,
  SettingsSection,
  DONATE_URL,
  PRIVACY_URL,
  TERMS_URL,
  sourceCommit,
  sourceUrl,
  useToast,
} from "../primitives"
import { useAuthState, useLogout, useMyProfile, useRequireAuth } from "../data"
import { useOpenExternal } from "../capabilities"
import { useNavStore, type DetailKind } from "../nav"
import { useScrollHost } from "../shell/ScrollHost"
import { useLocale, useT, supportedLocales } from "../i18n"
import { DeleteAccountModal } from "./DeleteAccountModal"
import { DataExportRow } from "./settings/DataExportRow"

const SHORT_COMMIT_LENGTH = 7

export function SettingsBody() {
  const { ScrollView } = useScrollHost()
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("settings")
  const { isAuthenticated, isPending, user } = useAuthState()
  const requireAuth = useRequireAuth()
  const logout = useLogout()
  const openExternal = useOpenExternal()
  const toast = useToast()
  const { locale } = useLocale()
  const appearance = useAppearancePreference()
  const { t: tAppearance } = useT("appearance-settings")
  const [deleteOpen, setDeleteOpen] = useState(false)
  // The session's avatar is not refreshed after a photo change; the profile is what Edit profile and the
  // profile page draw, so the identity row reads the same face.
  const profile = useMyProfile().data?.profile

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
  const signedIn = isAuthenticated && user != null
  const signedOut = !isAuthenticated && !isPending

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {signedIn ? (
        <SettingsSection>
          <ListRow
            leading={
              <Avatar
                name={profile?.name ?? user.displayName}
                seed={user.id}
                photoUrl={profile ? profile.avatarUrl : user.avatarUrl}
                gradient={profile?.avatar ?? null}
                size={LIST_LEADING}
                decorative
              />
            }
            title={profile?.name ?? user.displayName}
            titleLines={1}
            sub={user.handle ? `@${user.handle}` : undefined}
            onPress={() => pushKind("settings-account")}
            chevron
            accessibilityLabel={t("profile.a11y", { name: user.displayName })}
          />
        </SettingsSection>
      ) : signedOut ? (
        <SettingsSection>
          <ListRow
            leading={
              <View style={styles.placeholderAvatar}>
                <Icon icon={iconMap.User} size="md" color={th.colors.text2} />
              </View>
            }
            title={t("signedOut.title")}
            sub={<Text variant="footnote">{t("signedOut.body")}</Text>}
            onPress={() => requireAuth(() => {}, { next: "/settings" })}
            chevron
          />
        </SettingsSection>
      ) : null}

      {signedIn ? (
        <SettingsSection style={styles.sectionGap}>
          <ListRow
            variant="setting"
            title={t("notifications.label")}
            onPress={() => pushKind("notification-prefs")}
            chevron
          />
          <ListRow
            variant="setting"
            title={t("privacy.label")}
            onPress={() => pushKind("settings-privacy")}
            chevron
          />
        </SettingsSection>
      ) : null}

      <SettingsSection label={t("section.app")} style={styles.sectionGap}>
        <ListRow
          variant="setting"
          title={t("language.label")}
          trailing={localeName}
          onPress={() => pushKind("language-settings")}
          chevron
        />
        <ListRow
          variant="setting"
          title={t("appearance.label")}
          trailing={appearanceName}
          onPress={() => pushKind("appearance-settings")}
          chevron
        />
      </SettingsSection>

      <SettingsSection label={t("section.about")} style={styles.sectionGap}>
        <ListRow variant="setting" title={t("support_civfix")} onPress={() => openUrl(DONATE_URL)} external />
        <ListRow variant="setting" title={t("terms")} onPress={() => openUrl(TERMS_URL)} external />
        <ListRow variant="setting" title={t("privacy_policy")} onPress={() => openUrl(PRIVACY_URL)} external />
        <ListRow
          variant="setting"
          title={t("source_code")}
          trailing={sourceCommit().slice(0, SHORT_COMMIT_LENGTH) || undefined}
          onPress={() => openUrl(sourceUrl())}
          external
        />
      </SettingsSection>

      {signedIn ? (
        <>
          <SettingsSection label={t("section.account")} style={styles.sectionGap}>
            <ListRow variant="setting" title={t("email.label")} trailing={user.email ?? t("email.none")} />
            <DataExportRow email={user.email} handle={user.handle} />
            <ListRow
              variant="setting"
              title={t("delete_account")}
              sub={user.email ? undefined : t("delete_no_email")}
              destructive
              onPress={() => setDeleteOpen(true)}
            />
          </SettingsSection>

          <SettingsSection style={styles.sectionGap}>
            <ListRow variant="setting" title={t("sign_out")} onPress={() => void logout()} />
          </SettingsSection>

          <DeleteAccountModal visible={deleteOpen} email={user.email} handle={user.handle} onClose={() => setDeleteOpen(false)} />
        </>
      ) : null}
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
    paddingTop: t.space["4"],
    paddingBottom: t.space["10"],
  },
  sectionGap: {
    marginTop: t.space["6"],
  },
  placeholderAvatar: {
    width: LIST_LEADING,
    height: LIST_LEADING,
    borderRadius: t.radius.pill,
    backgroundColor: t.colors.fill,
    alignItems: "center",
    justifyContent: "center",
  },
}))
