import { useCallback } from "react"
import { View } from "react-native"
import type { CleanupDTO, ReportPinDTO } from "@civfix/contract"
import { makeThemedStyles } from "../theme"
import { iconMap } from "../typography"
import { ListBodyEmpty, useListBodyStyles } from "../primitives"
import { useReport } from "../data"
import { useNavStore } from "../nav"
import { useT } from "../i18n"
import { useScrollHost } from "../shell/ScrollHost"
import { idKeyExtractor } from "../primitives/listKeys"
import { ReportRowView } from "./ReportRow"
import { EventRowView, useEventRole } from "./EventRow"
import { reportThumbUrl } from "./reportsListModel"
import { useListTimeAgo } from "./useListTimeAgo"

function ClusterReportRow({ pin }: { pin: ReportPinDTO }) {
  const timeAgo = useListTimeAgo()
  const { t } = useT("report-cluster")
  const { data: report } = useReport(pin.id)
  const category = report?.category ?? pin.category
  const title = (report?.title ?? pin.title)?.trim() || t(`enums:category.${category}`)

  return (
    <ReportRowView
      id={pin.id}
      category={category}
      status={report?.status ?? pin.status}
      title={title}
      lat={pin.lat}
      lng={pin.lng}
      thumbUrl={(report ? reportThumbUrl(report) : null) ?? pin.thumbUrl ?? null}
      subtitle={report ? report.addr ?? pin.description ?? null : pin.description ?? null}
      when={report ? timeAgo(report.createdAt) : " "}
    />
  )
}

function ClusterEventRow({ event }: { event: CleanupDTO }) {
  const role = useEventRole(event)
  const onPress = useCallback(() => {
    useNavStore
      .getState()
      .push({ kind: "cleanup", id: event.id, title: event.title, lat: event.lat, lng: event.lng })
  }, [event.id, event.title, event.lat, event.lng])
  return <EventRowView event={event} role={role} showGoing onPress={onPress} />
}

export function ClusterReportsBody({
  reports,
  event = null,
}: {
  reports: ReportPinDTO[]
  event?: CleanupDTO | null
}) {
  const { FlatList } = useScrollHost()
  const styles = useStyles()
  const listStyles = useListBodyStyles()
  const { t } = useT("report-cluster")

  const renderItem = useCallback(
    ({ item }: { item: ReportPinDTO }) => <ClusterReportRow pin={item} />,
    [],
  )

  return (
    <FlatList
      data={reports}
      keyExtractor={idKeyExtractor}
      style={listStyles.list}
      contentContainerStyle={reports.length === 0 ? listStyles.listEmpty : listStyles.listContentInset}
      showsVerticalScrollIndicator={false}
      renderItem={renderItem}
      ListHeaderComponent={event ? <ClusterEventRow event={event} /> : undefined}
      ListEmptyComponent={
        <View style={styles.stateFill}>
          <ListBodyEmpty
            phase="empty"
            copy={{ empty: { icon: iconMap.MapPin, title: t("empty.title"), body: t("empty.body") } }}
          />
        </View>
      }
    />
  )
}

const useStyles = makeThemedStyles(() => ({
  stateFill: {
    flex: 1,
  },
}))
