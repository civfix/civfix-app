import React, { useCallback } from "react"
import { Pressable, StyleSheet, View } from "react-native"
import type { CleanupDTO, ReportPinDTO } from "@civfix/contract"
import { eventChip } from "@civfix/contract/datetime"
import {
  focusRingProps,
  makeThemedStyles,
  useTheme,
  webCursor,
  webHover,
  webTransition,
} from "../theme"
import { Text, iconMap } from "../typography"
import { ChromeSurface } from "../surface"
import { IconButton, statusTone } from "../primitives"
import { DateTile } from "../primitives/DateBadge"
import { citizenStatusLabel } from "../primitives/reportTimelineLabels"
import { useNavStore } from "../nav"
import { useEventWhen, useLocale, useT } from "../i18n"
import { ReportMark } from "./ReportMark"
import { reportKindLabelKey } from "../report/categoryLabel"
import { useMapPreview, type MapPreview } from "./mapPreviewStore"

const PREVIEW_MEDIA = 64

export interface MapPreviewCardProps {
  preview: MapPreview
  /** Distance from the bottom edge: the card rides on the dock, where the Report button sits otherwise. */
  bottom: number
}

/**
 * The compact map's answer to a pin tap: enough to decide whether to open it (photo, title, category and
 * status, place) while the map stays in view. The whole card opens the detail; the map tap or the close
 * button dismisses it.
 */
export function MapPreviewCard({ preview, bottom }: MapPreviewCardProps) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("map-ui")
  const clear = useMapPreview((s) => s.clear)

  const open = useCallback(() => {
    clear()
    const nav = useNavStore.getState()
    if (preview.kind === "report") {
      nav.openDetail({ kind: "pin", id: preview.pin.id, lat: preview.pin.lat, lng: preview.pin.lng })
    } else {
      nav.openDetail({ kind: "cleanup", id: preview.event.id })
    }
  }, [preview, clear])

  return (
    <View style={[styles.anchor, { bottom }]} pointerEvents="box-none">
      <ChromeSurface kind="sheet" style={[styles.card, th.shadows.overlay]}>
        <Pressable
          onPress={open}
          accessibilityRole="button"
          accessibilityHint={t("preview.openHint")}
          {...focusRingProps}
          style={(state) => [
            styles.body,
            webCursor(),
            webTransition,
            webHover(state) || state.pressed ? styles.bodyPressed : null,
          ]}
        >
          {preview.kind === "report" ? <ReportPreview pin={preview.pin} /> : <EventPreview event={preview.event} />}
        </Pressable>
        <IconButton
          icon={iconMap.Close}
          glyph="md"
          accessibilityLabel={t("preview.close")}
          onPress={clear}
          color={th.colors.text2}
          style={styles.close}
        />
      </ChromeSurface>
    </View>
  )
}

function ReportPreview({ pin }: { pin: ReportPinDTO }) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("map-ui")
  const { t: tDetail } = useT("report-detail")
  const category = t(reportKindLabelKey(pin.category, pin.type))
  const title = pin.title?.trim() || t("a11y.reportPinUntitled", { category })
  const address = pin.addr?.trim()
  return (
    <>
      <ReportMark category={pin.category} thumbUrl={pin.thumbUrl} size={PREVIEW_MEDIA} />
      <View style={styles.text}>
        <Text variant="headline" numberOfLines={2}>
          {title}
        </Text>
        {/* The one report info line (DECISIONS.md): status, kind, age; a pin carries no age. */}
        <Text variant="footnote" color={th.colors.text2} numberOfLines={1}>
          <Text variant="footnoteStrong" color={statusTone(pin.status, th).fg}>
            {citizenStatusLabel(tDetail, pin.status)}
          </Text>
          {" · "}
          {category}
        </Text>
        {address ? (
          <Text variant="footnote" color={th.colors.text2} numberOfLines={1}>
            {address}
          </Text>
        ) : null}
      </View>
    </>
  )
}

function EventPreview({ event }: { event: CleanupDTO }) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("event-list")
  const { locale } = useLocale()
  const when = useEventWhen(event)
  const { day, month } = eventChip(event.scheduledAt, locale, when.timeZone)
  const address = event.address?.trim()
  return (
    <>
      <DateTile day={day} month={month} />
      <View style={styles.text}>
        <Text variant="headline" numberOfLines={2}>
          {event.title}
        </Text>
        <Text variant="footnote" color={th.colors.text2} numberOfLines={1}>
          {when.dow}, {when.timeWithZone}
          {" · "}
          {t("card.going", { count: event.going })}
        </Text>
        {address ? (
          <Text variant="footnote" color={th.colors.text2} numberOfLines={1}>
            {address}
          </Text>
        ) : null}
      </View>
    </>
  )
}

const useStyles = makeThemedStyles((t) => ({
  anchor: {
    position: "absolute",
    left: t.space["4"],
    right: t.space["4"],
  },
  card: {
    borderRadius: t.radius.lg,
    overflow: "hidden",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.chrome.sheet.border,
  },
  body: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: t.space["3"],
    padding: t.space["3"],
    paddingRight: t.space["10"],
  },
  bodyPressed: {
    backgroundColor: t.colors.fill,
  },
  text: {
    flex: 1,
    minWidth: 0,
    gap: t.space["1"],
  },
  close: {
    position: "absolute",
    top: 0,
    right: 0,
  },
}))
