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

const BAR_HEIGHT = 40
const SEGMENT_CAP = 4

export interface PinnedBarProps {
  pins: ChatMessageDTO[]
  activeIndex: number
  onTap: () => void
  onOpenList?: () => void
}

export function PinnedBar({ pins, activeIndex, onTap, onOpenList }: PinnedBarProps) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("conversation")
  if (pins.length === 0) return null
  const index = Math.min(Math.max(activeIndex, 0), pins.length - 1)
  const active = pins[index]!
  const excerptBody = excerptOf(active.body ?? "")
  const excerpt = excerptBody || t("bubble.reply_media")
  const segments = Math.min(pins.length, SEGMENT_CAP)
  const highlighted = Math.min(index, segments - 1)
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
          webHover(state) ? styles.barHovered : null,
          state.pressed ? styles.pressed : null,
        ]}
      >
        <View style={styles.segments} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {Array.from({ length: segments }, (_, i) => (
            <View key={i} style={[styles.segment, i === highlighted ? styles.segmentActive : null]} />
          ))}
        </View>
        <View style={styles.textCol}>
          <Text variant="captionStrong" style={styles.kicker} numberOfLines={1}>
            {t("pins.bar_label")}
          </Text>
          <Text variant="caption" style={styles.excerpt} numberOfLines={1}>
            {excerpt}
          </Text>
        </View>
      </Pressable>
      {onOpenList ? (
        <Pressable
          onPress={onOpenList}
          accessibilityRole="button"
          accessibilityLabel={t("pins.a11y_open_list")}
          hitSlop={6}
          {...focusRingProps}
          style={(state) => [
            styles.listBtn,
            webCursorPointer,
            webTransition,
            webHover(state) ? styles.barHovered : null,
            state.pressed ? styles.pressed : null,
          ]}
        >
          <Icon icon={iconMap.List} size="md" color={th.colors.text2} />
        </Pressable>
      ) : null}
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  root: {
    height: BAR_HEIGHT,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: t.colors.bg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: t.colors.separator,
    paddingHorizontal: t.space["3"],
    gap: t.space["2"],
  },
  bar: {
    flex: 1,
    minWidth: 0,
    height: "100%",
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
  },
  barHovered: {
    opacity: 0.85,
  },
  segments: {
    width: 3,
    alignSelf: "stretch",
    marginVertical: t.space["2"],
    justifyContent: "center",
    gap: t.space.hair,
  },
  segment: {
    flex: 1,
    width: 3,
    borderRadius: t.radius.xs,
    backgroundColor: t.colors.fill,
  },
  segmentActive: {
    backgroundColor: t.colors.action,
  },
  textCol: {
    flex: 1,
    minWidth: 0,
    justifyContent: "center",
  },
  kicker: {
    color: t.colors.action,
  },
  excerpt: {
    color: t.colors.text2,
    marginTop: t.space.hair,
  },
  listBtn: {
    width: 32,
    height: 32,
    borderRadius: t.radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: {
    opacity: 0.6,
  },
}))
