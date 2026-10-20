import React, { useCallback, useState } from "react"
import { View } from "react-native"
import type { NotificationPrefsDTO } from "@civfix/contract"
import { makeThemedStyles } from "../theme"
import { iconMap } from "../typography"
import {
  EmptyState,
  ListRow,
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
  const { ScrollView } = useScrollHost()
  const { t } = useT("notifications-prefs")
  const { isAuthenticated, isPending } = useAuthState()
  const requireAuth = useRequireAuth()
  const push = usePush()

  const query = useNotificationPrefs()
  const update = useUpdateNotificationPrefs()
  const prefs = query.data
  // A failed save keeps its reason under the switch that failed until the next save succeeds (S36: no fading
  // toast for an error the person has to act on); the switch itself snaps back through the optimistic rollback.
  type PrefKey = keyof NotificationPrefsDTO
  const [failedKey, setFailedKey] = useState<PrefKey | null>(null)
  const handlersFor = useCallback(
    (key: PrefKey) => ({ onError: () => setFailedKey(key), onSuccess: () => setFailedKey(null) }),
    [],
  )
  const subFor = (key: PrefKey, helper: string) =>
    ({ sub: helper, error: failedKey === key ? t("save_error") : undefined })

  const onTogglePush = useCallback(
    (next: boolean) => {
      update.mutate({ push: next }, handlersFor("push"))
      if (next && push.isAvailable()) void push.registerForToken()
    },
    [update, push, handlersFor],
  )

  const onToggle = useCallback(
    (key: keyof NotificationPrefsDTO, next: boolean) => {
      update.mutate({ [key]: next }, handlersFor(key))
    },
    [update, handlersFor],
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
          ground="grouped"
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
      <SettingsSection>
        <ListRow
          variant="setting"
          title={t("push.label")}
          {...subFor("push", t("push.helper"))}
          toggle={{ value: prefs.push, onValueChange: onTogglePush }}
        />
      </SettingsSection>

      <SettingsSection label={t("categories.section")} style={styles.sectionGap}>
        <ListRow
          variant="setting"
          title={t("categories.reportUpdates.label")}
          {...subFor("reportUpdates", t("categories.reportUpdates.helper"))}
          toggle={{ value: prefs.reportUpdates, onValueChange: (v) => onToggle("reportUpdates", v) }}
        />
        <ListRow
          variant="setting"
          title={t("categories.eventChat.label")}
          {...subFor("cleanupChat", t("categories.eventChat.helper"))}
          toggle={{ value: prefs.cleanupChat, onValueChange: (v) => onToggle("cleanupChat", v) }}
        />
        <ListRow
          variant="setting"
          title={t("categories.mentions.label")}
          {...subFor("mentions", t("categories.mentions.helper"))}
          toggle={{ value: prefs.mentions ?? true, onValueChange: (v) => onToggle("mentions", v) }}
        />
        <ListRow
          variant="setting"
          title={t("categories.follows.label")}
          {...subFor("follows", t("categories.follows.helper"))}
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
}))
