import React, { useCallback, useMemo, useState } from "react"
import { View } from "react-native"
import type { NotificationPrefsDTO } from "@civfix/contract"
import { makeThemedStyles, useTheme } from "../theme"
import { Text, iconMap } from "../typography"
import {
  EmptyState,
  SettingsRow,
  SettingsSection,
  SignInPrompt,
  SkeletonGroup,
  SkeletonList,
  SkeletonText,
} from "../primitives"
import {
  useNotificationPrefs,
  useUpdateNotificationPrefs,
  useAuthState,
  useRequireAuth,
} from "../data"
import { usePush } from "../capabilities"
import { useScrollHost } from "../shell/ScrollHost"
import { useT } from "../i18n"

export function NotificationPrefsBody() {
  const styles = useStyles()
  const th = useTheme()
  const { ScrollView } = useScrollHost()
  const { t } = useT("notifications-prefs")
  const { isAuthenticated, isPending } = useAuthState()
  const requireAuth = useRequireAuth()
  const push = usePush()

  const query = useNotificationPrefs()
  const update = useUpdateNotificationPrefs()
  const prefs = query.data
  // A failed save keeps its reason on screen until the next save succeeds (S36: no fading toast for an
  // error the person has to act on); the switch itself snaps back through the optimistic rollback.
  const [saveFailed, setSaveFailed] = useState(false)
  const saveHandlers = useMemo(
    () => ({ onError: () => setSaveFailed(true), onSuccess: () => setSaveFailed(false) }),
    [],
  )

  const onTogglePush = useCallback(
    (next: boolean) => {
      update.mutate({ push: next }, saveHandlers)
      if (next && push.isAvailable()) void push.registerForToken()
    },
    [update, push, saveHandlers],
  )

  const onToggle = useCallback(
    (key: keyof NotificationPrefsDTO, next: boolean) => {
      update.mutate({ [key]: next }, saveHandlers)
    },
    [update, saveHandlers],
  )

  if (!isAuthenticated && !isPending) {
    return (
      <View style={styles.stateFill}>
        <SignInPrompt
          icon={iconMap.Bell}
          variant="detail"
          title={t("signedOut.title")}
          body={t("signedOut.body")}
          onSignIn={() => requireAuth(() => {}, { next: "/notifications/prefs" })}
        />
      </View>
    )
  }
  if (isPending || query.isLoading) {
    return (
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <SkeletonGroup>
          <SkeletonText width="18%" height={11} style={styles.skeletonLabel} />
          <SkeletonList rows={1} kind="settings" />
        </SkeletonGroup>
        <SkeletonGroup style={styles.sectionGap}>
          <SkeletonText width="28%" height={11} style={styles.skeletonLabel} />
          <SkeletonList rows={4} kind="settings" />
        </SkeletonGroup>
      </ScrollView>
    )
  }
  if (query.isError || !prefs) {
    return (
      <View style={styles.stateFill}>
        <EmptyState
          kind="error"
          variant="detail"
          icon={iconMap.CloudOff}
          title={t("error.title")}
          body={t("error.body")}
          onRetry={() => void query.refetch()}
        />
      </View>
    )
  }

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {saveFailed ? (
        <Text variant="footnote" color={th.colors.danger} style={styles.saveError} accessibilityLiveRegion="polite">
          {t("save_error")}
        </Text>
      ) : null}
      <SettingsSection>
        <SettingsRow
          label={t("push.label")}
          sub={t("push.helper")}
          toggle={{ value: prefs.push, onValueChange: onTogglePush }}
        />
      </SettingsSection>

      <SettingsSection label={t("categories.section")} dividerInset="text" style={styles.sectionGap}>
        <SettingsRow
          label={t("categories.reportUpdates.label")}
          sub={t("categories.reportUpdates.helper")}
          toggle={{ value: prefs.reportUpdates, onValueChange: (v) => onToggle("reportUpdates", v) }}
        />
        <SettingsRow
          label={t("categories.eventChat.label")}
          sub={t("categories.eventChat.helper")}
          toggle={{ value: prefs.cleanupChat, onValueChange: (v) => onToggle("cleanupChat", v) }}
        />
        <SettingsRow
          label={t("categories.mentions.label")}
          sub={t("categories.mentions.helper")}
          toggle={{ value: prefs.mentions ?? true, onValueChange: (v) => onToggle("mentions", v) }}
        />
        <SettingsRow
          label={t("categories.follows.label")}
          sub={t("categories.follows.helper")}
          toggle={{ value: prefs.follows, onValueChange: (v) => onToggle("follows", v) }}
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
    paddingTop: t.space["4"],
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
  saveError: {
    marginBottom: t.space["3"],
    marginHorizontal: t.space["4"],
  },
}))
