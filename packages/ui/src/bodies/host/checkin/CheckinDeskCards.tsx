import React from "react"
import { View } from "react-native"
import type { CheckinOutcome, EventCheckinCountersDTO } from "@civfix/contract"
import { checkinResultRender, type CheckinTone } from "@civfix/contract/host"
import type { CheckinReplayReport } from "../../../data/checkinOutbox"
import { makeThemedStyles, useTheme, type Theme } from "../../../theme"
import { Text, Icon, iconMap, type IconName } from "../../../typography"
import { Button, StatTile, StatTileRow } from "../../../primitives"
import { formatStatValue } from "../../../primitives/statTileModel"
import { joinParts } from "../../../primitives/joinParts"
import { useLocale, useT } from "../../../i18n"
import type { CheckinResultState } from "./useCheckinDesk"
import { TilesSkeleton } from "../HostSkeletons"

export function CheckinCounters({
  counters,
}: {
  counters: { data?: EventCheckinCountersDTO; isLoading: boolean; isError: boolean }
}) {
  const { t } = useT("host-common")
  const { locale } = useLocale()
  if (counters.isLoading) return <TilesSkeleton columns={4} />
  const data = counters.data
  if (counters.isError || !data) {
    return (
      <Text variant="caption" accessibilityRole="alert">
        {t("counters.error")}
      </Text>
    )
  }
  const shown = (value: number) => formatStatValue(value, locale) ?? String(value)
  return (
    <StatTileRow columns={4}>
      <StatTile label={t("counters.checked_in")} value={shown(data.checkedIn)} />
      <StatTile
        label={t("counters.registered")}
        value={shown(data.registered)}
        hint={data.capacity != null ? t("counters.of_capacity", { capacity: data.capacity }) : undefined}
      />
      <StatTile label={t("counters.waitlist")} value={shown(data.waitlisted)} />
      <StatTile label={t("counters.no_show")} value={shown(data.noShow)} />
    </StatTileRow>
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

export function CheckinResultCard({
  state,
  undoPending,
  onUndo,
  onDismiss,
}: {
  state: CheckinResultState
  undoPending: boolean
  onUndo: () => void
  onDismiss: () => void
}) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("host-checkin")
  const render = checkinResultRender(state.result.outcome, state.result.firstTime)
  const toneColor = checkinToneColor(th, render.tone)
  return (
    <View style={[styles.result, { borderColor: toneColor }]} accessibilityRole="alert">
      <View style={styles.resultHead}>
        <Icon icon={iconMap[CHECKIN_ICON[render.shown]]} size="md" color={toneColor} />
        <Text variant="title3" style={[styles.resultTitle, { color: toneColor }]}>{t(render.titleKey)}</Text>
      </View>
      <Text variant="footnote" style={styles.resultBody}>{t(render.bodyKey)}</Text>
      {state.result.attendeeName ? (
        <Text variant="headline" style={styles.resultName}>{state.result.attendeeName}</Text>
      ) : null}
      <Text variant="caption" style={styles.resultMeta}>
        {joinParts([
          state.result.ticketTypeName ?? null,
          state.result.partySize != null ? t("result.party", { count: state.result.partySize }) : null,
        ])}
      </Text>
      <View style={styles.resultActions}>
        {render.undoable && state.seatId ? (
          <Button variant="secondary" label={t("result.undo")} size="compact" disabled={undoPending} onPress={onUndo} />
        ) : null}
        <Button variant="secondary" label={t("result.dismiss")} size="compact" onPress={onDismiss} />
      </View>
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
  result: {
    gap: t.space["1"],
    padding: t.space["3"],
    borderRadius: t.radius.lg,
    borderWidth: 1.5,
    backgroundColor: t.colors.surface,
  },
  resultHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
  },
  resultTitle: {
  },
  resultBody: {
    color: t.colors.text2,
  },
  resultName: {
    color: t.colors.text,
    marginTop: t.space["1"],
  },
  resultMeta: {
    color: t.colors.text3,
  },
  resultActions: {
    flexDirection: "row",
    gap: t.space["2"],
    marginTop: t.space["2"],
  },
}))
