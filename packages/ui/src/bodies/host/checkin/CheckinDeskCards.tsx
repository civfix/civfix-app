import React from "react"
import { View } from "react-native"
import type { CheckinOutcome, EventCheckinCountersDTO } from "@civfix/contract"
import { checkinResultRender, type CheckinTone } from "@civfix/contract/host"
import type { CheckinReplayReport } from "../../../data/checkinOutbox"
import { makeThemedStyles, useTheme, type Theme } from "../../../theme"
import { Text, Icon, iconMap, type IconName } from "../../../typography"
import { Button } from "../../../primitives"
import { joinParts } from "../../../primitives/joinParts"
import { useT } from "../../../i18n"
import type { CheckinResultState } from "./useCheckinDesk"

/**
 * The desk's one number: who has arrived out of who signed up, large enough to read across a table.
 * No-shows are marked after the event and the waitlist is not the door's concern, so neither is a tile.
 */
export function CheckinCounters({
  counters,
}: {
  counters: { data?: EventCheckinCountersDTO; isLoading: boolean; isError: boolean }
}) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("host-checkin")
  if (counters.isLoading) return <View style={styles.counterPlaceholder} />
  const data = counters.data
  if (counters.isError || !data) {
    return (
      <Text variant="footnote" color={th.colors.text2} accessibilityRole="alert">
        {t("counters.error")}
      </Text>
    )
  }
  return (
    <View style={styles.counter} accessibilityRole="summary">
      <Text variant="title2" numeric>
        {data.registered === 0 && data.checkedIn === 0
          ? t("counters.none")
          : t("counters.line", { checked: data.checkedIn, registered: data.registered })}
      </Text>
      {data.waitlisted > 0 ? (
        <Text variant="footnote" color={th.colors.text2} numeric>
          {t("counters.waitlist_line", { count: data.waitlisted })}
        </Text>
      ) : null}
    </View>
  )
}

export function OutboxBanner({
  pending,
  replaying,
  onRetry,
}: {
  pending: number
  replaying: boolean
  onRetry: () => void
}) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("host-checkin")
  return (
    <View style={styles.outbox} accessibilityRole="alert">
      <Icon icon={iconMap.WifiOff} size="sm" color={th.colors.warning} />
      <Text variant="footnoteStrong" style={styles.outboxText}>{t("outbox.pending", { count: pending })}</Text>
      <Button variant="secondary" label={t("outbox.retry")} size="compact" disabled={replaying} onPress={onRetry} />
    </View>
  )
}

export function ReplayReportCard({ report, onDismiss }: { report: CheckinReplayReport; onDismiss: () => void }) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("host-checkin")
  return (
    <View style={styles.replay} accessibilityRole="alert">
      <View style={styles.resultHead}>
        <Icon icon={iconMap.ClipboardList} size="sm" color={th.colors.text} />
        <Text variant="headline" style={styles.replayTitle}>{t("replay.title")}</Text>
      </View>
      {report.sent > 0 ? (
        <Text variant="footnote" style={styles.replayLine}>{t("replay.sent", { count: report.sent })}</Text>
      ) : null}
      {report.refusals.map((refusal) => (
        <Text variant="footnoteStrong" key={refusal.outcome} style={styles.replayWarn}>
          {t("replay.refused_line", {
            count: refusal.count,
            label: t(checkinResultRender(refusal.outcome, true).titleKey),
          })}
        </Text>
      ))}
      {report.forbidden > 0 ? (
        <Text variant="footnoteStrong" style={styles.replayWarn}>{t("replay.forbidden", { count: report.forbidden })}</Text>
      ) : null}
      {report.discarded > 0 ? (
        <Text variant="footnoteStrong" style={styles.replayWarn}>{t("replay.discarded", { count: report.discarded })}</Text>
      ) : null}
      {report.held > 0 ? (
        <Text variant="footnoteStrong" style={styles.replayWarn}>{t("replay.held", { count: report.held })}</Text>
      ) : null}
      <View style={styles.resultActions}>
        <Button variant="secondary" label={t("replay.dismiss")} size="compact" onPress={onDismiss} />
      </View>
    </View>
  )
}

const CHECKIN_ICON: Readonly<Record<CheckinOutcome, IconName>> = {
  checked_in: "TicketCheck",
  already: "UserCheck",
  waitlisted: "Hourglass",
  cancelled: "Ban",
  no_show: "TriangleAlert",
  wrong_event: "TriangleAlert",
  unknown_token: "TriangleAlert",
}

function checkinToneColor(th: Theme, tone: CheckinTone): string {
  const byTone: Record<CheckinTone, string> = {
    success: th.colors.success,
    warning: th.colors.warning,
    error: th.colors.danger,
  }
  return byTone[tone]
}

/**
 * The answer to the last code, under the field it came from: a glyph and the outcome in its tone, who it
 * was, and Undo when the check-in can be taken back. No card: the desk keeps its place between scans.
 */
export function CheckinResultCard({
  state,
  undoPending,
  onUndo,
}: {
  state: CheckinResultState
  undoPending: boolean
  onUndo: () => void
}) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("host-checkin")
  const render = checkinResultRender(state.result.outcome, state.result.firstTime)
  const toneColor = checkinToneColor(th, render.tone)
  const who = joinParts([
    state.result.attendeeName ?? null,
    state.result.ticketTypeName ?? null,
    state.result.partySize != null && state.result.partySize > 1 ? t("result.party", { count: state.result.partySize }) : null,
  ])
  return (
    <View style={styles.result} accessibilityRole="alert" accessibilityLiveRegion="polite">
      <Icon icon={iconMap[CHECKIN_ICON[render.shown]]} size="md" color={toneColor} />
      <View style={styles.resultText}>
        <Text variant="headline" color={toneColor}>{t(render.titleKey)}</Text>
        <Text variant="footnote" color={th.colors.text2}>{who.length > 0 ? who : t(render.bodyKey)}</Text>
      </View>
      {/* The next code replaces this line, so only a check-in that can be taken back gets an action. */}
      {render.undoable && state.seatId ? (
        <Button variant="tertiary" label={t("result.undo")} size="compact" disabled={undoPending} onPress={onUndo} edge="end" />
      ) : null}
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  outbox: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
    padding: t.space["3"],
    borderRadius: t.radius.lg,
    backgroundColor: t.colors.fill,
  },
  outboxText: {
    flex: 1,
    color: t.colors.warning,
  },
  replay: {
    gap: t.space["1"],
    padding: t.space["3"],
    borderRadius: t.radius.lg,
    borderWidth: 1.5,
    borderColor: t.colors.separator,
    backgroundColor: t.colors.surface,
  },
  replayTitle: {
    color: t.colors.text,
  },
  replayLine: {
    color: t.colors.text2,
  },
  replayWarn: {
    color: t.colors.danger,
  },
  counter: {
    gap: t.space["1"],
  },
  counterPlaceholder: {
    height: 25,
  },
  result: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
  },
  resultText: {
    flex: 1,
    minWidth: 0,
    gap: t.space.hair,
  },
  resultHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
  },
  resultActions: {
    flexDirection: "row",
    gap: t.space["2"],
    marginTop: t.space["2"],
  },
}))
