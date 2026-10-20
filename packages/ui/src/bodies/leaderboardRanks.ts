import type { LeaderboardEntryDTO } from "@civfix/contract"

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
