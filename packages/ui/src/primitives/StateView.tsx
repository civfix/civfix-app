import React from "react"
import { View, ActivityIndicator } from "react-native"
import { makeThemedStyles, useTheme, useLayoutMode } from "../theme"
import { Icon, Text, type LucideIcon } from "../typography"
import { Button } from "./Button"
import { DETAILS_ARE_FULL_PAGE } from "../shell/detailPresentationPlatform"
import { useT } from "../i18n"
import { SkeletonList, type SkeletonRowKind } from "./skeleton"
import { INLINE_EMPTY_LAYOUT } from "./stateViewModel"

export type StateVariant = "list" | "detail" | "inline"

/**
 * What the state is, which decides its copy contract: `empty` says why and offers the one action that
 * fixes it, `filtered` names the filter and offers to clear or widen it, `error` says what failed and
 * offers Try again, `offline` says the connection is the cause.
 */
export type StateKind = "empty" | "filtered" | "error" | "offline"

export function CenterBox({
  children,
  variant = "list",
}: {
  children: React.ReactNode
  variant?: StateVariant
}) {
  const styles = useStyles()
  const inPullUpSheet = useLayoutMode() === "compact" && !DETAILS_ARE_FULL_PAGE
  if (variant === "inline") return <View style={styles.centerInline}>{children}</View>
  const base = variant === "detail" ? styles.centerDetail : styles.centerList
  return <View style={[base, inPullUpSheet ? styles.centerCompact : null]}>{children}</View>
}

export function LoadingState({
  variant = "list",
  skeleton,
  rows = 6,
  ground = "plain",
}: {
  variant?: StateVariant
  skeleton?: SkeletonRowKind
  rows?: number
  /** On the grouped ground the bones sit on a surface card, as the loaded rows do: `fill` equals `bgGrouped` in light. */
  ground?: "plain" | "grouped"
}) {
  const styles = useStyles()
  const t = useTheme()
  const { t: tCommon } = useT("common")
  const loading = tCommon("loading")
  if (skeleton) {
    return (
      <View
        style={[styles.skeletonList, ground === "grouped" ? styles.skeletonCard : null]}
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={loading}
      >
        <SkeletonList rows={rows} kind={skeleton} />
      </View>
    )
  }
  return (
    <CenterBox variant={variant}>
      <ActivityIndicator color={t.colors.action} accessibilityLabel={loading} />
    </CenterBox>
  )
}

export interface EmptyStateProps {
  kind?: StateKind
  icon?: LucideIcon
  title: string
  body?: string
  cta?: {
    label: string
    icon?: LucideIcon
    onPress: () => void
  }
  /** Error and offline states: wires the shared Try again action, so a failed load is never a dead end. */
  onRetry?: () => void
  variant?: StateVariant
  /** `grouped` on a settings page's grouped ground, so the action keeps a visible fill. */
  ground?: "plain" | "grouped"
}

/**
 * Every empty, filtered, error and offline state. No illustration and no tinted bubble: an optional
 * glyph in the tertiary ink, a title3 that says what is empty or failed, one line of why, and at most one
 * secondary action.
 */
export function EmptyState({ kind = "empty", icon, title, body, cta, onRetry, variant = "list", ground = "plain" }: EmptyStateProps) {
  const styles = useStyles()
  const t = useTheme()
  const { t: tCommon } = useT("common")
  const action =
    cta ?? ((kind === "error" || kind === "offline") && onRetry ? { label: tCommon("try_again"), icon: undefined, onPress: onRetry } : null)
  const button = action ? (
    <Button
      label={action.label}
      icon={action.icon}
      variant="secondary"
      size="compact"
      ground={ground}
      onPress={action.onPress}
      style={variant === "inline" ? styles.ctaInline : styles.cta}
    />
  ) : null
  if (variant === "inline") {
    return (
      <CenterBox variant="inline">
        <View style={styles.inlineRow}>
          {icon ? (
            <View style={styles.inlineIcon}>
              <Icon icon={icon} size="md" color={t.colors.text3} />
            </View>
          ) : null}
          <View style={styles.inlineCopy}>
            <Text variant="headline">{title}</Text>
            {body ? <Text variant="footnote">{body}</Text> : null}
            {button}
          </View>
        </View>
      </CenterBox>
    )
  }
  return (
    <CenterBox variant={variant}>
      {icon ? (
        <View style={styles.glyph}>
          <Icon icon={icon} size="lg" color={t.colors.text3} />
        </View>
      ) : null}
      <Text variant="title3" style={styles.centered} accessibilityRole={kind === "error" ? "alert" : undefined}>
        {title}
      </Text>
      {body ? (
        <Text variant="footnote" style={[styles.centered, styles.body]}>
          {body}
        </Text>
      ) : null}
      {button}
    </CenterBox>
  )
}

export interface SignInPromptProps {
  icon?: LucideIcon
  title: string
  body: string
  onSignIn: () => void
  variant?: StateVariant
}

export function SignInPrompt({ icon, title, body, onSignIn, variant = "list" }: SignInPromptProps) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("common")
  return (
    <CenterBox variant={variant}>
      {icon ? (
        <View style={styles.glyph}>
          <Icon icon={icon} size="lg" color={th.colors.text3} />
        </View>
      ) : null}
      <Text variant="title3" style={styles.centered}>
        {title}
      </Text>
      <Text variant="footnote" style={[styles.centered, styles.body]}>
        {body}
      </Text>
      <Button label={t("sign_in")} onPress={onSignIn} style={styles.cta} />
    </CenterBox>
  )
}

const useStyles = makeThemedStyles((t) => ({
  skeletonList: { paddingTop: t.space["2"] },
  skeletonCard: {
    paddingTop: 0,
    backgroundColor: t.colors.surface,
    borderRadius: t.radius.md,
    overflow: "hidden",
  },
  centerList: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: t.space["8"],
    paddingTop: t.space["12"],
  },
  centerDetail: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: t.space["8"],
  },
  centerCompact: {
    justifyContent: "flex-start",
    paddingTop: t.space["8"],
  },
  centerInline: {
    paddingVertical: INLINE_EMPTY_LAYOUT.paddingVertical,
  },
  inlineRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: INLINE_EMPTY_LAYOUT.gap,
  },
  inlineIcon: {
    height: INLINE_EMPTY_LAYOUT.titleLineHeight,
    justifyContent: "center",
  },
  inlineCopy: { flex: 1, minWidth: 0, gap: t.space.hair },
  glyph: { marginBottom: t.space["3"] },
  centered: { textAlign: "center" },
  body: { marginTop: t.space["1"], maxWidth: 300 },
  cta: { marginTop: t.space["4"] },
  ctaInline: { marginTop: t.space["3"], alignSelf: "flex-start" },
}))
