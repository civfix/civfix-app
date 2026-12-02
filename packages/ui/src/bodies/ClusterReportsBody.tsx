import { useCallback } from "react"
import { View, Pressable, StyleSheet } from "react-native"
import type { CleanupDTO, ReportPinDTO } from "@civfix/contract"
import { cleanupColorFor } from "@civfix/tokens"
import { makeThemedStyles, useTheme, focusRingProps, headingLevel } from "../theme"
import { Text, Icon, iconMap } from "../typography"
import { ListBodyEmpty, useListBodyStyles } from "../primitives"
import { useReport } from "../data"
import { useNavStore } from "../nav"
import { useT, useLocale } from "../i18n"
import { useScrollHost } from "../shell/ScrollHost"
import { idKeyExtractor } from "../primitives/listKeys"
import { reportKindLabelKey } from "../report/categoryLabel"
import { ReportRowView } from "./ReportRow"
import { reportThumbUrl } from "./reportsListModel"
import { useListTimeAgo } from "./useListTimeAgo"

const LOADING_PLACE = " "

function streetOf(addr: string | null | undefined): string | null {
  const street = addr?.split(",")[0]?.trim()
  return street ? street : null
}

/**
 * A cluster gathers nearby reports, not one spot, so each row keeps only its street on the place line; the
 * age is left out until the report itself has loaded (pins carry none). The status pill and kind already
 * set the info line's height, so the late age only widens it; the place line, which a pin may lack until
 * the report brings its address, holds a blank line meanwhile so the row does not grow under the reader.
 */
function ClusterReportRow({ pin, last }: { pin: ReportPinDTO; last: boolean }) {
  const timeAgo = useListTimeAgo()
  const { t } = useT("report-cluster")
  const { data: report, isLoading } = useReport(pin.id)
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
      subtitle={streetOf(report?.addr ?? pin.addr) ?? (isLoading ? LOADING_PLACE : null)}
      when={report ? timeAgo(report.createdAt) : null}
      divider={!last}
    />
  )
}

function ClusterEventRow({ event }: { event: CleanupDTO }) {
  const styles = useStyles()
  const th = useTheme()
  const { locale } = useLocale()
  const onPress = useCallback(() => {
    useNavStore
      .getState()
      .push({ kind: "cleanup", id: event.id, title: event.title, lat: event.lat, lng: event.lng })
  }, [event.id, event.title, event.lat, event.lng])
  const when = new Date(event.scheduledAt).toLocaleDateString(locale, {
    weekday: "short",
    month: "short",
    day: "numeric",
  })
  const subtitle = event.address ?? when
  const tint =
    event.eventKind === "other_volunteer" ? th.colors.brand.lilac : cleanupColorFor(th.scheme)
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      {...focusRingProps}
      style={({ pressed }) => [styles.eventRow, pressed ? styles.eventRowPressed : null]}
    >
      <View style={[styles.eventIcon, { backgroundColor: tint }]}>
        <Icon icon={iconMap.Calendar} size={18} color={th.colors.onAccent} />
      </View>
      <View style={styles.eventMeta}>
        <Text style={styles.eventTitle} numberOfLines={1}>
          {event.title}
        </Text>
        <Text style={styles.eventSubtitle} numberOfLines={1}>
          {subtitle}
        </Text>
      </View>
    </Pressable>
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

  const lastId = reports.at(-1)?.id
  const renderItem = useCallback(
    ({ item }: { item: ReportPinDTO }) => <ClusterReportRow pin={item} last={item.id === lastId} />,
    [lastId],
  )

  return (
    <FlatList
      data={reports}
      keyExtractor={idKeyExtractor}
      style={listStyles.list}
      contentContainerStyle={
        reports.length === 0 ? listStyles.listEmpty : listStyles.listContentInset
      }
      showsVerticalScrollIndicator={false}
      renderItem={renderItem}
      ListHeaderComponent={
        event ? (
          <View>
            <ClusterEventRow event={event} />
            <Text
              variant="label"
              accessibilityRole="header"
              {...headingLevel(2)}
              style={styles.linkedHeading}
            >
              {t("linked_heading", { count: reports.length })}
            </Text>
          </View>
        ) : undefined
      }
      ListEmptyComponent={
        <View style={styles.stateFill}>
          <ListBodyEmpty
            phase="empty"
            copy={{
              empty: { icon: iconMap.MapPin, title: t("empty.title"), body: t("empty.body") },
            }}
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
  linkedHeading: {
    fontFamily: t.fontFamily.bodySemiBold,
    paddingTop: t.space["6"],
    paddingBottom: t.space["2"],
  },
  eventRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
    paddingVertical: t.space["3"] + 1,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: t.colors.border,
  },
  eventRowPressed: {
    backgroundColor: t.colors.bgAlt,
  },
  eventIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    flexShrink: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  eventMeta: {
    flex: 1,
    minWidth: 0,
  },
  eventTitle: {
    fontFamily: t.fontFamily.bodyBold,
    fontSize: 14.5,
    color: t.colors.text,
  },
  eventSubtitle: {
    fontFamily: t.fontFamily.bodyRegular,
    fontSize: t.fontSize["12"],
    color: t.colors.textMuted,
    marginTop: 3,
  },
}))
