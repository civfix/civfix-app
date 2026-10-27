import React, { useCallback } from "react"
import { View } from "react-native"
import type { LinkedEventRef } from "@civfix/contract"
import { makeThemedStyles } from "../../theme"
import { SectionHeader } from "../../primitives"
import { EventRowView } from "../EventRow"
import { useNavStore } from "../../nav"
import { useT } from "../../i18n"
import { linkedEventToCleanup } from "../reportDetailModel"

export function ReportLinkedEvents({ events }: { events: LinkedEventRef[] }) {
  const styles = useStyles()
  const { t } = useT("report-detail")
  const onOpenEvent = useCallback((ev: LinkedEventRef) => {
    useNavStore.getState().push({ kind: "cleanup", id: ev.id, title: ev.title, lat: ev.lat, lng: ev.lng })
  }, [])

  if (events.length === 0) return null
  return (
    <View style={styles.linkedSection}>
      <SectionHeader title={t("linked_events.heading")} />
      <View>
        {events.map((ev, index) => (
          <EventRowView
            key={ev.id}
            event={linkedEventToCleanup(ev)}
            showOrganizer
            divider={index < events.length - 1}
            onPress={() => onOpenEvent(ev)}
          />
        ))}
      </View>
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  linkedSection: {
    marginTop: t.space["2"],
  },
}))
