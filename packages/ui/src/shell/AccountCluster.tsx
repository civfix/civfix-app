import React from "react"
import { Pressable, StyleSheet, View } from "react-native"
import {
  focusRingProps,
  makeThemedStyles,
  useTheme,
  webCursor,
  webHover,
  webTransition,
  HOVERED_OPACITY,
  PRESSED_OPACITY_SUBTLE,
} from "../theme"
import { Avatar, GlassButton } from "../primitives"
import { Text, Icon, iconMap } from "../typography"
import { ChromeSurface } from "../surface"
import { useNavStore } from "../nav"
import { useAuthState, useNotifications, useRequireAuth } from "../data"
import { useT } from "../i18n"
import { HEADER_GLYPH_SIZE } from "../primitives/headerControls"
import { MapThemeToggle } from "../map/MapThemeToggle"
import { MAP_ACTION_GAP, MAP_ACTION_SIZE, MAP_SIGN_IN_PAD_H } from "./expandedFramePlan"

/**
 * The expanded top bar's right end: notifications, the appearance switch and the profile. Signed out there is
 * nothing to notify, so the bell is left out and the profile is Sign in.
 */
export function AccountCluster() {
  const styles = useStyles()
  const { isAuthenticated, isPending } = useAuthState()
  if (isPending) return null
  return (
    <View style={styles.row}>
      {isAuthenticated ? <ActivityBell /> : null}
      <MapThemeToggle variant="glass" />
      {isAuthenticated ? <ProfileAvatarButton /> : <SignInPill />}
    </View>
  )
}

function ActivityBell() {
  const th = useTheme()
  const { t } = useT("map-ui")
  const { t: tn } = useT("notifications")
  const { unreadCount } = useNotifications()
  const unread = unreadCount > 0
  const label = t("actions.notifications")
  return (
    <GlassButton
      accessibilityLabel={unread ? tn("row.unreadSuffix", { title: label }) : label}
      onPress={() => useNavStore.getState().push({ kind: "activity" })}
      dot={unread}
    >
      <Icon icon={iconMap.Bell} size={HEADER_GLYPH_SIZE} color={th.colors.text2} />
    </GlassButton>
  )
}

function ProfileAvatarButton() {
  const styles = useStyles()
  const th = useTheme()
  const { user } = useAuthState()
  const { t } = useT("map-ui")
  const { t: tNav } = useT("nav")
  return (
    <Pressable
      onPress={() => useNavStore.getState().push({ kind: "profile" })}
      accessibilityRole="button"
      accessibilityLabel={t("profile.open")}
      {...focusRingProps}
      style={(state) => [
        styles.avatarWrap,
        th.shadows.raised,
        webCursor(),
        webTransition,
        webHover(state) ? styles.hovered : null,
        state.pressed ? styles.pressed : null,
      ]}
    >
      <Avatar
        name={user?.displayName ?? tNav("fallback_you")}
        photoUrl={user?.avatarUrl ?? null}
        seed={user?.id}
        size={MAP_ACTION_SIZE}
      />
    </Pressable>
  )
}

/** A worded control, not a log-in glyph: "Sign in" is the one place a signed-out visitor starts (S45). */
export function SignInPill() {
  const styles = useStyles()
  const th = useTheme()
  const requireAuth = useRequireAuth()
  const { t } = useT("map-ui")
  return (
    <Pressable
      onPress={() => requireAuth(() => useNavStore.getState().push({ kind: "profile" }))}
      accessibilityRole="button"
      accessibilityLabel={t("profile.signIn")}
      {...focusRingProps}
      style={(state) => [
        styles.signInPill,
        th.shadows.raised,
        webCursor(),
        webTransition,
        webHover(state) ? styles.hovered : null,
        state.pressed ? styles.pressed : null,
      ]}
    >
      <ChromeSurface kind="button" style={StyleSheet.absoluteFill} pointerEvents="none" />
      <Text variant="headline" color={th.colors.text}>
        {t("profile.signIn")}
      </Text>
    </Pressable>
  )
}

const useStyles = makeThemedStyles((t) => ({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: MAP_ACTION_GAP,
  },
  avatarWrap: {
    width: MAP_ACTION_SIZE,
    height: MAP_ACTION_SIZE,
    borderRadius: MAP_ACTION_SIZE / 2,
  },
  signInPill: {
    height: MAP_ACTION_SIZE,
    paddingHorizontal: MAP_SIGN_IN_PAD_H,
    borderRadius: t.radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.chrome.button.border,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  hovered: {
    opacity: HOVERED_OPACITY,
  },
  pressed: {
    opacity: PRESSED_OPACITY_SUBTLE,
  },
}))
