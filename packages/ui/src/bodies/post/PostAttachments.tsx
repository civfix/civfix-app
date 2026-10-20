import React from "react"
import { Pressable, View } from "react-native"
import type { TFunction } from "i18next"
import type { LinkedEventRef, LinkedReportRef, PostDTO, PostRefDTO } from "@civfix/contract"
import { focusRingProps, makeThemedStyles, radius, stopPress, webCursor } from "../../theme"
import { Text } from "../../typography"
import { MediaPreview } from "../../primitives/MediaPreview"
import { EmbeddedPost } from "../EmbeddedPost"
import { LinkedEventCard, type LinkedEventCardVariant } from "../LinkedEventCard"
import { LinkedReportCard } from "../LinkedReportCard"
import { localReportThumb } from "../localReportThumbs"
import { PostMediaGrid } from "../PostMediaGrid"
import { LinkedReportPreview } from "./LinkedReportPreview"
import { LINKED_REPORT_FACE } from "./postLayout"
import type { PostFixLayout } from "../postCardModel"

export type PostAttachmentsDensity = "row" | "focal" | "reply"

const MEDIA_MAX_HEIGHT: Record<PostAttachmentsDensity, number> = { row: 360, focal: 520, reply: 240 }
const BEFORE_AFTER_ASPECT = 1
const CLEARED_ASPECT = 16 / 9

export interface PostAttachmentsProps {
  t: TFunction
  density: PostAttachmentsDensity
  media: PostDTO["media"]
  onOpenMedia: (index: number) => void
  event: LinkedEventRef | null
  report: LinkedReportRef | null
  quoted: PostRefDTO | null
  /** A resolved report's before and after photos, captioned instead of shown as a plain grid. */
  fixLayout?: PostFixLayout
  eventVariant?: LinkedEventCardVariant
  timeAgo: (iso: string) => string
  onOpenEvent: (eventId: string) => void
  onOpenReport: (reportId: string) => void
  onOpenPost: (postId: string) => void
}

function CaptionedPhoto({
  media,
  caption,
  alt,
  aspectRatio,
  onPress,
}: {
  media: PostDTO["media"][number]
  caption: string
  alt: string
  aspectRatio: number
  onPress: () => void
}) {
  const styles = useStyles()
  return (
    <Pressable
      onPress={(event) => {
        stopPress(event)
        onPress()
      }}
      accessibilityRole="imagebutton"
      accessibilityLabel={alt}
      {...focusRingProps}
      style={(state) => [styles.fixCell, webCursor(false), state.pressed ? styles.pressed : null]}
    >
      <MediaPreview
        uri={media.url}
        kind={media.kind}
        posterUri={media.thumbUrl}
        thumbUri={media.thumbUrl ?? null}
        aspectRatio={aspectRatio}
        alt={alt}
        style={styles.fixMedia}
      />
      <Text variant="footnote">{caption}</Text>
    </Pressable>
  )
}

/**
 * Everything a post carries after its words, in one order on every face: photos, then the linked report or
 * event (each in its one embedded face, the same row it has in its own lists), then a quoted post.
 */
export function PostAttachments({
  t,
  density,
  media,
  onOpenMedia,
  event,
  report,
  quoted,
  fixLayout = null,
  eventVariant = "feed",
  timeAgo,
  onOpenEvent,
  onOpenReport,
  onOpenPost,
}: PostAttachmentsProps) {
  const styles = useStyles()
  const blocks: React.ReactNode[] = []

  if (fixLayout === "before-after" && media[0] && media[1]) {
    blocks.push(
      <View key="fix" style={styles.fixRow}>
        <CaptionedPhoto
          media={media[0]}
          caption={t("post_card.media_before")}
          alt={t("post_card.media_before_a11y")}
          aspectRatio={BEFORE_AFTER_ASPECT}
          onPress={() => onOpenMedia(0)}
        />
        <CaptionedPhoto
          media={media[1]}
          caption={t("post_card.media_after")}
          alt={t("post_card.media_after_a11y")}
          aspectRatio={BEFORE_AFTER_ASPECT}
          onPress={() => onOpenMedia(1)}
        />
      </View>,
    )
  } else if (fixLayout === "cleared" && media[0]) {
    blocks.push(
      <CaptionedPhoto
        key="fix"
        media={media[0]}
        caption={t("post_card.media_cleared")}
        alt={t("post_card.media_cleared_a11y")}
        aspectRatio={CLEARED_ASPECT}
        onPress={() => onOpenMedia(0)}
      />,
    )
  } else if (media.length > 0) {
    blocks.push(
      <PostMediaGrid
        key="media"
        media={media}
        t={t}
        radius={radius.md}
        maxHeight={MEDIA_MAX_HEIGHT[density]}
        onPressItem={onOpenMedia}
      />,
    )
  }

  if (report) {
    const reportThumb = report.thumbUrl ?? localReportThumb(report.id)
    const preview = LINKED_REPORT_FACE === "preview" && media.length === 0 && density !== "reply" && reportThumb
    blocks.push(
      preview ? (
        <LinkedReportPreview
          key="report"
          report={report}
          thumbUrl={reportThumb}
          maxPhotoHeight={MEDIA_MAX_HEIGHT[density]}
          onPress={() => onOpenReport(report.id)}
        />
      ) : (
        <LinkedReportCard
          key="report"
          report={{ ...report, thumbUrl: media.length > 0 ? null : reportThumb }}
          layout="list"
          headline="title"
          onPress={() => onOpenReport(report.id)}
        />
      ),
    )
  }

  if (event) {
    blocks.push(
      <LinkedEventCard
        key="event"
        event={event}
        layout="list"
        variant={eventVariant}
        timeZone={event.timezone ?? undefined}
        onPress={() => onOpenEvent(event.id)}
      />,
    )
  }

  if (quoted) {
    blocks.push(
      <EmbeddedPost key="quote" post={quoted} t={t} timeAgo={timeAgo} onPress={() => onOpenPost(quoted.id)} />,
    )
  }

  if (blocks.length === 0) return null
  return <View style={styles.stack}>{blocks}</View>
}

const useStyles = makeThemedStyles((t) => ({
  stack: {
    gap: t.space["2"],
  },
  fixRow: {
    flexDirection: "row",
    gap: t.space["2"],
  },
  fixCell: {
    flex: 1,
    minWidth: 0,
    gap: t.space["1"],
  },
  fixMedia: {
    borderRadius: t.radius.md,
  },
  pressed: {
    opacity: 0.86,
  },
}))
