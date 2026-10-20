import React, { useCallback } from "react"
import { View } from "react-native"
import type { ReportDTO } from "@civfix/contract"
import { makeThemedStyles } from "../../theme"
import { ListRow, RowIcon } from "../../primitives"
import { useNavStore } from "../../nav"
import { useT } from "../../i18n"

/** The report's chat as one list row, the same row the inbox draws, with its unread dot. */
export function ViewChatRow({ report }: { report: ReportDTO }) {
  const styles = useStyles()
  const { t } = useT("report-detail")
  const members = report.chatMemberCount ?? 0
  const messages = report.chatMessageCount ?? 0
  const unread = report.chatUnread ?? 0
  const meta = [
    t("chat.view_chat_members", { count: members }),
    t("chat.view_chat_messages", { count: messages }),
  ].join(" · ")
  const onPress = useCallback(() => {
    useNavStore.getState().push({ kind: "thread", id: report.id, roomKind: "report" })
  }, [report.id])

  return (
    <View style={styles.bleed}>
      <ListRow
        leading={<RowIcon icon="MessageCircle" />}
        title={t("chat.heading")}
        sub={meta}
        trailing={unread > 0 ? <View style={styles.unread} /> : undefined}
        chevron
        onPress={onPress}
        accessibilityLabel={t("chat.view_chat_a11y")}
      />
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  // ListRow carries its own gutter; the detail body already has one, so the row reaches back to the edge.
  bleed: {
    marginHorizontal: -t.space["4"],
  },
  unread: {
    width: 8,
    height: 8,
    borderRadius: t.radius.pill,
    backgroundColor: t.colors.action,
  },
}))
