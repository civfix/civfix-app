import { useCallback } from "react"
import { View } from "react-native"
import type { CleanupDTO, ReportPinDTO } from "@civfix/contract"
import { eventChip } from "@civfix/contract/datetime"
import { makeThemedStyles, useTheme } from "../theme"
import { Text, iconMap } from "../typography"
import { ListBodyEmpty, ListRow, useListBodyStyles } from "../primitives"
import { DateTile } from "../primitives/DateBadge"
import { useReport } from "../data"
import { useNavStore } from "../nav"
import { useEventWhen, useLocale, useT } from "../i18n"
import { useScrollHost } from "../shell/ScrollHost"
import { idKeyExtractor } from "../primitives/listKeys"
import { reportKindLabelKey } from "../report/categoryLabel"
import { ReportRowView } from "./ReportRow"
import { reportThumbUrl } from "./reportsListModel"
import { useListTimeAgo } from "./useListTimeAgo"

/** The street part of an address: what tells reports a block apart inside one cluster. */
function streetOf(addr: string | null | undefined): string | null {
  const street = addr?.split(",")[0]?.trim()
  return street ? street : null
}

/**
 * A cluster gathers nearby reports, not one spot, so each canonical report row keeps only its street on the
 * place line; the age is left out until the report itself has loaded (pins carry none).
 */
function ClusterReportRow({ pin }: { pin: ReportPinDTO }) {
  const timeAgo = useListTimeAgo()
  const { t } = useT("report-cluster")
  const { data: report } = useReport(pin.id)
  const category = report?.category ?? pin.category
  const type = report?.type ?? pin.type
  const title = (report?.title ?? pin.title)?.trim() || t(reportKindLabelKey(category, type))

  return (
    <ReportRowView
      id={pin.id}
      category={category}
      type={type}
      status={report?.status ?? pin.status}
      title={title}
      lat={pin.lat}
      lng={pin.lng}
      thumbUrl={(report ? reportThumbUrl(report) : null) ?? pin.thumbUrl ?? null}
      subtitle={streetOf(report?.addr ?? pin.addr)}
      when={report ? timeAgo(report.createdAt) : null}
    />
  )
}

/** The event's row face matches its map preview: when and how many are going, then where. */
function ClusterEventRow({ event }: { event: CleanupDTO }) {
  const th = useTheme()
  const { t } = useT("event-list")
  const { locale } = useLocale()
  const when = useEventWhen(event)
  const { day, month } = eventChip(event.scheduledAt, locale, when.timeZone)
  const onPress = useCallback(() => {
    useNavStore
      .getState()
      .push({ kind: "cleanup", id: event.id, title: event.title, lat: event.lat, lng: event.lng })
  }, [event.id, event.title, event.lat, event.lng])
  return (
    <ListRow
      leading={<DateTile day={day} month={month} />}
      title={event.title}
      sub={
        <>
          <Text variant="footnote" color={th.colors.text2} numberOfLines={1}>
            {`${when.dow}, ${when.timeWithZone} · ${t("card.going", { count: event.going })}`}
          </Text>
          {event.address?.trim() ? (
            <Text variant="footnote" color={th.colors.text2} numberOfLines={1}>
              {event.address.trim()}
            </Text>
          ) : null}
        </>
      }
      onPress={onPress}
    />
  )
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
      ListHeaderComponent={
        event ? (
          <View>
            <ClusterEventRow event={event} />
            <Text variant="footnoteStrong" style={styles.sectionHeader}>
              {t("linked_heading", { count: reports.length })}
            </Text>
          </View>
        ) : undefined
      }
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

const useStyles = makeThemedStyles((t) => ({
  stateFill: {
    flex: 1,
  },
  sectionHeader: {
    color: t.colors.text2,
    paddingTop: t.space["6"],
    paddingBottom: t.space["2"],
  },
}))
