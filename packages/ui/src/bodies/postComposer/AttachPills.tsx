import React from "react"
import { ScrollView, View } from "react-native"
import type { TFunction } from "i18next"
import { Text, iconMap } from "../../typography"
import { Button } from "../../primitives/Button"
import { LinkedEventCard } from "../LinkedEventCard"
import { LinkedReportCard } from "../LinkedReportCard"
import { buildComposerEventRef } from "../postComposerModel"
import type { PostComposerDraft } from "../postComposerStore"
import type { PostComposerAttach } from "../usePostComposerAttach"
import { AttachedEventCard, AttachedReportCard } from "./AttachedCards"
import { ListActionButton } from "./ListActionButton"
import { usePostComposerStyles } from "./postComposerStyles"

function AttachPanel({
  kind,
  attach,
  draft,
  t,
}: {
  kind: "events" | "reports"
  attach: PostComposerAttach
  draft: PostComposerDraft
  t: TFunction
}) {
  const styles = usePostComposerStyles()
  const group = kind === "events" ? attach.attachPlan.events : attach.attachPlan.reports
  return (
    <View style={styles.panel}>
      <Text variant="footnoteStrong" accessibilityRole="header">
        {kind === "events" ? t("section.events") : t("section.reports")}
      </Text>
      <ScrollView style={styles.panelList} nestedScrollEnabled contentContainerStyle={styles.pickerContent}>
        {group.state === "loading" ? <View style={styles.groupPlaceholder} /> : null}
        {group.state === "empty" ? (
          <Text variant="footnote">{kind === "events" ? t("empty_events") : t("empty_reports")}</Text>
        ) : null}
        {group.state === "list" && kind === "events"
          ? attach.eventCandidates.map((event) => (
              <LinkedEventCard
                key={event.id}
                event={buildComposerEventRef(event)}
                cleanup={event}
                layout="list"
                timeZone={event.timezone ?? undefined}
                selectable
                selected={event.id === draft.attachedEventId}
                onPress={() => attach.attachEvent(event)}
              />
            ))
          : null}
        {group.state === "list" && kind === "reports" ? (
          <>
            {attach.reportCandidates.map((report) => (
              <LinkedReportCard
                key={report.id}
                report={report}
                layout="list"
                headline="title"
                selectable
                selected={report.id === draft.attachedReportId}
                onPress={() => attach.attachReport(report.id)}
              />
            ))}
            {group.showMoreVisible ? (
              <ListActionButton
                label={t("section.show_more")}
                accessibilityState={{ disabled: attach.fetchingMoreReports }}
                disabled={attach.fetchingMoreReports}
                onPress={attach.fetchMoreReports}
              />
            ) : null}
          </>
        ) : null}
      </ScrollView>
    </View>
  )
}

/**
 * What a post can carry, named on three buttons under the words: Photo, Event and Report. Event and Report
 * open the author's own list in place; picking one attaches it as the same card the post will show, with
 * a remove control, and closes the list. One panel is open at a time.
 */
export function AttachPills({
  attach,
  draft,
  t,
  canAttachMedia,
  onAttachMedia,
}: {
  attach: PostComposerAttach
  draft: PostComposerDraft
  t: TFunction
  canAttachMedia: boolean
  onAttachMedia: () => void
}) {
  const styles = usePostComposerStyles()
  const { attachPlan } = attach
  const previewsVisible = attach.attachedEvent != null || attach.attachedReport != null
  return (
    <>
      {previewsVisible ? (
        <View style={styles.attachedStack}>
          <AttachedReportCard attach={attach} />
          <AttachedEventCard attach={attach} />
        </View>
      ) : null}
      <View style={styles.toolbar} accessibilityRole="toolbar">
        <Button
          label={t("pills.photo")}
          accessibilityLabel={t("add_media_a11y")}
          icon={iconMap.Image}
          variant="secondary"
          size="compact"
          disabled={!canAttachMedia}
          onPress={onAttachMedia}
        />
        <Button
          label={t("pills.event")}
          accessibilityLabel={t("pills.event_a11y")}
          icon={iconMap.Calendar}
          variant="secondary"
          size="compact"
          selected={attachPlan.eventPanelVisible}
          onPress={() => attach.togglePanel("events")}
        />
        <Button
          label={t("pills.report")}
          accessibilityLabel={t("pills.report_a11y")}
          icon={iconMap.MapPin}
          variant="secondary"
          size="compact"
          selected={attachPlan.reportPanelVisible}
          onPress={() => attach.togglePanel("reports")}
        />
      </View>
      {attachPlan.eventPanelVisible ? <AttachPanel kind="events" attach={attach} draft={draft} t={t} /> : null}
      {attachPlan.reportPanelVisible ? <AttachPanel kind="reports" attach={attach} draft={draft} t={t} /> : null}
    </>
  )
}
