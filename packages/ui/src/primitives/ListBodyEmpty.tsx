import React from "react"
import { iconMap, type LucideIcon } from "../typography"
import { EmptyState, LoadingState } from "./StateView"
import type { SkeletonRowKind } from "./skeleton"

export type ListBodyPhase = "loading" | "error" | "noMatch" | "empty"

export interface ListBodyCopy {
  title: string
  body: string
  /** The one next action that fixes the state ("Clear search", "Report a problem"). */
  cta?: { label: string; onPress: () => void }
}

export interface ListBodyCopies {
  error: ListBodyCopy
  noMatch: ListBodyCopy
  empty: ListBodyCopy & { icon: LucideIcon }
}

export type ListBodyEmptyCopy<P extends ListBodyPhase> = Pick<ListBodyCopies, Exclude<P, "loading">>

export interface ListBodyEmptyProps<P extends ListBodyPhase> {
  phase: P
  copy: ListBodyEmptyCopy<P>
  skeleton?: SkeletonRowKind
  skeletonRows?: number
  /** Required for a list that can fail: the error state offers Try again instead of a dead end. */
  onRetry?: () => void
  /**
   * `inline` puts a filter miss directly under the field that caused it, where the keyboard leaves it in view;
   * a whole-page state stays centred.
   */
  noMatchPlacement?: "centred" | "inline"
  /** `grouped` on a settings page's grouped ground, so a state's action keeps a visible fill. */
  ground?: "plain" | "grouped"
}

export function ListBodyEmpty<P extends ListBodyPhase>({
  phase,
  copy,
  skeleton,
  skeletonRows,
  onRetry,
  noMatchPlacement = "centred",
  ground = "plain",
}: ListBodyEmptyProps<P>) {
  const copies = copy as Partial<ListBodyCopies>
  if (phase === "loading") {
    return skeleton ? (
      <LoadingState skeleton={skeleton} rows={skeletonRows} ground={ground} />
    ) : (
      <LoadingState variant="detail" />
    )
  }
  if (phase === "error" && copies.error) {
    return (
      <EmptyState
        kind="error"
        variant="detail"
        icon={iconMap.CloudOff}
        title={copies.error.title}
        body={copies.error.body}
        onRetry={onRetry}
        ground={ground}
      />
    )
  }
  if (phase === "noMatch" && copies.noMatch) {
    return (
      <EmptyState
        kind="filtered"
        variant={noMatchPlacement === "inline" ? "inline" : "detail"}
        icon={iconMap.Search}
        title={copies.noMatch.title}
        body={copies.noMatch.body}
        cta={copies.noMatch.cta}
        ground={ground}
      />
    )
  }
  if (phase === "empty" && copies.empty) {
    return (
      <EmptyState
        variant="detail"
        icon={copies.empty.icon}
        title={copies.empty.title}
        body={copies.empty.body}
        cta={copies.empty.cta}
        ground={ground}
      />
    )
  }
  return null
}
