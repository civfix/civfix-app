import React from "react"
import { Pressable, View } from "react-native"
import {
  focusRingProps,
  hitSlopToTarget,
  makeThemedStyles,
  useTheme,
  webCursor,
  webHover,
  webTransition,
} from "../theme"
import { Text } from "../typography"

const SEGMENT_HEIGHT_MD = 44
const SEGMENT_HEIGHT_SM = 32
const SEGMENT_SM_HIT_SLOP = hitSlopToTarget(SEGMENT_HEIGHT_SM)

export type SegmentedControlSize = "sm" | "md"

export interface SegmentedOption {
  key: string
  label: string
}

export interface SegmentedControlProps {
  label: string
  options: readonly SegmentedOption[]
  selected: string
  onSelect: (key: string) => void
  size?: SegmentedControlSize
  disabled?: boolean
}

export function SegmentedControl({
  label,
  options,
  selected,
  onSelect,
  size = "md",
  disabled = false,
}: SegmentedControlProps) {
  const styles = useStyles()
  const t = useTheme()
  const sm = size === "sm"
  return (
    <View
      style={[styles.track, sm ? styles.trackSm : styles.trackMd]}
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
    >
      {options.map((option) => {
        const on = option.key === selected
        return (
          <Pressable
            key={option.key}
            onPress={() => onSelect(option.key)}
            disabled={disabled}
            accessibilityRole="radio"
            accessibilityState={{ checked: on, disabled }}
            accessibilityLabel={option.label}
            hitSlop={sm ? SEGMENT_SM_HIT_SLOP : undefined}
            {...focusRingProps}
            style={(state) => [
              styles.segment,
              sm ? styles.segmentSm : styles.segmentMd,
              webTransition,
              webCursor(disabled),
              on ? styles.segmentOn : null,
              on ? t.shadows.raised : null,
              !on && !disabled && webHover(state) ? styles.segmentHovered : null,
              !on && state.pressed && !disabled ? styles.segmentPressed : null,
            ]}
          >
            <Text variant="footnoteStrong"
              numberOfLines={1}
              style={[
                styles.segmentText,
                sm ? styles.segmentTextSm : null,
                on ? styles.segmentTextOn : null,
                disabled ? styles.segmentTextDisabled : null,
              ]}
            >
              {option.label}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  track: {
    flexDirection: "row",
    maxWidth: "100%",
    backgroundColor: t.colors.fill,
    borderRadius: t.radius.pill,
    padding: t.space["1"],
    gap: t.space["1"],
  },
  trackMd: {
    alignSelf: "stretch",
  },
  trackSm: {
    alignSelf: "flex-end",
  },
  segment: {
    alignItems: "center",
    justifyContent: "center",
    borderRadius: t.radius.pill,
    paddingHorizontal: t.space["3"],
  },
  segmentMd: {
    flex: 1,
    height: SEGMENT_HEIGHT_MD - t.space["2"],
  },
  segmentSm: {
    height: SEGMENT_HEIGHT_SM - t.space["2"],
  },
  segmentOn: {
    backgroundColor: t.colors.surface,
  },
  segmentHovered: {
    backgroundColor: t.colors.fill,
  },
  segmentPressed: {
    opacity: 0.8,
  },
  segmentText: {
    color: t.colors.text2,
  },
  segmentTextSm: {
    ...t.type.caption,
  },
  segmentTextOn: {
    color: t.colors.text,
  },
  segmentTextDisabled: {
    color: t.colors.text3,
  },
}))
