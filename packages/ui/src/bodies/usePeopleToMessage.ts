import { useMemo } from "react"
import type { PersonDTO } from "@civfix/contract"
import { useAuthState, useFollowing, useThreads } from "../data"
import { recentDmPeers } from "../share/shareToDm"

const SUGGESTION_LIMIT = 8

/** People you already message come first, then people you follow; each person once, never yourself. */
export function peopleToMessage(
  recent: readonly PersonDTO[],
  following: readonly PersonDTO[],
  viewerId: string | null,
  limit = SUGGESTION_LIMIT,
): { recent: PersonDTO[]; following: PersonDTO[] } {
  const seen = new Set<string>(viewerId ? [viewerId] : [])
  const pick = (list: readonly PersonDTO[]) =>
    list.filter((p) => {
      if (p.deleted || seen.has(p.id)) return false
      seen.add(p.id)
      return true
    })
  const recentRows = pick(recent).slice(0, limit)
  const followingRows = pick(following).slice(0, Math.max(0, limit - recentRows.length))
  return { recent: recentRows, following: followingRows }
}

/**
 * Who a new message or a new group is most likely for, before anyone types: the people in your direct
 * messages, then the people you follow. Both lists are already on the device (the inbox and your profile).
 */
export function usePeopleToMessage() {
  const { user } = useAuthState()
  const viewerId = user?.id ?? null
  const threads = useThreads()
  const following = useFollowing(viewerId ?? undefined)
  return useMemo(
    () =>
      peopleToMessage(
        recentDmPeers(threads.data?.pages),
        (following.data?.pages ?? []).flatMap((p) => p.items ?? []),
        viewerId,
      ),
    [threads.data, following.data, viewerId],
  )
}
