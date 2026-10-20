import React, { useCallback } from "react"
import { Pressable, StyleSheet, View } from "react-native"
import type { CleanupDTO, ReportPinDTO } from "@civfix/contract"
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
import { IconButton, ReportMetaLine } from "../primitives"
import { useNavStore } from "../nav"
import { useT } from "../i18n"
import { useCleanup } from "../data"
import { EventRowFace, useEventRole } from "../bodies/EventRow"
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
        {/* A pin carries no age, so the shared info line reads status and kind. */}
        <ReportMetaLine status={pin.status} kind={category} />
        {address ? (
          <Text variant="footnote" color={th.colors.text2} numberOfLines={1}>
            {address}
          </Text>
        ) : null}
      </View>
    </>
  )
}

/**
 * The event's own row face in the card (DECISIONS "One event face"), read from the event itself because a map
 * pin carries no viewer state: "Going · Sun 9:00 AM", then the place and distance.
 */
function EventPreview({ event: pinned }: { event: CleanupDTO }) {
  const styles = useStyles()
  const { data: live } = useCleanup(pinned.id)
  const event = live ?? pinned
  const role = useEventRole(event)
  return (
    <View style={styles.eventFace}>
      <EventRowFace event={event} role={role} showGoing />
    </View>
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
  eventFace: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
  },
  close: {
    position: "absolute",
    top: 0,
    right: 0,
  },
}))
