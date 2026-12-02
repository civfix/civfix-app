import { useEffect } from "react"
import { Platform, Pressable, StyleSheet, View } from "react-native"
import {
  focusRingProps,
  makeThemedStyles,
  pointerEventStyles,
  useTheme,
  webCursorPointer,
  webHover,
  webTransition,
} from "../theme"
import { Text, iconMap } from "../typography"
import { BlurSurface } from "../surface"
import { IconActionButton } from "../primitives/IconActionButton"
import { ReportMetaLine } from "../primitives/ReportMetaLine"
import { useT } from "../i18n"
import { reportKindLabelKey } from "../report/categoryLabel"
import { ReportMark } from "./ReportMark"
import { openMapPreview, useMapPreview, type MapPreview } from "./mapPreviewStore"

const PREVIEW_MEDIA = 64

export interface MapPreviewCardProps {
  preview: MapPreview
  /** Distance from the bottom edge, so the card rides just above the tab bar. */
  bottom: number
}

/**
 * The compact map's answer to a report pin tap: enough to decide whether to open it (photo, title, status
 * and kind, place) while the map stays in view. The whole card opens the detail; the close button, Escape
 * on web, or a tap on the map dismisses it.
 */
export function MapPreviewCard({ preview, bottom }: MapPreviewCardProps) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("map-ui")
  const clear = useMapPreview((s) => s.clear)
  useEscapeToClear(clear)

  const { pin } = preview
  const kind = t(reportKindLabelKey(pin.category, pin.type))
  const title = pin.title?.trim() || t("a11y.reportPinUntitled", { category: kind })
  const address = pin.addr?.trim()

  return (
    <View style={[styles.anchor, { bottom }, pointerEventStyles["box-none"]]}>
      <View style={[styles.shadow, th.shadows.s3]} accessibilityLiveRegion="polite">
        <BlurSurface kind="sheet" style={styles.card}>
          <Pressable
            onPress={openMapPreview}
            accessibilityRole="button"
            accessibilityLabel={title}
            accessibilityHint={t("preview.openHint")}
            {...focusRingProps}
            style={(state) => [
              styles.body,
              webCursorPointer,
              webTransition,
              webHover(state) || state.pressed ? styles.bodyActive : null,
            ]}
          >
            <ReportMark category={pin.category} thumbUrl={pin.thumbUrl} size={PREVIEW_MEDIA} />
            <View style={styles.text}>
              <Text variant="bodyStrong" numberOfLines={2}>
                {title}
              </Text>
              {/* A pin carries no age, so the shared info line reads status and kind. */}
              <ReportMetaLine status={pin.status} kind={kind} />
              {address ? (
                <Text
                  variant="label"
                  color={th.colors.textMuted}
                  numberOfLines={1}
                  style={styles.regular}
                >
                  {address}
                </Text>
              ) : null}
            </View>
          </Pressable>
          <IconActionButton
            icon={iconMap.Close}
            iconColor={th.colors.textMuted}
            accessibilityLabel={t("preview.close")}
            onPress={clear}
            style={styles.close}
          />
        </BlurSurface>
      </View>
    </View>
  )
}

/**
 * The compact web shell has no shell-level Escape handling, so the card listens while it is up. A handler
 * that already spent the key (a dialog over the map) wins.
 */
function useEscapeToClear(clear: () => void): void {
  useEffect(() => {
    if (Platform.OS !== "web" || typeof document === "undefined") return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return
      event.preventDefault()
      clear()
    }
    document.addEventListener("keydown", onKeyDown)
    return () => document.removeEventListener("keydown", onKeyDown)
  }, [clear])
}

const useStyles = makeThemedStyles((t) => ({
  anchor: {
    position: "absolute",
    left: t.space["4"],
    right: t.space["4"],
  },
  // The shadow sits outside the clipping card: a clipped view drops its own shadow on iOS.
  shadow: {
    borderRadius: t.radius.lg,
  },
  card: {
    borderRadius: t.radius.lg,
    overflow: "hidden",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.glass.popover.border,
  },
  body: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: t.space["3"],
    padding: t.space["3"],
    paddingRight: t.space["10"],
  },
  bodyActive: {
    backgroundColor: t.colors.bgAlt,
  },
  text: {
    flex: 1,
    minWidth: 0,
    gap: t.space["1"],
  },
  regular: {
    fontFamily: t.fontFamily.bodyRegular,
  },
  close: {
    position: "absolute",
    top: t.space["2"],
    right: t.space["2"],
  },
}))
