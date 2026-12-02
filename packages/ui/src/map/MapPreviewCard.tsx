import { useCallback, useEffect, useRef, type RefObject } from "react"
import { Platform, Pressable, StyleSheet, View, type ViewInstance } from "react-native"
import {
  focusRingProps,
  makeThemedStyles,
  pointerEventStyles,
  space,
  useTheme,
  webCursorPointer,
  webHover,
  webTransition,
} from "../theme"
import { Text, iconMap } from "../typography"
import { BlurSurface } from "../surface"
import { IconActionButton } from "../primitives/IconActionButton"
import { ReportMetaLine } from "../primitives/ReportMetaLine"
import { announce } from "../announce"
import { useT } from "../i18n"
import { reportKindLabelKey } from "../report/categoryLabel"
import { useReportA11yLabel } from "../report/reportA11yLabel"
import { webModalOpen } from "../shell/webModal"
import { ReportMark } from "./ReportMark"
import { openMapPreview, useMapPreview, type MapPreview } from "./mapPreviewStore"

const PREVIEW_MEDIA = space["16"]

export interface MapPreviewCardProps {
  preview: MapPreview
  bottom: number
}

/**
 * The compact map's answer to a report pin tap: enough to decide whether to open it (photo, title, status
 * and kind, place) while the map stays in view. The whole card opens the detail; the close button, Escape
 * on web, Android's Back, or a tap on the map dismisses it.
 */
export function MapPreviewCard({ preview, bottom }: MapPreviewCardProps) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("map-ui")
  const reportLabel = useReportA11yLabel()
  const clear = useMapPreview((s) => s.clear)
  const cardRef = useRef<ViewInstance>(null)
  const focusedForRef = useRef<string | null>(null)
  useEscapeToClear(clear)

  const { pin } = preview
  const kind = t(reportKindLabelKey(pin.category, pin.type))
  const title = pin.title?.trim() || t("a11y.reportPinUntitled", { category: kind })
  const address = pin.addr?.trim()
  const label = reportLabel({ title, status: pin.status, kind, place: address })

  const keepFocusOffMap = useKeyboardFocusHandoff(pin.id, cardRef, focusedForRef)
  useAnnounceOpened(pin.id, t("preview.announce", { report: label }), focusedForRef)

  const open = () => {
    keepFocusOffMap()
    openMapPreview()
  }

  return (
    <View style={[styles.anchor, { bottom }, pointerEventStyles["box-none"]]}>
      <View style={[styles.shadow, th.shadows.s3]}>
        <BlurSurface kind="sheet" style={styles.card}>
          <Pressable
            ref={cardRef}
            onPress={open}
            accessibilityRole="button"
            accessibilityLabel={label}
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
 * Once per previewed report, not on every refetch of the same pin: a status that moves while the card is up
 * redraws it without repeating the whole announcement. A card that took focus is already read out by the
 * screen reader, so announcing it too would read it twice.
 */
function useAnnounceOpened(
  pinId: string,
  message: string,
  focusedForRef: RefObject<string | null>,
): void {
  const announcedFor = useRef<string | null>(null)
  useEffect(() => {
    if (announcedFor.current === pinId) return
    announcedFor.current = pinId
    if (focusedForRef.current === pinId) return
    announce(message)
  }, [pinId, message, focusedForRef])
}

/**
 * A keyboard user who opened the preview from a marker lands on the card, so Enter opens the report and
 * Tab does not have to cross the whole map to reach it. Dismissing the card hands focus back to that
 * marker; opening the report leaves focus to the detail, which covers the map. A pointer tap leaves focus
 * alone.
 */
function useKeyboardFocusHandoff(
  pinId: string,
  cardRef: RefObject<ViewInstance | null>,
  focusedForRef: RefObject<string | null>,
): () => void {
  const keepRef = useRef<(() => void) | null>(null)
  useEffect(() => {
    if (Platform.OS !== "web" || typeof document === "undefined") return
    const opener = document.activeElement
    const card = cardRef.current
    if (!card || !(opener instanceof HTMLElement) || !opener.matches(":focus-visible")) return
    card.focus()
    focusedForRef.current = pinId
    let restore = true
    keepRef.current = () => {
      restore = false
    }
    return () => {
      if (!restore) return
      const lost = document.activeElement === null || document.activeElement === document.body
      if (lost && opener.isConnected) opener.focus()
    }
  }, [pinId, cardRef, focusedForRef])
  return useCallback(() => keepRef.current?.(), [])
}

/**
 * The compact shell has no Escape handling of its own (the expanded shell's `useShellKeys` is not mounted
 * here), so the card listens while it is up. It sits under every modal: the auth dialog listens on `window`,
 * after this `document` listener, so the card stands down whenever a modal is open rather than relying on
 * the key being spent first.
 */
function useEscapeToClear(clear: () => void): void {
  useEffect(() => {
    if (Platform.OS !== "web" || typeof document === "undefined") return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented || webModalOpen()) return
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
