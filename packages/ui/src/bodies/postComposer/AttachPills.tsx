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
import { PickerRow } from "./PickerRow"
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
      <ScrollView style={styles.panelList} nestedScrollEnabled>
        {group.state === "loading" ? <View style={styles.groupPlaceholder} /> : null}
        {group.state === "empty" ? (
          <Text variant="footnote">{kind === "events" ? t("empty_events") : t("empty_reports")}</Text>
        ) : null}
        {group.state === "list" && kind === "events"
          ? attach.eventCandidates.map((event) => (
              <PickerRow key={event.id}>
                <LinkedEventCard
                  event={buildComposerEventRef(event)}
                  cleanup={event}
                  layout="row"
                  timeZone={event.timezone ?? undefined}
                  selectable
                  selected={event.id === draft.attachedEventId}
                  onPress={() => attach.attachEvent(event)}
                />
              </PickerRow>
            ))
          : null}
        {group.state === "list" && kind === "reports" ? (
          <>
            {attach.reportCandidates.map((report) => (
              <PickerRow key={report.id}>
                <LinkedReportCard
                  report={report}
                  layout="row"
                  headline="title"
                  selectable
                  selected={report.id === draft.attachedReportId}
                  onPress={() => attach.attachReport(report.id)}
                />
              </PickerRow>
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
 * What a post can carry, named on three buttons under the words: Photo, Event and Your report. Event and Your
 * report open the author's own list in place (the open one drawn as the fill lozenge, chevron up); picking one
 * attaches it as the same card the post will show, with a remove control, and closes the list. An attached
 * event or report replaces its button, so a second press can never silently swap it. One list at a time.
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
          variant="tertiary"
          size="compact"
          disabled={!canAttachMedia}
          onPress={onAttachMedia}
          style={styles.toolbarButton}
        />
        {draft.attachedEventId == null ? (
          <Button
            label={t("pills.event")}
            accessibilityLabel={t("pills.event_a11y")}
            icon={iconMap.Calendar}
            variant={attachPlan.eventPanelVisible ? "secondary" : "tertiary"}
            size="compact"
            menu
            expanded={attachPlan.eventPanelVisible}
            onPress={() => attach.togglePanel("events")}
            style={styles.toolbarButton}
          />
        ) : null}
        {draft.attachedReportId == null ? (
          <Button
            label={t("pills.report")}
            accessibilityLabel={t("pills.report_a11y")}
            icon={iconMap.MapPin}
            variant={attachPlan.reportPanelVisible ? "secondary" : "tertiary"}
            size="compact"
            menu
            expanded={attachPlan.reportPanelVisible}
            onPress={() => attach.togglePanel("reports")}
            style={styles.toolbarButton}
          />
        ) : null}
      </View>
      {attachPlan.eventPanelVisible ? <AttachPanel kind="events" attach={attach} draft={draft} t={t} /> : null}
      {attachPlan.reportPanelVisible ? <AttachPanel kind="reports" attach={attach} draft={draft} t={t} /> : null}
    </>
  )
}
