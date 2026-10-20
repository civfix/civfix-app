import React from "react"
import { View, Pressable } from "react-native"
import { makeThemedStyles, useTheme, focusRingProps } from "../theme"
import { Text, Icon, iconMap } from "../typography"
import { useT } from "../i18n"
import { QUOTE_ACCENT_LINE } from "./quoteStrip"

export interface ComposerModeBarProps {
  mode: "edit" | "reply"
  title: string
  excerpt: string
  accentColor?: string
  /**
   * `bar`: a filled strip with the mode glyph and two lines. `line`: one quiet line of context and the
   * dismiss, no box, stripe or glyph, for a composer whose field already sits under the thing it answers.
   */
  appearance?: "bar" | "line"
  onCancel: () => void
}

export function ComposerModeBar({
  mode,
  title,
  excerpt,
  accentColor,
  appearance = "bar",
  onCancel,
}: ComposerModeBarProps) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("conversation")
  const accent = accentColor ?? th.colors.action
  const cancel = (
    <Pressable
      onPress={onCancel}
      accessibilityRole="button"
      accessibilityLabel={t(mode === "edit" ? "composer.cancel_edit" : "composer.cancel_reply")}
      hitSlop={8}
      {...focusRingProps}
      style={({ pressed }) => [styles.cancelBtn, pressed ? styles.cancelBtnPressed : null]}
    >
      <Icon icon={iconMap.Close} size="sm" color={th.colors.text2} />
    </Pressable>
  )
  if (appearance === "line") {
    return (
      <View style={styles.line}>
        <Text variant="footnote" numberOfLines={1} style={styles.lineText}>
          {excerpt ? `${title} · ${excerpt}` : title}
        </Text>
        {cancel}
      </View>
    )
  }
  return (
    <View style={styles.root}>
      <View style={[styles.accentLine, { backgroundColor: accent }]} />
      <Icon icon={mode === "edit" ? iconMap.Pencil : iconMap.CornerUpLeft} size="sm" color={accent} />
      <View style={styles.textCol}>
        <Text variant="captionStrong" style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        <Text variant="caption" style={styles.excerpt} numberOfLines={1}>
          {excerpt}
        </Text>
      </View>
      {cancel}
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  root: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
    marginBottom: t.space["2"],
    paddingHorizontal: t.space["2"],
    paddingVertical: t.space["1"],
    borderRadius: t.radius.md,
    backgroundColor: t.colors.fill,
  },
  accentLine: QUOTE_ACCENT_LINE,
  line: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
    marginBottom: t.space["1"],
  },
  lineText: {
    flex: 1,
    minWidth: 0,
  },
  textCol: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    color: t.colors.text,
  },
  excerpt: {
    color: t.colors.text2,
    marginTop: t.space.hair,
  },
  cancelBtn: {
    width: 28,
    height: 28,
    borderRadius: t.radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelBtnPressed: {
    opacity: 0.6,
    backgroundColor: t.colors.fill,
  },
}))
