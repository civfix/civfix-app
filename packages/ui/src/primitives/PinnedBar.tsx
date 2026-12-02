import { View, Pressable, StyleSheet } from "react-native"
import type { ChatMessageDTO } from "@civfix/contract"
import {
  makeThemedStyles,
  useTheme,
  webCursorPointer,
  webTransition,
  webHover,
  focusRingProps,
  MIN_TOUCH_TARGET,
} from "../theme"
import { Text, Icon, iconMap } from "../typography"
import { useT } from "../i18n"
import { excerptOf } from "./quoteStrip"

export interface PinnedBarProps {
  pins: ChatMessageDTO[]
  activeIndex: number
  onTap: () => void
  onOpenList?: () => void
}

/**
 * The pinned message under a conversation's header: a pin glyph, which pin this is when there are several
 * ("Pinned 1 of 2"), and the message's first line. Tapping cycles through the pins in the transcript; the
 * list button opens all of them. The position is said in words, not drawn as a segment bar.
 */
export function PinnedBar({ pins, activeIndex, onTap, onOpenList }: PinnedBarProps) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("conversation")
  const index = Math.min(Math.max(activeIndex, 0), pins.length - 1)
  const active = pins[index]
  if (!active) return null
  const excerptBody = excerptOf(active.body ?? "")
  const excerpt = excerptBody || t("bubble.reply_media")
  const label =
    pins.length > 1
      ? t("pins.bar_label_of", { index: index + 1, count: pins.length })
      : t("pins.bar_label")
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
        <Icon icon={iconMap.Pin} size={16} color={th.colors.textMuted} />
        <View style={styles.textCol}>
          <Text
            variant="caption"
            color={th.colors.textMuted}
            style={styles.kicker}
            numberOfLines={1}
          >
            {label}
          </Text>
          <Text variant="label" color={th.colors.text} style={styles.excerpt} numberOfLines={1}>
            {excerpt}
          </Text>
        </View>
      </Pressable>
      {onOpenList ? (
        <Pressable
          onPress={onOpenList}
          accessibilityRole="button"
          accessibilityLabel={t("pins.a11y_open_list")}
          {...focusRingProps}
          style={(state) => [
            styles.listBtn,
            webCursorPointer,
            webTransition,
            webHover(state) || state.pressed ? styles.barActive : null,
          ]}
        >
          <Icon icon={iconMap.List} size={20} color={th.colors.text} />
        </Pressable>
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
    borderBottomColor: t.colors.border,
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
    backgroundColor: t.colors.bgAlt,
  },
  textCol: {
    flex: 1,
    minWidth: 0,
  },
  kicker: {
    fontFamily: t.fontFamily.bodySemiBold,
  },
  excerpt: {
    fontFamily: t.fontFamily.bodyRegular,
  },
  listBtn: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    borderRadius: t.radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
}))
