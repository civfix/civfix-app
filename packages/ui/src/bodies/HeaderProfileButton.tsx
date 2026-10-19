import React, { useCallback } from "react"
import { Pressable, View } from "react-native"
import { focusRingProps, makeThemedStyles, useLayoutMode, useTheme, PRESSED_OPACITY_SUBTLE } from "../theme"
import { Avatar, ICON_BUTTON_OVERLAY_SIZE } from "../primitives"
import { Button } from "../primitives/Button"
import { SignInPill } from "../shell/AccountCluster"
import { useAuthState, useRequireAuth } from "../data"
import { useNavStore } from "../nav"
import { headerAuthAffordance } from "../shell/headerAuthAffordance"
import { useT } from "../i18n"
import {
  HEADER_AVATAR_SIZE,
  HEADER_BADGED_AVATAR_SIZE,
  HEADER_CONTROL_RADIUS,
  HEADER_CONTROL_SIZE,
} from "../primitives/headerControls"

export interface HeaderProfileButtonProps {
  /** `overlay` only over the map, where the control needs its own surface circle. */
  surface?: "plain" | "overlay"
}

export function HeaderProfileButton({ surface = "plain" }: HeaderProfileButtonProps = {}) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("common-search")
  const { t: tNav } = useT("nav")
  const { user, isAuthenticated, isPending } = useAuthState()
  const requireAuth = useRequireAuth()
  const layout = useLayoutMode()

  const openProfile = useCallback(() => useNavStore.getState().push({ kind: "profile" }), [])
  const signIn = useCallback(
    () => requireAuth(() => useNavStore.getState().push({ kind: "profile" })),
    [requireAuth],
  )

  if (layout === "expanded") return null

  if (headerAuthAffordance({ isAuthenticated, isPending }) === "sign-in") {
    // Worded, not a log-in glyph: it is the one way in for a signed-out visitor, so it must read (S45).
    return surface === "overlay" ? (
      <SignInPill />
    ) : (
      <Button
        variant="secondary"
        size="compact"
        label={t("a11y.sign_in")}
        onPress={signIn}
      />
    )
  }

  const avatar = (
    <Avatar
      name={user?.displayName ?? tNav("fallback_you")}
      seed={user?.id}
      photoUrl={user?.avatarUrl ?? null}
      gradient={null}
      size={surface === "overlay" ? HEADER_BADGED_AVATAR_SIZE : HEADER_AVATAR_SIZE}
    />
  )

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t("a11y.open_profile")}
      onPress={openProfile}
      {...focusRingProps}
      style={({ pressed }) => [styles.target, pressed ? styles.pressed : null]}
    >
      {surface === "overlay" ? (
        <View style={[styles.badge, styles.overlay, th.shadows.raised]}>{avatar}</View>
      ) : (
        avatar
      )}
    </Pressable>
  )
}

const useStyles = makeThemedStyles((t) => ({
  target: {
    width: HEADER_CONTROL_SIZE,
    height: HEADER_CONTROL_SIZE,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: HEADER_CONTROL_RADIUS,
  },
  badge: {
    width: HEADER_CONTROL_SIZE,
    height: HEADER_CONTROL_SIZE,
    borderRadius: HEADER_CONTROL_RADIUS,
    alignItems: "center",
    justifyContent: "center",
  },
  overlay: {
    width: ICON_BUTTON_OVERLAY_SIZE,
    height: ICON_BUTTON_OVERLAY_SIZE,
    backgroundColor: t.colors.surface,
  },
  pressed: { opacity: PRESSED_OPACITY_SUBTLE },
}))
