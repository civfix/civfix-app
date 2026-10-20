import { useCallback } from "react"
import { StyleSheet, View } from "react-native"
import type { CleanupDTO, ReportPinDTO } from "@civfix/contract"
import { eventChip } from "@civfix/contract/datetime"
import { makeThemedStyles, useTheme } from "../theme"
import { Text, iconMap } from "../typography"
import { ListBodyEmpty, ListRow, useListBodyStyles, statusTone } from "../primitives"
import { LIST_DIVIDER_INSET, LIST_LEADING } from "../primitives/ListRow"
import { DateTile } from "../primitives/DateBadge"
import { citizenStatusLabel } from "../primitives/reportTimelineLabels"
import { useReport } from "../data"
import { useNavStore } from "../nav"
import { useEventWhen, useLocale, useT } from "../i18n"
import { useScrollHost } from "../shell/ScrollHost"
import { idKeyExtractor } from "../primitives/listKeys"
import { ReportMark } from "../map/ReportMark"
import { reportKindLabelKey } from "../report/categoryLabel"
import { reportThumbUrl } from "./reportsListModel"
import { useListTimeAgo } from "./useListTimeAgo"

/** The street part of an address: what tells reports a block apart inside one cluster. */
function streetOf(addr: string | null | undefined): string | null {
  const street = addr?.split(",")[0]?.trim()
  return street ? street : null
}

/**
 * A cluster gathers nearby reports, not one spot, so each row keeps its street. The info line is the one
 * order every report face uses (DECISIONS.md): status, kind, age; the street sits on its own line.
 */
function ClusterReportRow({ pin }: { pin: ReportPinDTO }) {
  const th = useTheme()
  const timeAgo = useListTimeAgo()
  const { t } = useT("report-cluster")
  const { t: tDetail } = useT("report-detail")
  const { data: report } = useReport(pin.id)
  const category = report?.category ?? pin.category
  const kindLabel = t(reportKindLabelKey(category, report?.type ?? pin.type))
  const title = (report?.title ?? pin.title)?.trim() || kindLabel
  const status = report?.status ?? pin.status
  const statusLabel = citizenStatusLabel(tDetail, status)
  const street = streetOf(report?.addr ?? pin.addr)
  const open = useCallback(() => {
    useNavStore.getState().push({ kind: "pin", id: pin.id, lat: pin.lat, lng: pin.lng })
  }, [pin.id, pin.lat, pin.lng])

  return (
    <ListRow
      leading={
        <ReportMark
          category={category}
          thumbUrl={(report ? reportThumbUrl(report) : null) ?? pin.thumbUrl ?? null}
          size={LIST_LEADING}
        />
      }
      title={title}
      sub={
        <>
          <Text variant="footnote" color={th.colors.text2} numberOfLines={1}>
            <Text variant="footnoteStrong" color={statusTone(status, th).fg}>
              {statusLabel}
            </Text>
            {` · ${kindLabel}`}
            {report ? ` · ${timeAgo(report.createdAt)}` : null}
          </Text>
          {street ? (
            <Text variant="footnote" color={th.colors.text2} numberOfLines={1}>
              {street}
            </Text>
          ) : null}
        </>
      }
      onPress={open}
      accessibilityLabel={t("a11y.row", { title, status: statusLabel })}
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
      contentContainerStyle={reports.length === 0 ? listStyles.listEmpty : styles.content}
      showsVerticalScrollIndicator={false}
      renderItem={renderItem}
      ItemSeparatorComponent={RowSeparator}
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

function RowSeparator() {
  const styles = useStyles()
  return <View style={styles.separator} />
}

const useStyles = makeThemedStyles((t) => ({
  stateFill: {
    flex: 1,
  },
  content: {
    paddingBottom: t.space["6"],
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    marginLeft: LIST_DIVIDER_INSET,
    backgroundColor: t.colors.separator,
  },
  sectionHeader: {
    color: t.colors.text2,
    paddingHorizontal: t.space["4"],
    paddingTop: t.space["6"],
    paddingBottom: t.space["2"],
  },
}))
