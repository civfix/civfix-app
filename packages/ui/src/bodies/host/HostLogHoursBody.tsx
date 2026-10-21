import React, { useCallback } from "react"
import { View } from "react-native"
import { eventEndsAtMs, nextEventBoundaryMs, hasEventEnded } from "@civfix/contract/host"
import { formatEventInstant } from "@civfix/contract/datetime"
import {
  cleanupHostStanding,
  managesEvent,
  useAuthState,
  useCleanup,
  useEventHours,
  useNow,
  NOW_TICK_MS,
} from "../../data"
import { useLocale, useT } from "../../i18n"
import { EmptyState } from "../../primitives"
import { iconMap } from "../../typography"
import { useNavStore } from "../../nav"
import { useScrollHost } from "../../shell/ScrollHost"
import { LogHoursEditor } from "../LogHoursEditor"
import { hostLogHoursGate } from "./hostLogHoursGate"
import { HostBodyState, useHostBodyStyles } from "./HostBodyState"

export function HostLogHoursBody({ id }: { id: string }) {
  const styles = useHostBodyStyles()
  const { t } = useT("host-common")
  const { locale } = useLocale()
  const { ScrollView } = useScrollHost()

  const cleanup = useCleanup(id)
  const viewerId = useAuthState().user?.id ?? null
  const event = cleanup.data ?? null
  const manages = event !== null && managesEvent(cleanupHostStanding(event, viewerId))
  // A non-manager's hours request can only 403, which would surface as an error ahead of the
  // denied state; an undefined id keeps the query disabled.
  const hours = useEventHours(manages ? id : undefined)

  const boundaryAt = event === null ? null : nextEventBoundaryMs(event, Date.now())
  const now = useNow(boundaryAt === null ? 0 : NOW_TICK_MS, { boundaryAt })

  const onClose = useCallback(() => {
    useNavStore.getState().back()
  }, [])

  const gate = hostLogHoursGate({
    loading: cleanup.isLoading || hours.isLoading,
    failed: cleanup.isError || hours.isError || event === null,
    manages,
    ended: event !== null && hasEventEnded(event, now),
  })

  if (gate === "loading") {
    return <HostBodyState state="loading" t={t} />
  }

  if (gate === "error" || event === null) {
    return <HostBodyState state="error" t={t} onRetry={() => void cleanup.refetch()} />
  }

  if (gate === "denied") {
    return (
      <View style={styles.fill}>
        <EmptyState
          variant="detail"
          icon={iconMap.Lock}
          title={t("hours.denied_title")}
          body={t("hours.denied_body")}
          cta={{ label: t("state.open_event"), onPress: () => useNavStore.getState().push({ kind: "cleanup", id }) }}
        />
      </View>
    )
  }

  // Before the end there is nothing to log yet: the state says when it opens and leads back to host tools.
  if (gate === "not-yet") {
    const endsAt = eventEndsAtMs(event)
    return (
      <View style={styles.fill}>
        <EmptyState
          variant="detail"
          title={t("hours.not_yet_title")}
          body={
            endsAt === null
              ? t("hours.not_yet_body")
              : t("hours.not_yet_body_at", {
                  // A day as well as a time: "12:33 AM" alone read as tonight for an event five days out.
                  when: formatEventInstant(new Date(endsAt).toISOString(), event.timezone ?? null, "short", locale),
                })
          }
          cta={{ label: t("hours.back_to_tools"), onPress: onClose }}
        />
      </View>
    )
  }

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <LogHoursEditor
        cleanupId={id}
        cleanup={event}
        initialEntries={hours.data?.entries ?? []}
        openOnMount
        onClose={onClose}
      />
    </ScrollView>
  )
}
