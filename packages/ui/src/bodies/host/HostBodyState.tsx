import React from "react"
import { View } from "react-native"
import { makeThemedStyles } from "../../theme"
import { Text, iconMap } from "../../typography"
import { EmptyState } from "../../primitives"
import { useT, type Translate } from "../../i18n"
import { useNavStore } from "../../nav"
import { useScrollHost } from "../../shell/ScrollHost"

export type HostBodyStateKind = "loading" | "error" | "denied"

export interface HostBodyStateProps {
  state: HostBodyStateKind
  /** Bound to the screen's namespace, which carries the `state.*` copy for that screen. */
  t: Translate
  /** A failed load offers Try again; without a refetch there is nothing to retry. */
  onRetry?: () => void
  /** A screen the viewer may not open offers the event page as the one way out. */
  eventId?: string
}

/**
 * The state every host screen shows instead of its content: the app's in-surface state (title3, one line of
 * why, at most one action), so a host tool that fails or is closed to you reads like any other screen.
 */
export function HostBodyState({ state, t, onRetry, eventId }: HostBodyStateProps) {
  const styles = useHostBodyStyles()
  const { t: tCommon } = useT("host-common")
  const { ScrollView } = useScrollHost()

  if (state === "loading") {
    return (
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <Text variant="footnote" style={styles.muted}>{t("state.loading")}</Text>
      </ScrollView>
    )
  }

  if (state === "error") {
    return (
      <View style={styles.fill}>
        <EmptyState
          kind="error"
          variant="detail"
          icon={iconMap.CloudOff}
          title={t("state.error_title")}
          body={t("state.error_body")}
          {...(onRetry ? { onRetry } : {})}
        />
      </View>
    )
  }

  return (
    <View style={styles.fill}>
      <EmptyState
        variant="detail"
        icon={iconMap.Lock}
        title={t("state.denied_title")}
        body={t("state.denied_body")}
        {...(eventId
          ? {
              cta: {
                label: tCommon("state.open_event"),
                onPress: () => useNavStore.getState().push({ kind: "cleanup", id: eventId }),
              },
            }
          : {})}
      />
    </View>
  )
}

export const useHostBodyStyles = makeThemedStyles((t) => ({
  fill: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: t.space["4"],
    paddingTop: t.space["2"],
    paddingBottom: t.space["10"],
  },
  muted: {
    color: t.colors.text3,
  },
}))
