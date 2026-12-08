import { useTheme } from "../theme"
import { useT } from "../i18n"
import { iconMap, type LucideIcon } from "../typography"
import { EmptyState, LoadingState } from "./StateView"
import type { SkeletonRowKind } from "./skeleton"
import type { ButtonVariant } from "./PrimaryButton"

export type ListBodyPhase = "loading" | "error" | "noMatch" | "empty"

export interface ListBodyCopy {
  title: string
  body: string
  /** The one next action that fixes the state ("Clear search", "Report a problem"). */
  cta?: { label: string; onPress: () => void; variant?: ButtonVariant } | undefined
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
  /** A list that can fail offers Try again from its error state instead of a dead end. */
  onRetry?: (() => void) | undefined
}

const ERROR_ICON_SIZE = 30

export function ListBodyEmpty<P extends ListBodyPhase>({
  phase,
  copy,
  skeleton,
  skeletonRows,
  onRetry,
}: ListBodyEmptyProps<P>) {
  const th = useTheme()
  const { t } = useT("common")
  const copies = copy as Partial<ListBodyCopies>
  if (phase === "loading") {
    return skeleton ? (
      <LoadingState skeleton={skeleton} rows={skeletonRows} />
    ) : (
      <LoadingState variant="detail" />
    )
  }
  if (phase === "error" && copies.error) {
    return (
      <EmptyState
        variant="detail"
        tone="neutral"
        icon={iconMap.CloudOff}
        iconColor={th.colors.textSubtle}
        iconSize={ERROR_ICON_SIZE}
        title={copies.error.title}
        body={copies.error.body}
        cta={
          copies.error.cta ??
          (onRetry ? { label: t("try_again"), onPress: onRetry, variant: "outline" } : undefined)
        }
      />
    )
  }
  if (phase === "noMatch" && copies.noMatch) {
    return (
      <EmptyState
        variant="detail"
        icon={iconMap.Search}
        title={copies.noMatch.title}
        body={copies.noMatch.body}
        cta={copies.noMatch.cta}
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
      />
    )
  }
  return null
}
