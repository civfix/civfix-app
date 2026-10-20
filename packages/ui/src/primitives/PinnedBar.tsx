import React from "react"
import { View, Pressable, StyleSheet } from "react-native"
import type { ChatMessageDTO } from "@civfix/contract"
import {
  makeThemedStyles,
  useTheme,
  webCursorPointer,
  webTransition,
  webHover,
  focusRingProps,
} from "../theme"
import { Text, Icon, iconMap } from "../typography"
import { useT } from "../i18n"
import { excerptOf } from "./quoteStrip"
import { IconButton } from "./IconButton"

export interface PinnedBarProps {
  pins: ChatMessageDTO[]
  activeIndex: number
  onTap: () => void
  onOpenList?: () => void
}

/**
 * The pinned message under a conversation's header: a pin glyph, which pin this is when there are several
 * ("Pinned 1 of 2"), and the message's first line. Tapping cycles through the pins in the transcript; the
 * list button opens all of them. No stripe or segment bar: the position is said in words.
 */
export function PinnedBar({ pins, activeIndex, onTap, onOpenList }: PinnedBarProps) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("conversation")
  if (pins.length === 0) return null
  const index = Math.min(Math.max(activeIndex, 0), pins.length - 1)
  const active = pins[index]!
  const excerptBody = excerptOf(active.body ?? "")
  const excerpt = excerptBody || t("bubble.reply_media")
  const label = pins.length > 1 ? t("pins.bar_label_of", { index: index + 1, count: pins.length }) : t("pins.bar_label")
  return (
    <View style={styles.root}>
      <Pressable
        onPress={onTap}
        accessibilityRole="button"
        accessibilityLabel={t("pins.a11y_bar", { index: index + 1, count: pins.length, excerpt })}
        {...focusRingProps}
        style={(state) => [
          styles.bar,
          webCursorPointer,
          webTransition,
          webHover(state) || state.pressed ? styles.barActive : null,
        ]}
      >
        <Icon icon={iconMap.Pin} size="sm" color={th.colors.text2} />
        <View style={styles.textCol}>
          <Text variant="captionStrong" color={th.colors.text2} numberOfLines={1}>
            {label}
          </Text>
          <Text variant="footnote" numberOfLines={1}>
            {excerpt}
          </Text>
        </View>
      </Pressable>
      {onOpenList ? (
        <IconButton icon={iconMap.List} accessibilityLabel={t("pins.a11y_open_list")} onPress={onOpenList} />
      ) : null}
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  root: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: t.colors.bg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: t.colors.separator,
    paddingLeft: t.space["2"],
    paddingRight: t.space["1"],
  },
  bar: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
    paddingVertical: t.space["2"],
    paddingHorizontal: t.space["2"],
    borderRadius: t.radius.sm,
  },
  barActive: {
    backgroundColor: t.colors.fill,
  },
  textCol: {
    flex: 1,
    minWidth: 0,
  },
}))
