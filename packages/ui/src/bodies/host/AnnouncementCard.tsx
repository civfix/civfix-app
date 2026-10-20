import React from "react"
import { Pressable, StyleSheet, View } from "react-native"
import type { AnnouncementDTO } from "@civfix/contract"
import { focusRingProps, makeThemedStyles, useTheme, webCursor, webHover, webTransition } from "../../theme"
import { Text } from "../../typography"
import { useRelativeTime, useT } from "../../i18n"
import {
  ANNOUNCEMENT_PREVIEW_LINES,
  announcementByline,
  announcementCounts,
  announcementHeading,
  announcementPreview,
  announcementSentAt,
} from "./announcementModel"

export interface AnnouncementCardProps {
  announcement: AnnouncementDTO
  showDelivery?: boolean
  onPress?: () => void
}

export function AnnouncementCard({
  announcement,
  showDelivery = false,
  onPress,
}: AnnouncementCardProps) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("host-broadcasts")
  const { t: tEnums } = useT("enums")
  const { relative } = useRelativeTime()

  const heading = announcementHeading(announcement)
  const preview = announcementPreview(announcement.bodyMd)
  const counts = showDelivery ? announcementCounts(announcement) : null
  const audience = showDelivery ? announcement.audience : null
  const byline = announcementByline(announcement, t("announce.byline_host"))
  const when = relative(announcementSentAt(announcement))

  // A flat row in the post rhythm: what it says first (title, then the opening of the message), then one
  // footnote line of who sent it and when, and, for its sender, who it reached. No card, chip or avatar tile.
  const facts = [
    t("announce.byline_line", { name: byline.name, when }),
    audience ? tEnums(`broadcastSegment.${audience.kind}`) : null,
    counts ? t("announce.notified", { sent: counts.sent, total: counts.recipients }) : null,
  ].filter(Boolean)
  const body = (
    <View style={styles.card}>
      {heading ? (
        <Text variant="headline" numberOfLines={2}>
          {heading}
        </Text>
      ) : null}

      {preview.length > 0 ? (
        <Text variant="footnote" numberOfLines={ANNOUNCEMENT_PREVIEW_LINES} color={th.colors.text2}>
          {preview}
        </Text>
      ) : null}

      <Text variant="footnote" numberOfLines={2} color={th.colors.text2}>
        {facts.join(" · ")}
        {counts && counts.failed > 0 ? (
          <Text variant="footnoteStrong" color={th.colors.danger}>
            {` · ${t("announce.failed", { failed: counts.failed })}`}
          </Text>
        ) : null}
      </Text>
    </View>
  )

  if (!onPress) return body

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={heading ?? preview}
      {...focusRingProps}
      style={(state) => [
        styles.press,
        webTransition,
        webCursor(),
        webHover(state) ? styles.pressHovered : null,
        state.pressed ? styles.pressed : null,
      ]}
    >
      {body}
    </Pressable>
  )
}

const useStyles = makeThemedStyles((t) => ({
  press: {
    borderRadius: t.radius.sm,
  },
  pressHovered: {
    backgroundColor: t.colors.fill,
  },
  pressed: {
    opacity: 0.9,
  },
  card: {
    gap: t.space.hair,
    paddingVertical: t.space["3"],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: t.colors.separator,
  },
}))
