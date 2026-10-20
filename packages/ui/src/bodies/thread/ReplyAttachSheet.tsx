import React from "react"
import { ScrollView, View, useWindowDimensions } from "react-native"
import type { CleanupDTO, LinkedEventRef, ReportDTO } from "@civfix/contract"
import { makeThemedStyles } from "../../theme"
import { Text } from "../../typography"
import { useT } from "../../i18n"
import { useAttendingCleanups, useMyReports } from "../../data"
import type { AnchorRect } from "../../primitives/PopoverMenu"
import { AnchoredActionSheet } from "../../primitives/AnchoredActionSheet"
import { LinkedEventCard } from "../LinkedEventCard"
import { LinkedReportCard } from "../LinkedReportCard"
import { buildComposerEventRef } from "../postComposerModel"
import { ListActionButton } from "../postComposer/ListActionButton"

export type ReplyAttachKind = "events" | "reports"

const CARD_MAX_WIDTH = 360
/** The window edge the list card keeps clear of on each side when it is pinned to its button. */
const CARD_EDGE = 16
const PICKER_MAX_HEIGHT_FRACTION = 0.5

export interface ReplyAttachSheetProps {
  kind: ReplyAttachKind | null
  onClose: () => void
  anchor?: AnchorRect | null
  attachedEventId: string | null
  attachedReportId: string | null
  onSelectEvent: (event: LinkedEventRef, cleanup: CleanupDTO) => void
  onSelectReport: (report: ReportDTO) => void
}

/**
 * The author's events or reports, opened straight from the reply bar's Event or Report button: one level,
 * the same selectable cards as the composer's list, and a pick attaches and closes.
 */
export function ReplyAttachSheet({
  kind,
  onClose,
  anchor,
  attachedEventId,
  attachedReportId,
  onSelectEvent,
  onSelectReport,
}: ReplyAttachSheetProps) {
  const { t } = useT("post-composer")
  const { width: winW, height: winH } = useWindowDimensions()
  // The sheet animates out after `kind` clears, so the last list stays mounted until it has gone.
  const [shownKind, setShownKind] = React.useState<ReplyAttachKind>(kind ?? "events")
  if (kind && kind !== shownKind) setShownKind(kind)
  const maxHeight = Math.round(winH * PICKER_MAX_HEIGHT_FRACTION)
  // One fixed width: the sheet places the card from its width, so a card that grew with a long title
  // would run past the window edge.
  const cardWidth = Math.min(CARD_MAX_WIDTH, winW - 2 * CARD_EDGE)

  return (
    <AnchoredActionSheet
      visible={kind != null}
      onClose={onClose}
      anchor={anchor}
      cardWidth={cardWidth}
      cardMaxWidth={cardWidth}
      dismissLabel={t("attach.dismiss")}
    >
      {() =>
        shownKind === "events" ? (
          <EventsPicker
            maxHeight={maxHeight}
            attachedEventId={attachedEventId}
            onSelect={(event, cleanup) => {
              onSelectEvent(event, cleanup)
              onClose()
            }}
          />
        ) : (
          <ReportsPicker
            maxHeight={maxHeight}
            attachedReportId={attachedReportId}
            onSelect={(report) => {
              onSelectReport(report)
              onClose()
            }}
          />
        )
      }
    </AnchoredActionSheet>
  )
}

function PickerHeader({ title }: { title: string }) {
  const styles = useStyles()
  return (
    <Text variant="headline" accessibilityRole="header" style={styles.pickerTitle} numberOfLines={1}>
      {title}
    </Text>
  )
}

interface EventsPickerProps {
  maxHeight: number
  attachedEventId: string | null
  onSelect: (event: LinkedEventRef, cleanup: CleanupDTO) => void
}

/** Its own component so the candidate query runs only once this level opens, not for every thread read. */
function EventsPicker({ maxHeight, attachedEventId, onSelect }: EventsPickerProps) {
  const styles = useStyles()
  const { t } = useT("post-composer")
  const { t: tCommon } = useT("common")
  const events = useAttendingCleanups()
  const eventItems = events.data ?? []
  return (
    <>
      <PickerHeader title={t("section.events")} />
      <ScrollView style={{ maxHeight }} contentContainerStyle={styles.pickerContent}>
        {events.isLoading ? (
          <View
            style={styles.placeholder}
            accessible
            accessibilityRole="progressbar"
            accessibilityLabel={tCommon("loading")}
            accessibilityState={{ busy: true }}
          />
        ) : null}
        {!events.isLoading && eventItems.length === 0 ? (
          <Text variant="footnote" style={styles.empty}>{t("empty_events")}</Text>
        ) : null}
        {eventItems.map((event) => (
          <LinkedEventCard
            key={event.id}
            event={buildComposerEventRef(event)}
            cleanup={event}
            layout="list"
            timeZone={event.timezone ?? undefined}
            selectable
            selected={event.id === attachedEventId}
            onPress={() => onSelect(buildComposerEventRef(event, new Date().toISOString()), event)}
          />
        ))}
      </ScrollView>
    </>
  )
}

interface ReportsPickerProps {
  maxHeight: number
  attachedReportId: string | null
  onSelect: (report: ReportDTO) => void
}

/** Its own component so the candidate query runs only once this level opens, not for every thread read. */
function ReportsPicker({ maxHeight, attachedReportId, onSelect }: ReportsPickerProps) {
  const styles = useStyles()
  const { t } = useT("post-composer")
  const { t: tCommon } = useT("common")
  const reports = useMyReports()
  const reportItems = React.useMemo(
    () => reports.data?.pages.flatMap((page) => page.items) ?? [],
    [reports.data],
  )
  return (
    <>
      <PickerHeader title={t("section.reports")} />
      <ScrollView style={{ maxHeight }} contentContainerStyle={styles.pickerContent}>
        {reports.isLoading ? (
          <View
            style={styles.placeholder}
            accessible
            accessibilityRole="progressbar"
            accessibilityLabel={tCommon("loading")}
            accessibilityState={{ busy: true }}
          />
        ) : null}
        {!reports.isLoading && reportItems.length === 0 ? (
          <Text variant="footnote" style={styles.empty}>{t("empty_reports")}</Text>
        ) : null}
        {reportItems.map((report) => (
          <LinkedReportCard
            key={report.id}
            report={report}
            layout="list"
            headline="title"
            selectable
            selected={report.id === attachedReportId}
            onPress={() => onSelect(report)}
          />
        ))}
        {reports.hasNextPage ? (
          <ListActionButton
            label={t("section.show_more")}
            accessibilityState={{ disabled: reports.isFetchingNextPage }}
            disabled={reports.isFetchingNextPage}
            onPress={() => {
              if (reports.hasNextPage && !reports.isFetchingNextPage) void reports.fetchNextPage()
            }}
          />
        ) : null}
      </ScrollView>
    </>
  )
}

const useStyles = makeThemedStyles((t) => ({
  pickerTitle: {
    paddingHorizontal: t.space["3"],
    paddingTop: t.space["2"],
    paddingBottom: t.space["2"],
    color: t.colors.text,
  },
  pickerContent: {
    gap: t.space["2"],
    padding: t.space.hair,
    paddingBottom: t.space["2"],
  },
  placeholder: {
    height: 64,
    borderRadius: t.radius.md,
    backgroundColor: t.colors.fill,
  },
  empty: {
    paddingHorizontal: t.space["3"],
    paddingVertical: t.space["2"],
    color: t.colors.text2,
  },
}))
