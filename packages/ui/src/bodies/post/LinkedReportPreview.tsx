import React from "react"
import { Pressable, StyleSheet, View } from "react-native"
import type { LinkedReportRef } from "@civfix/contract"
import { focusRingProps, makeThemedStyles, stopPress, webCursor, webHover, webTransition } from "../../theme"
import { Text } from "../../typography"
import { useT } from "../../i18n"
import { MediaPreview } from "../../primitives/MediaPreview"
import { ReportMetaLine } from "../../primitives/ReportMetaLine"
import { reportKindLabelKey } from "../../report/categoryLabel"

const PHOTO_ASPECT = 4 / 3

export interface LinkedReportPreviewProps {
  report: LinkedReportRef
  thumbUrl: string
  maxPhotoHeight: number
  onPress: () => void
}

/**
 * A report's Preview face inside a post that has no photos of its own: the report's photo at the post's media
 * width, then its title, the one info line and the place. In a neighborhood feed the photo of the problem is
 * the evidence, so it is not shrunk to a thumbnail when nothing else on the post shows it.
 */
export function LinkedReportPreview({ report, thumbUrl, maxPhotoHeight, onPress }: LinkedReportPreviewProps) {
  const styles = useStyles()
  const { t } = useT("report-linked")
  const kind = t(reportKindLabelKey(report.category, report.type))
  const title = report.title?.trim() || kind
  const place = report.addr?.trim() || null
  return (
    <Pressable
      onPress={(event) => {
        stopPress(event)
        onPress()
      }}
      accessibilityRole="link"
      accessibilityLabel={t("card.a11yLabel", { title, category: kind })}
      {...focusRingProps}
      style={(state) => [
        styles.card,
        webTransition,
        webCursor(false),
        webHover(state) ? styles.cardHovered : null,
        state.pressed ? styles.pressed : null,
      ]}
    >
      <View style={[styles.photo, { maxHeight: maxPhotoHeight }]}>
        <MediaPreview uri={thumbUrl} kind="image" thumbUri={thumbUrl} aspectRatio={PHOTO_ASPECT} alt={title} />
      </View>
      <View style={styles.text}>
        <Text variant="headline" numberOfLines={2}>
          {title}
        </Text>
        <ReportMetaLine status={report.status} kind={kind} />
        {place ? (
          <Text variant="footnote" numberOfLines={1}>
            {place}
          </Text>
        ) : null}
      </View>
    </Pressable>
  )
}

const useStyles = makeThemedStyles((t) => ({
  card: {
    overflow: "hidden",
    borderRadius: t.radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.separator,
    backgroundColor: t.colors.surface,
  },
  cardHovered: {
    borderColor: t.colors.outline,
  },
  pressed: {
    opacity: 0.86,
  },
  photo: {
    width: "100%",
    overflow: "hidden",
  },
  text: {
    gap: t.space.hair,
    paddingHorizontal: t.space["3"],
    paddingVertical: t.space["3"],
  },
}))
