import React from "react"
import { View } from "react-native"
import type { LeaderboardEntryDTO } from "@civfix/contract"
import { makeThemedStyles, useTheme } from "../theme"
import { PersonRow } from "../primitives"
import { Icon, iconMap, Text } from "../typography"
import { useNavStore } from "../nav"
import { useLocale, useT } from "../i18n"
import { formatHoursColumn, formatHoursDisplay } from "./formatHours"

export { sharedRanks } from "./leaderboardRanks"

export type LeaderboardRowEmphasis = "accent" | "ink"

export interface LeaderboardRowProps {
  entry: LeaderboardEntryDTO
  /** The viewer's own row: named "You", so it is found without a highlight colour. */
  you?: boolean
  /** Kept for callers; both read the same now that the row is the shared person row. */
  emphasis?: LeaderboardRowEmphasis
  divider?: boolean
  inset?: "none" | "gutter"
  /** The rank to print when ties share one (see `sharedRanks`); the server's own rank otherwise. */
  rank?: number
}

/** A ranked person row: the rank before the avatar and the hours as the row's one trailing value. */
export function LeaderboardRow({
  entry,
  you = false,
  divider = true,
  inset = "gutter",
  rank = entry.rank,
}: LeaderboardRowProps) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("leaderboard")
  const { locale } = useLocale()
  const hours = formatHoursDisplay(entry.hours, locale)
  const column = formatHoursColumn(entry.hours, locale)
  const name = you ? t("row.you") : entry.name
  return (
    <PersonRow
      person={{
        id: entry.userId,
        name: entry.name,
        handle: entry.handle,
        avatarUrl: entry.avatarUrl ?? null,
        avatar: entry.avatar ?? null,
      }}
      nameLabel={you ? name : undefined}
      inset={inset}
      divider={divider}
      onPress={() => useNavStore.getState().push({ kind: "person", id: entry.handle ?? entry.userId })}
      accessibilityLabel={t("row.a11y", { rank, name, hours })}
      accessibilityHint={t("event-dashboard:top_volunteers.open_hint")}
      leading={
        <Text variant="headline" numeric color={th.colors.text2} style={styles.rank} numberOfLines={1}>
          {rank}
        </Text>
      }
      trailing={
        // Main's trailing value and chevron: the hours in the accent, and the cue that the row opens a person.
        <View style={styles.trailing}>
          <Text variant="footnoteStrong" numeric color={th.colors.actionText} numberOfLines={1}>
            {t("hours_unit", { hours: column })}
          </Text>
          <Icon icon={iconMap.ChevronRight} size="sm" color={th.colors.text3} />
        </View>
      }
    />
  )
}

const useStyles = makeThemedStyles((t) => ({
  trailing: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
  },
  rank: {
    width: t.space["6"],
    flexShrink: 0,
    textAlign: "center",
  },
}))
