import React, { useCallback, useRef, useState } from "react"
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native"
import { BUTTON_HEIGHT, Icon, Text, iconMap } from "@civfix/ui"
import { useT } from "@civfix/ui/i18n"
import { focusRingProps, makeThemedStyles, useTheme } from "@/theme"
import { retrySessionRestore } from "@/hooks/useBootGate"
import { LAUNCH_SCHEME, launchTheme } from "@/boot/launchTheme"
import { useAuthStore } from "@/store/authStore"

const MIN_TOUCH_TARGET = 44

export function BootOfflineGate() {
  const { t } = useT("mobile-branding")
  const th = launchTheme
  const styles = useStyles.for(LAUNCH_SCHEME)
  const signOut = useAuthStore((s) => s.signOut)
  const [signingOut, setSigningOut] = useState(false)
  const inFlight = useRef(false)
  const onSignOut = useCallback(async () => {
    if (inFlight.current) return
    inFlight.current = true
    setSigningOut(true)
    try {
      await signOut()
    } finally {
      inFlight.current = false
      setSigningOut(false)
    }
  }, [signOut])

  return (
    <View style={styles.gate}>
      <Icon icon={iconMap.CloudOff} size="lg" color={th.colors.text2} />
      <Text variant="title2" color={th.colors.text} style={styles.title}>
        {t("boot.offline_title")}
      </Text>
      <Text variant="body" color={th.colors.text2} style={styles.body}>
        {t("boot.offline_body")}
      </Text>
      <Pressable
        accessibilityRole="button"
        onPress={retrySessionRestore}
        {...focusRingProps}
        style={({ pressed }) => [styles.primary, pressed ? styles.pressed : null]}
      >
        <Text variant="headline" style={styles.primaryLabel}>{t("boot.retry")}</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("boot.sign_out")}
        accessibilityState={{ disabled: signingOut, busy: signingOut }}
        disabled={signingOut}
        onPress={() => void onSignOut()}
        {...focusRingProps}
        style={({ pressed }) => [styles.secondary, pressed ? styles.pressed : null]}
      >
        {signingOut ? (
          <ActivityIndicator color={th.colors.text2} />
        ) : (
          <Text variant="headline" style={styles.secondaryLabel}>{t("boot.sign_out")}</Text>
        )}
      </Pressable>
    </View>
  )
}

export function BootConnectivityNotice() {
  const { t } = useT("mobile-branding")
  const th = useTheme()
  const styles = useStyles()

  return (
    <View style={styles.notice}>
      <Icon icon={iconMap.CloudOff} size="md" color={th.colors.text2} />
      <View style={styles.noticeCopy}>
        <Text variant="headline" style={styles.noticeTitle}>{t("boot.offline_title")}</Text>
        <Text variant="footnote" style={styles.noticeBody}>{t("boot.offline_body")}</Text>
        <Pressable
          accessibilityRole="button"
          onPress={retrySessionRestore}
          {...focusRingProps}
          style={({ pressed }) => [styles.noticeAction, pressed ? styles.pressed : null]}
        >
          <Text variant="footnoteStrong" style={styles.noticeActionLabel}>{t("boot.retry")}</Text>
        </Pressable>
      </View>
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  pressed: { opacity: 0.82 },
  gate: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: t.colors.bg,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: t.space["8"],
  },
  title: {
    marginTop: t.space["4"],
    textAlign: "center",
  },
  body: {
    marginTop: t.space["2"],
    textAlign: "center",
    maxWidth: 300,
  },
  primary: {
    marginTop: t.space["6"],
    alignSelf: "stretch",
    minHeight: BUTTON_HEIGHT.regular,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: t.space["5"],
    borderRadius: t.radius.pill,
    backgroundColor: t.colors.action,
  },
  primaryLabel: {
    color: t.colors.onAction,
  },
  secondary: {
    marginTop: t.space["2"],
    alignSelf: "center",
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: "center",
    paddingHorizontal: t.space["4"],
  },
  secondaryLabel: {
    color: t.colors.text2,
  },
  notice: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: t.space["3"],
    borderRadius: t.radius.md,
    backgroundColor: t.colors.fill,
    padding: t.space["3"],
  },
  noticeCopy: { flex: 1, gap: t.space["1"] },
  noticeTitle: {
    color: t.colors.text,
  },
  noticeBody: {
    color: t.colors.text2,
  },
  noticeAction: {
    alignSelf: "flex-start",
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: "center",
    marginTop: t.space["1"],
  },
  noticeActionLabel: {
    color: t.colors.actionText,
  },
}))
