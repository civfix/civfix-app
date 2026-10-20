import React from "react"
import { Pressable, StyleSheet, View } from "react-native"
import type { LeaderboardEntryDTO } from "@civfix/contract"
import { focusRingProps, makeThemedStyles, useTheme, webHover, webTransition } from "../theme"
import { Avatar, LIST_ROW_MIN_HEIGHT } from "../primitives"
import { Text, Icon, iconMap } from "../typography"
import { useNavStore } from "../nav"
import { useLocale, useT } from "../i18n"
import { formatHoursDisplay } from "./formatHours"
import { SEARCH_RESULT_CARD_LAYOUT } from "./search/searchResultsModel"

export type LeaderboardRowEmphasis = "accent" | "ink"

export interface LeaderboardRowProps {
  entry: LeaderboardEntryDTO
  you?: boolean
  emphasis?: LeaderboardRowEmphasis
  /** The rank to print when ties share one (see `sharedRanks`); the server's own rank otherwise. */
  rank?: number
}

/**
 * Standard competition ranking over a list already sorted by hours: equal hours share the first rank of the
 * tie and the next distinct total skips ahead ("1, 1, 3"). The server numbers ties consecutively, which reads
 * as one person ahead of another with the same hours.
 */
export function sharedRanks(entries: readonly Pick<LeaderboardEntryDTO, "rank" | "hours">[]): number[] {
  const ranks: number[] = []
  entries.forEach((entry, i) => {
    const previous = entries[i - 1]
    ranks.push(previous && previous.hours === entry.hours ? ranks[i - 1]! : entry.rank)
  })
  return ranks
}

export function LeaderboardRow({ entry, you = false, emphasis = "accent", rank = entry.rank }: LeaderboardRowProps) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("leaderboard")
  const { locale } = useLocale()
  const hours = formatHoursDisplay(entry.hours, locale)
  const name = you ? t("row.you") : entry.name
  return (
    <Pressable
      onPress={() => useNavStore.getState().push({ kind: "person", id: entry.handle ?? entry.userId })}
      accessibilityRole="button"
      accessibilityLabel={t("row.a11y", { rank, name, hours })}
      accessibilityHint={t("event-dashboard:top_volunteers.open_hint")}
      {...focusRingProps}
      style={(state) => [
        styles.row,
        emphasis === "accent" ? styles.rowCard : null,
        webTransition,
        webHover(state) ? styles.rowHovered : null,
        you ? styles.leaderYouRow : null,
        state.pressed ? styles.pressed : null,
      ]}
    >
      <Text variant="headline" numeric style={styles.leaderRank} numberOfLines={1}>{rank}</Text>
      <Avatar
        name={entry.name}
        seed={entry.userId}
        photoUrl={entry.avatarUrl ?? null}
        gradient={entry.avatar ?? null}
        size={40}
      />
      <View style={styles.rowCopy}>
        <View style={styles.leaderNameRow}>
          <Text variant="headline" style={styles.leaderName} numberOfLines={1}>{name}</Text>
        </View>
        {entry.handle ? <Text variant="footnote" style={styles.leaderHandle} numberOfLines={1}>@{entry.handle}</Text> : null}
      </View>
      <Text variant="footnoteStrong"
        numeric
        style={[styles.leaderHours, emphasis === "ink" ? styles.leaderHoursInk : null]}
        numberOfLines={1}
      >
        {t("hours_unit", { hours })}
      </Text>
      <Icon icon={iconMap.ChevronRight} size="sm" color={th.colors.text3} />
    </Pressable>
  )
}

const useStyles = makeThemedStyles((t) => ({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
    minHeight: LIST_ROW_MIN_HEIGHT,
    paddingVertical: t.space["2"],
    paddingHorizontal: t.space["4"],
  },
  rowCard: {
    borderRadius: SEARCH_RESULT_CARD_LAYOUT.radius,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.separator,
    backgroundColor: t.colors.surface,
  },
  rowHovered: { backgroundColor: t.colors.fill, borderColor: t.colors.outline },
  rowCopy: { flex: 1, minWidth: 0 },
  leaderRank: {
    width: t.space["6"],
    flexShrink: 0,
    textAlign: "center",
    color: t.colors.text2,
  },
  leaderNameRow: { flexDirection: "row", alignItems: "center", gap: t.space["1"], minWidth: 0 },
  leaderName: {
    flexShrink: 1,
    color: t.colors.text,
  },
  leaderHandle: {
    color: t.colors.text2,
  },
  leaderHours: {
    flexShrink: 0,
    color: t.colors.text,
  },
  leaderHoursInk: { color: t.colors.text },
  leaderYouRow: { borderWidth: 1.5, borderColor: t.colors.fill },
  pressed: { opacity: 0.65 },
}))
