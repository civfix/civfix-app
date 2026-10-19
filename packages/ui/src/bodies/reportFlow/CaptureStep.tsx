import React, { useCallback, useRef, useState } from "react"
import { View, Pressable, ScrollView } from "react-native"
import { MAX_REPORT_MEDIA } from "@civfix/contract"
import { makeThemedStyles, useTheme, focusRingProps, webCursor, type LayoutMode } from "../../theme"
import { Text, Icon, iconMap, type LucideIcon } from "../../typography"
import { Button, MediaPreview } from "../../primitives"
import { useCamera } from "../../capabilities"
import type { CapturedMedia } from "../../capabilities"
import { useDraftReportStore, captureSeedsNewReport } from "../../report/draftStore"
import {
  useCaptureDropTarget,
  captureDropTargetStyle,
  captureDropActiveStyleFor,
  type DroppedItem,
} from "../../report/captureDropTarget"
import { useT } from "../../i18n"

type CaptureSource = "capture" | "library"

const PHOTO_TILE = 80

function useCaptureLand() {
  const { t } = useT("report-wizard")
  const camera = useCamera()
  const startFromCapture = useDraftReportStore((s) => s.startFromCapture)
  const addCapture = useDraftReportStore((s) => s.addCapture)
  const [busy, setBusy] = useState(false)
  const busyRef = useRef(false)
  const [error, setError] = useState<string | null>(null)

  const land = useCallback(
    async (produce: () => Promise<CapturedMedia | null>) => {
      if (busyRef.current) return
      busyRef.current = true
      setBusy(true)
      setError(null)
      try {
        const captured = await produce()
        if (!captured) return
        if (await camera.exceedsVideoLimits?.(captured)) {
          setError(t("common:media.video_limits"))
          return
        }
        if (captureSeedsNewReport(useDraftReportStore.getState().draft)) startFromCapture(captured)
        else addCapture(captured)
      } catch {
        setError(t("capture.camera_error"))
      } finally {
        busyRef.current = false
        setBusy(false)
      }
    },
    [camera, startFromCapture, addCapture, t],
  )

  const run = useCallback(
    (kind: CaptureSource) => {
      void land(
        kind === "capture" ? () => camera.capture({ orientation: "portrait" }) : () => camera.pickFromLibrary(),
      )
    },
    [camera, land],
  )

  const acceptFile = camera.acceptFile
  const onDropFiles = useCallback(
    (items: readonly DroppedItem[]) => {
      const first = items[0]
      if (first === undefined || !acceptFile) return
      void land(() => acceptFile(first))
    },
    [acceptFile, land],
  )

  return { busy, error, run, onDropFiles, canAcceptFiles: acceptFile != null }
}

/**
 * The empty report: what the reporter needs to start and nothing else. The two actions sit at the bottom,
 * where a thumb reaches them; on a wide screen the panel is also where a dragged photo lands.
 */
export function CaptureStart({ mode }: { mode: LayoutMode }) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("report-wizard")
  const { busy, error, run, onDropFiles, canAcceptFiles } = useCaptureLand()
  const drop = useCaptureDropTarget(mode === "expanded" && canAcceptFiles, onDropFiles)

  return (
    <View style={styles.start}>
      <View
        ref={drop.ref}
        style={[
          mode === "expanded" ? styles.panel : styles.intro,
          drop.active ? captureDropTargetStyle : null,
          drop.dragging ? captureDropActiveStyleFor(th) : null,
        ]}
      >
        <Icon icon={iconMap.Camera} size="lg" color={th.colors.text2} />
        <Text variant="title3" style={styles.panelTitle}>{t("capture.start_title")}</Text>
        <Text variant="footnote" color={th.colors.text2}>{t("capture.start_body")}</Text>
        {drop.active ? (
          <Text variant="footnote" color={th.colors.text3}>{t("capture.drag_hint")}</Text>
        ) : null}
      </View>
      <View style={styles.actions}>
        {error ? (
          <Text variant="footnote" color={th.colors.danger} accessibilityRole="alert">{error}</Text>
        ) : null}
        <Button label={t("capture.take")} icon={iconMap.Camera} onPress={() => run("capture")} loading={busy} />
        <Button
          label={t("capture.choose_library")}
          icon={iconMap.Image}
          variant="secondary"
          onPress={() => run("library")}
          disabled={busy}
        />
        <Text variant="caption" color={th.colors.text3} style={styles.privacy}>{t("capture.privacy")}</Text>
      </View>
    </View>
  )
}

function AddTile({ icon, label, a11y, disabled, onPress }: { icon: LucideIcon; label: string; a11y: string; disabled: boolean; onPress: () => void }) {
  const styles = useStyles()
  const th = useTheme()
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      {...focusRingProps}
      style={({ pressed }) => [styles.tile, styles.addTile, webCursor(disabled), pressed ? styles.addTilePressed : null]}
    >
      <Icon icon={icon} size="md" color={disabled ? th.colors.text3 : th.colors.text} />
      <Text variant="captionStrong" color={disabled ? th.colors.text3 : th.colors.text}>{label}</Text>
    </Pressable>
  )
}

/** The photos of a report being composed, with the two ways to add one more at the end of the row. */
export function PhotoStrip() {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("report-wizard")
  const media = useDraftReportStore((s) => s.draft.media)
  const removeMedia = useDraftReportStore((s) => s.removeMedia)
  const { busy, error, run } = useCaptureLand()
  const atCap = media.length >= MAX_REPORT_MEDIA

  return (
    <View style={styles.stripBlock}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.strip}>
        {media.map((m) => (
          <View key={m.id} style={styles.tile}>
            <MediaPreview uri={m.uri} kind={m.kind} aspectRatio={1} style={styles.thumb} />
            <Pressable
              onPress={() => removeMedia(m.id)}
              accessibilityRole="button"
              accessibilityLabel={t("capture.remove_item_a11y")}
              {...focusRingProps}
              style={styles.removeHit}
            >
              <View style={styles.removeDisc}>
                <Icon icon={iconMap.Close} size="sm" color={th.colors.onMedia} />
              </View>
            </Pressable>
          </View>
        ))}
        {atCap ? null : (
          <>
            <AddTile
              icon={iconMap.Camera}
              label={t("capture.camera")}
              a11y={t("capture.add_camera_a11y")}
              disabled={busy}
              onPress={() => run("capture")}
            />
            <AddTile
              icon={iconMap.Image}
              label={t("capture.library")}
              a11y={t("capture.add_library_a11y")}
              disabled={busy}
              onPress={() => run("library")}
            />
          </>
        )}
      </ScrollView>
      {atCap ? (
        <Text variant="footnote" color={th.colors.text2}>{t("capture.hint_at_cap", { max: MAX_REPORT_MEDIA })}</Text>
      ) : null}
      {error ? (
        <Text variant="footnote" color={th.colors.danger} accessibilityRole="alert">{error}</Text>
      ) : null}
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  start: {
    flex: 1,
    justifyContent: "space-between",
    gap: t.space["4"],
  },
  intro: {
    gap: t.space["2"],
  },
  panel: {
    flex: 1,
    minHeight: 200,
    maxHeight: 420,
    justifyContent: "flex-end",
    gap: t.space["2"],
    padding: t.space["5"],
    borderRadius: t.radius.lg,
    backgroundColor: t.colors.fill,
  },
  panelTitle: {
    marginTop: t.space["2"],
  },
  actions: {
    gap: t.space["3"],
  },
  privacy: {
    textAlign: "center",
  },
  stripBlock: {
    gap: t.space["2"],
  },
  strip: {
    flexDirection: "row",
    gap: t.space["2"],
  },
  tile: {
    width: PHOTO_TILE,
    height: PHOTO_TILE,
    borderRadius: t.radius.md,
    overflow: "hidden",
  },
  thumb: {
    width: PHOTO_TILE,
    height: PHOTO_TILE,
    borderRadius: t.radius.md,
  },
  addTile: {
    alignItems: "center",
    justifyContent: "center",
    gap: t.space["1"],
    backgroundColor: t.colors.fill,
  },
  addTilePressed: {
    backgroundColor: t.colors.fillPressed,
  },
  removeHit: {
    position: "absolute",
    top: 0,
    right: 0,
    width: 44,
    height: 44,
    alignItems: "flex-end",
    padding: t.space["1"],
  },
  removeDisc: {
    width: 24,
    height: 24,
    borderRadius: t.radius.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: t.colors.overlayOnMedia,
  },
}))
