import React, { useCallback } from "react"
import {
  Pressable,
  ActivityIndicator,
  View,
  Animated,
  type StyleProp,
  type ViewStyle,
} from "react-native"
import {
  makeThemedStyles,
  useTheme,
  webCursor,
  webTransition,
  webHover,
  webNoSelect,
  focusRingProps,
  useLayoutMode,
  HOVERED_OPACITY,
  PRESSED_OPACITY_SUBTLE,
  type Theme,
} from "../theme"
import { colorSchemes } from "../theme/schemes"
import { Text, Icon, iconMap } from "../typography"
import { useAuthState, useRequireAuth } from "../data"
import { useT } from "../i18n"
import { buildRsvpPillLayoutPlan, rsvpPillState, type RsvpPillState } from "./rsvpPillModel"
import { POP_ENABLED, usePopScale } from "./usePopScale"

export interface RsvpPillProps {
  going: boolean
  onToggle: (currentlyGoing: boolean) => void
  nextPath: string
  size?: "sm" | "md"
  busy?: boolean
  ended?: boolean
  style?: StyleProp<ViewStyle>
  fill?: boolean
  onSignedOutPress?: () => void
}

function pillForeground(pillState: RsvpPillState, th: Theme): string {
  switch (pillState) {
    case "ended":
      return th.colors.text2
    case "going":
      return th.colors.success
    case "rsvp":
      return th.colors.onAction
  }
}

export function RsvpPill({
  going,
  onToggle,
  nextPath,
  size = "md",
  busy = false,
  ended = false,
  style,
  fill = false,
  onSignedOutPress,
}: RsvpPillProps) {
  const styles = useStyles()
  const th = useTheme()
  const requireAuth = useRequireAuth()
  const { isAuthenticated, isPending } = useAuthState()
  const { t } = useT("event-rsvp")
  const compact = size === "sm"
  const layout = buildRsvpPillLayoutPlan()
  const stretchToCell = useLayoutMode() === "expanded"
  const fillCell = stretchToCell && fill

  const onPress = useCallback(() => {
    if (onSignedOutPress && !isAuthenticated && !isPending) {
      onSignedOutPress()
      return
    }
    requireAuth(() => onToggle(going), { next: nextPath })
  }, [onSignedOutPress, isAuthenticated, isPending, requireAuth, onToggle, going, nextPath])

  const popScale = usePopScale(going)

  const pillState = rsvpPillState({ going, ended })
  const fg = pillForeground(pillState, th)

  if (pillState === "ended") {
    return (
      <View
        accessibilityRole="text"
        accessibilityState={{ disabled: true }}
        accessibilityLabel={t("a11y.ended")}
        style={[
          styles.target,
          stretchToCell ? styles.targetStretch : null,
          layout.target,
          style,
        ]}
      >
        <View
          style={[
            styles.visual,
            layout.visual,
            fillCell ? styles.visualFill : null,
            compact ? styles.sm : styles.md,
            styles.ended,
          ]}
        >
          <Text variant="footnoteStrong" color={th.colors.text3} style={[styles.label, webNoSelect]}>
            {t("label.ended")}
          </Text>
        </View>
      </View>
    )
  }

  return (
    <Pressable
      onPress={onPress}
      disabled={busy}
      accessibilityRole="button"
      accessibilityState={{ selected: going, busy }}
      accessibilityLabel={going ? t("a11y.going") : t("a11y.rsvp")}
      {...focusRingProps}
      style={[styles.target, stretchToCell ? styles.targetStretch : null, layout.target, webCursor(busy), style]}
    >
      {(state) => {
        const visual = (
          <View
            style={[
              styles.visual,
              layout.visual,
              fillCell ? styles.visualFill : null,
              webTransition,
              compact ? styles.sm : styles.md,
              going ? styles.going : styles.idle,
              webHover(state) && !busy ? styles.hovered : null,
              state.pressed ? styles.pressed : null,
            ]}
          >
            {busy ? (
              <ActivityIndicator size="small" color={fg} />
            ) : going ? (
              <>
                <Icon icon={iconMap.Check} size="sm" color={fg} />
                <Text variant="footnoteStrong" color={fg} style={[styles.label, webNoSelect]}>
                  {t("label.going")}
                </Text>
              </>
            ) : (
              <Text variant="footnoteStrong" color={fg} style={[styles.label, webNoSelect]}>
                {t("label.rsvp")}
              </Text>
            )}
          </View>
        )
        return POP_ENABLED ? (
          <Animated.View
            style={[fillCell ? styles.visualFill : null, { transform: [{ scale: popScale }] }]}
          >
            {visual}
          </Animated.View>
        ) : (
          visual
        )
      }}
    </Pressable>
  )
}

const useStyles = makeThemedStyles((t) => ({
  target: {
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    borderRadius: t.radius.pill,
  },
  targetStretch: {
    alignItems: "stretch",
  },
  visualFill: {
    flexGrow: 1,
  },
  visual: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: t.space["1"],
    borderRadius: t.radius.pill,
  },
  md: {
    paddingHorizontal: t.space["4"],
  },
  sm: {
    paddingHorizontal: t.space["4"],
  },
  // Main's roles: RSVP is the call to action in the accent; Going is a state reached, in the sign-up green.
  idle: {
    backgroundColor: t.colors.action,
  },
  going: {
    backgroundColor: colorSchemes[t.scheme].semantic.successWash,
  },
  ended: {
    backgroundColor: t.colors.fill,
  },
  label: {
    color: t.colors.text,
  },
  hovered: {
    opacity: HOVERED_OPACITY,
  },
  pressed: {
    opacity: PRESSED_OPACITY_SUBTLE,
  },
}))
