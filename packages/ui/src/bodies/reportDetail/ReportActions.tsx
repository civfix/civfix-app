import React, { useCallback } from "react"
import { View } from "react-native"
import type { ReportDTO } from "@civfix/contract"
import { makeThemedStyles } from "../../theme"
import { iconMap } from "../../typography"
import { Button } from "../../primitives"
import { useResolveReport } from "../../data"
import { useNavStore } from "../../nav"
import { useT } from "../../i18n"

/**
 * The report's own actions as one row of compact buttons under its facts, the event page's frame (DECISIONS
 * "Entity action row"): the reporter's resolve or reopen, the report's chat, and Share.
 */
export function ReportActions({ report, onShare }: { report: ReportDTO; onShare: () => void }) {
  const styles = useStyles()
  const { t } = useT("report-detail")
  const resolve = useResolveReport(report.id)
  const isResolved = report.status === "resolved"
  const onResolve = useCallback(() => {
    resolve.mutate(!isResolved)
  }, [resolve, isResolved])
  const onOpenChat = useCallback(() => {
    useNavStore.getState().push({ kind: "thread", id: report.id, roomKind: "report" })
  }, [report.id])
  const chatMeta = [
    t("chat.view_chat_members", { count: report.chatMemberCount ?? 0 }),
    t("chat.view_chat_messages", { count: report.chatMessageCount ?? 0 }),
  ].join(" · ")

  return (
    <View style={styles.row}>
      {report.mine ? (
        <Button
          variant="secondary"
          size="compact"
          label={isResolved ? t("actions.reopen") : t("actions.mark_resolved")}
          accessibilityLabel={isResolved ? t("actions.reopen_a11y") : t("actions.mark_resolved_a11y")}
          icon={isResolved ? iconMap.RefreshCw : iconMap.CheckCircle2}
          success={!isResolved}
          loading={resolve.isPending}
          onPress={onResolve}
        />
      ) : null}
      <Button
        variant="secondary"
        size="compact"
        icon={iconMap.MessageCircle}
        label={t("chat.button")}
        accessibilityLabel={t("chat.button_a11y", { meta: chatMeta })}
        onPress={onOpenChat}
      />
      <Button
        variant="secondary"
        size="compact"
        icon={iconMap.Share}
        label={t("common-share:button.label")}
        onPress={onShare}
      />
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: t.space["2"],
  },
}))
