import React from "react"
import { View } from "react-native"
import type { CleanupDTO, LinkedEventRef, ReportDTO } from "@civfix/contract"
import { makeThemedStyles } from "../../theme"
import { Text } from "../../typography"
import { useT } from "../../i18n"
import { useAttendingCleanups, useMyReports } from "../../data"
import { Button } from "../../primitives/Button"
import { ModalCardSheet } from "../../primitives/ModalCardSheet"
import { LinkedEventCard } from "../LinkedEventCard"
import { LinkedReportCard } from "../LinkedReportCard"
import { buildComposerEventRef } from "../postComposerModel"
import { ListActionButton } from "../postComposer/ListActionButton"
import { PickerRow } from "../postComposer/PickerRow"

export type ReplyAttachKind = "events" | "reports"

export interface ReplyAttachSheetProps {
  kind: ReplyAttachKind | null
  onClose: () => void
  attachedEventId: string | null
  attachedReportId: string | null
  onSelectEvent: (event: LinkedEventRef, cleanup: CleanupDTO) => void
  onSelectReport: (report: ReportDTO) => void
}

/**
 * The author's events or reports, opened straight from the reply bar's Event or Report button: the same
 * content-sized sheet as Share and Flag, the same flat selectable rows as the composer's list, and a pick
 * attaches and closes.
 */
export function ReplyAttachSheet({
  kind,
  onClose,
  attachedEventId,
  attachedReportId,
  onSelectEvent,
  onSelectReport,
}: ReplyAttachSheetProps) {
  const { t } = useT("post-composer")
  const { t: tCommon } = useT("common")
  // The sheet animates out after `kind` clears, so the last list stays mounted until it has gone.
  const [shownKind, setShownKind] = React.useState<ReplyAttachKind>(kind ?? "events")
  if (kind && kind !== shownKind) setShownKind(kind)

  return (
    <ModalCardSheet
      visible={kind != null}
      onClose={onClose}
      title={shownKind === "events" ? t("section.events") : t("section.reports")}
      dismissLabel={t("attach.dismiss")}
      actions={<Button variant="tertiary" label={tCommon("cancel")} onPress={onClose} />}
    >
      {shownKind === "events" ? (
        <EventsPicker
          attachedEventId={attachedEventId}
          onSelect={(event, cleanup) => {
            onSelectEvent(event, cleanup)
            onClose()
          }}
        />
      ) : (
        <ReportsPicker
          attachedReportId={attachedReportId}
          onSelect={(report) => {
            onSelectReport(report)
            onClose()
          }}
        />
      )}
    </ModalCardSheet>
  )
}

function Loading() {
  const styles = useStyles()
  const { t } = useT("common")
  return (
    <View
      style={styles.placeholder}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={t("loading")}
      accessibilityState={{ busy: true }}
    />
  )
}

/** Its own component so the candidate query runs only once this list opens, not for every thread read. */
function EventsPicker({
  attachedEventId,
  onSelect,
}: {
  attachedEventId: string | null
  onSelect: (event: LinkedEventRef, cleanup: CleanupDTO) => void
}) {
  const { t } = useT("post-composer")
  const events = useAttendingCleanups()
  const eventItems = events.data ?? []
  if (events.isLoading) return <Loading />
  if (eventItems.length === 0) return <Text variant="footnote">{t("empty_events")}</Text>
  return (
    <View>
      {eventItems.map((event) => (
        <PickerRow key={event.id}>
          <LinkedEventCard
            event={buildComposerEventRef(event)}
            cleanup={event}
            layout="row"
            timeZone={event.timezone ?? undefined}
            selectable
            selected={event.id === attachedEventId}
            onPress={() => onSelect(buildComposerEventRef(event, new Date().toISOString()), event)}
          />
        </PickerRow>
      ))}
    </View>
  )
}

/** Its own component so the candidate query runs only once this list opens, not for every thread read. */
function ReportsPicker({
  attachedReportId,
  onSelect,
}: {
  attachedReportId: string | null
  onSelect: (report: ReportDTO) => void
}) {
  const { t } = useT("post-composer")
  const reports = useMyReports()
  const reportItems = React.useMemo(() => reports.data?.pages.flatMap((page) => page.items) ?? [], [reports.data])
  if (reports.isLoading) return <Loading />
  if (reportItems.length === 0) return <Text variant="footnote">{t("empty_reports")}</Text>
  return (
    <View>
      {reportItems.map((report) => (
        <PickerRow key={report.id}>
          <LinkedReportCard
            report={report}
            layout="row"
            headline="title"
            selectable
            selected={report.id === attachedReportId}
            onPress={() => onSelect(report)}
          />
        </PickerRow>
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
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  placeholder: {
    height: 64,
    borderRadius: t.radius.md,
    backgroundColor: t.colors.fill,
  },
}))
