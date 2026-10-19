import React from "react"
import { View, Pressable, StyleSheet } from "react-native"
import type { ReactionEmoji, ReactionSummaryDTO } from "@civfix/contract"
import {
  makeThemedStyles,
  webCursorPointer,
  webTransition,
  webHover,
  webNoSelect,
  focusRingProps,
} from "../theme"
import { alpha } from "../theme/alpha"
import { Text } from "../typography"
import { useT } from "../i18n"
import { buildReactionChipModel } from "./reactionChipModel"

export interface ReactionChipsProps {
  reactions: ReactionSummaryDTO[]
  onToggle: (emoji: ReactionEmoji) => void
  mine: boolean
  disabled?: boolean
}

type CountStyleKey = "countMine" | "countMineSelected" | "countTheirs" | "countTheirsSelected"

function countStyleKey(mineRow: boolean, chipMine: boolean): CountStyleKey {
  if (mineRow) return chipMine ? "countMineSelected" : "countMine"
  return chipMine ? "countTheirsSelected" : "countTheirs"
}

export function ReactionChips({ reactions, onToggle, mine, disabled = false }: ReactionChipsProps) {
  const styles = useStyles()
  const { t } = useT("conversation-reactions")
  const chips = buildReactionChipModel(reactions)
  if (chips.length === 0) return null
  return (
    <View style={styles.row}>
      {chips.map((chip) => {
        const countStyle = styles[countStyleKey(mine, chip.mine)]
        return (
          <Pressable
            key={chip.emoji}
            disabled={disabled}
            onPress={() => onToggle(chip.emoji)}
            accessibilityRole="button"
            accessibilityLabel={t("chip.a11y", { label: t(`label.${chip.emoji}`), count: chip.count })}
            accessibilityState={{ selected: chip.mine, disabled }}
            hitSlop={{ top: 5, bottom: 5, left: 2, right: 2 }}
            {...focusRingProps}
            style={(state) => [
              styles.chip,
              mine ? styles.chipMine : styles.chipTheirs,
              chip.mine ? (mine ? styles.chipMineSelected : styles.chipTheirsSelected) : null,
              webTransition,
              disabled ? null : webCursorPointer,
              !disabled && webHover(state) ? styles.hovered : null,
              state.pressed ? styles.pressed : null,
            ]}
          >
            <Text variant="caption" style={[styles.glyph, webNoSelect]}>{chip.glyph}</Text>
            <Text variant="captionStrong" style={[styles.count, countStyle, webNoSelect]}>{chip.count}</Text>
          </Pressable>
        )
      })}
    </View>
  )
}

const ON_BLOOM_CHIP_BG_ALPHA = 0.22

const useStyles = makeThemedStyles((t) => ({
  row: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: t.space["1"],
    marginTop: t.space["1"],
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["1"],
    paddingHorizontal: t.space["2"],
    height: 22,
    borderRadius: t.radius.pill,
  },
  chipTheirs: {
    backgroundColor: t.colors.fill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.separator,
  },
  chipTheirsSelected: {
    backgroundColor: t.colors.fill,
    borderColor: t.colors.action,
  },
  chipMine: {
    backgroundColor: alpha(t.colors.onAction, ON_BLOOM_CHIP_BG_ALPHA),
  },
  chipMineSelected: {
    backgroundColor: t.colors.onAction,
  },
  glyph: {
    color: t.colors.text,
  },
  count: {
    color: t.colors.text,
  },
  countTheirs: {
    color: t.colors.text2,
  },
  countTheirsSelected: {
    color: t.colors.action,
  },
  countMine: {
    color: t.colors.onAction,
  },
  countMineSelected: {
    color: t.colors.action,
  },
  hovered: {
    opacity: 0.85,
  },
  pressed: {
    opacity: 0.6,
  },
}))
