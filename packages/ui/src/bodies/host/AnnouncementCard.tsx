import React from "react"
import { Pressable, StyleSheet, View } from "react-native"
import type { AnnouncementDTO } from "@civfix/contract"
import { focusRingProps, makeThemedStyles, useTheme, webCursor, webHover, webTransition } from "../../theme"
import { Text, Icon, iconMap } from "../../typography"
import { Avatar } from "../../primitives"
import { useRelativeTime, useT } from "../../i18n"
import {
  ANNOUNCEMENT_PREVIEW_LINES,
  announcementByline,
  announcementCounts,
  announcementHeading,
  announcementPreview,
  announcementSentAt,
} from "./announcementModel"

const AVATAR_SIZE = 24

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

  const body = (
    <View style={styles.card}>
      <View style={styles.byline}>
        <Avatar
          name={byline.name}
          seed={byline.seed}
          photoUrl={byline.photoUrl}
          gradient={byline.gradient}
          size={AVATAR_SIZE}
          decorative
        />
        <Text variant="caption" numberOfLines={1} style={styles.bylineText}>
          {t("announce.byline", { name: byline.name, when })}
        </Text>
      </View>

      {heading ? (
        <Text variant="headline" style={styles.title} numberOfLines={2}>
          {heading}
        </Text>
      ) : null}

      {preview.length > 0 ? (
        <Text variant="caption" numberOfLines={ANNOUNCEMENT_PREVIEW_LINES} style={styles.preview}>
          {preview}
        </Text>
      ) : null}

      {audience || counts ? (
        <View style={styles.meta}>
          {audience ? (
            <View style={styles.chip}>
              <Text variant="captionStrong" style={styles.chipText} numberOfLines={1}>
                {tEnums(`broadcastSegment.${audience.kind}`)}
              </Text>
            </View>
          ) : null}
          {counts ? (
            <Text variant="caption" numberOfLines={1}>
              {t("announce.notified", { sent: counts.sent, total: counts.recipients })}
            </Text>
          ) : null}
          {counts && counts.failed > 0 ? (
            <View style={styles.failedChip}>
              <Icon icon={iconMap.TriangleAlert} size="sm" color={th.colors.danger} />
              <Text variant="captionStrong" style={styles.failedText}>
                {t("announce.failed", { failed: counts.failed })}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}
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
    borderRadius: t.radius.lg,
  },
  pressHovered: {
    backgroundColor: t.colors.fill,
  },
  pressed: {
    opacity: 0.9,
  },
  card: {
    gap: t.space["1"],
    padding: t.space["3"],
    borderRadius: t.radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.separator,
    backgroundColor: t.colors.surface,
  },
  byline: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
  },
  bylineText: {
    flexShrink: 1,
  },
  title: {
    color: t.colors.text,
  },
  preview: {
    color: t.colors.text2,
  },
  meta: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: t.space["2"],
    marginTop: t.space["1"],
  },
  chip: {
    paddingHorizontal: t.space["2"],
    paddingVertical: t.space.hair,
    borderRadius: t.radius.pill,
    backgroundColor: t.colors.fill,
  },
  chipText: {
    color: t.colors.text2,
  },
  failedChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["1"],
  },
  failedText: {
    color: t.colors.danger,
  },
}))
