import React from "react"
import { View } from "react-native"
import type { LeaderboardEntryDTO } from "@civfix/contract"
import { iconMap, Text } from "../../typography"
import { EmptyState } from "../../primitives"
import { useAuthState } from "../../data"
import { useNavStore } from "../../nav"
import { useT } from "../../i18n"
import { LeaderboardRow } from "../LeaderboardRow"
import { LEADERBOARD_PREVIEW_LIMIT } from "../searchSuggestModel"
import { useListCardStyles } from "../listCard"
import { SearchSectionHeader } from "./SearchSectionHeader"
import { useSearchStyles } from "./searchStyles"

export function DiscoveryLeaderboard({
  geoid,
  name,
  entries,
  precededBySection = false,
  participantCount,
  viewerRank,
  viewerHours,
}: {
  geoid: string
  name: string | null
  entries: readonly LeaderboardEntryDTO[]
  precededBySection?: boolean
  participantCount?: number | null
  viewerRank?: number | null
  viewerHours?: number | null
}) {
  const styles = useSearchStyles()
  const card = useListCardStyles()
  const { t } = useT("home-sidebar")
  const { user } = useAuthState()
  const isEmpty = entries.length === 0
  const youEntry: LeaderboardEntryDTO | null =
    user && typeof viewerRank === "number" && typeof viewerHours === "number" && viewerRank > LEADERBOARD_PREVIEW_LIMIT
      ? {
          rank: viewerRank,
          userId: user.id,
          name: user.displayName,
          handle: user.handle ?? null,
          avatarUrl: user.avatarUrl ?? null,
          hours: viewerHours,
        }
      : null
  const rows = youEntry ? [...entries, youEntry] : entries

  return (
    <>
      <SearchSectionHeader
        title={t("search_page.leaderboard")}
        style={precededBySection ? styles.laterSection : null}
        link={{
          label: t("search_page.see_all"),
          a11y: t("search_page.leaderboard_see_all_a11y"),
          onPress: () => useNavStore.getState().push({ kind: "leaderboard", geoid }),
        }}
      />
      {name && !isEmpty ? (
        <Text variant="footnote" style={styles.leaderboardSub}>
          {t("search_page.leaderboard_in", { name })}
        </Text>
      ) : null}
      {isEmpty ? (
        <View style={[card.card, styles.leaderCard]}>
          <EmptyState
            variant="inline"
            icon={iconMap.Award}
            title={t("leaderboard:empty.title")}
            body={participantCount === 0 ? t("leaderboard:empty.body") : undefined}
          />
        </View>
      ) : (
        rows.map((entry, index) => (
          <View
            key={entry.userId}
            style={[card.card, styles.leaderCard, index < rows.length - 1 ? card.gap : null]}
          >
            <LeaderboardRow entry={entry} you={entry === youEntry} divider={false} />
          </View>
        ))
      )}
    </>
  )
}
