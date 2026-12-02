import { useCallback, useMemo, useSyncExternalStore } from "react"
import { useQueryClient, type QueryClient } from "@tanstack/react-query"
import type {
  CleanupDTO,
  GetProfileResponse,
  OrganizationDTO,
  PostDTO,
  ReportDTO,
} from "@civfix/contract"
import { queryKeys } from "../keys"

export type ChatEmbedEntityKind = "report" | "event" | "post" | "person" | "org"

export interface ChatEmbedEntityRef {
  kind: ChatEmbedEntityKind
  id: string
}

const SEPARATOR = "\u0000"

export type ReportKindLabel = (report: ReportDTO) => string

/** An untitled report goes by its kind, as its card headlines it. */
export function cachedEmbedName(
  client: QueryClient,
  ref: ChatEmbedEntityRef,
  reportKindLabel: ReportKindLabel,
): string | null {
  switch (ref.kind) {
    case "report": {
      const report = client.getQueryData<ReportDTO>(queryKeys.report(ref.id))
      return report ? report.title?.trim() || reportKindLabel(report) : null
    }
    case "event":
      return client.getQueryData<CleanupDTO>(queryKeys.cleanup(ref.id))?.title.trim() || null
    case "post": {
      const post = client.getQueryData<PostDTO>(queryKeys.post(ref.id))
      return post?.organization?.name ?? post?.author?.name ?? null
    }
    case "person":
      return (
        client.getQueryData<GetProfileResponse>(queryKeys.profile(ref.id))?.profile.name ?? null
      )
    case "org":
      return client.getQueryData<OrganizationDTO>(queryKeys.org(ref.id))?.name ?? null
  }
}

const noSubscription = () => () => {}

/**
 * The names of linked entities already in the cache, read without fetching: each embed card owns its
 * fetch and its place in the load queue, and a bubble's spoken label picks the name up once a card has it.
 */
export function useCachedEmbedNames(
  refs: readonly ChatEmbedEntityRef[],
  reportKindLabel: ReportKindLabel,
): (string | null)[] {
  const client = useQueryClient()
  const subscribe = useCallback(
    (listener: () => void) => client.getQueryCache().subscribe(listener),
    [client],
  )
  const read = useCallback(
    () => refs.map((ref) => cachedEmbedName(client, ref, reportKindLabel) ?? "").join(SEPARATOR),
    [client, refs, reportKindLabel],
  )
  const snapshot = useSyncExternalStore(refs.length > 0 ? subscribe : noSubscription, read, read)
  return useMemo(
    () =>
      refs.length === 0
        ? []
        : snapshot.split(SEPARATOR).map((name) => (name.length > 0 ? name : null)),
    [refs.length, snapshot],
  )
}
