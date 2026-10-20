import React, { useLayoutEffect, useMemo, useRef, useState } from "react"
import {
  View,
  PanResponder,
  useWindowDimensions,
  type ViewStyle,
} from "react-native"
import { makeThemedStyles, space, motion, focusRingProps } from "../theme"
import { useT } from "../i18n"
import { ChromeSurface } from "../surface"
import { lerp } from "../surface/liquidGlass/liquidGlassModel"
import { useNavStore, type DetailEntry, type Snap, type View as NavView } from "../nav"
import { SearchHeader } from "./SearchHeader.web"
import { SheetHeader } from "./SheetHeader.shared"
import { useSheetContentHeight } from "./sheetContentStore"
import { isPeekIndex } from "./dragCollapse"
import { defaultRenderBody } from "./BodyRouter"
import { ScrollHostProvider, PLAIN_SCROLL_HOST } from "./ScrollHost"
import { makeKeyboardAwareScrollHost } from "./KeyboardAwareScroll"
import { cssTransition } from "./motionCss"
import { surfaceKey } from "./bodyLayout"
import {
  SHEET_SNAP_RANGE,
  compactBottomChrome,
  sheetSnapKeyOutcome,
  sheetSnapPoints,
  sheetSnapValueKey,
} from "./tabBarLogic"
import { isCoarsePointer, prefersReducedMotion } from "./webMedia"
import {
  SHEET_FLOAT_BOTTOM,
  SHEET_FLOAT_RADIUS,
  SHEET_FLOAT_SIDE,
  SHEET_HANDLE_BAR,
  SHEET_HANDLE_HEIGHT,
  SHEET_TITLE_SIDE_PAD,
  sheetHeaderPad,
} from "./sheetChrome"
import { BodyTransition } from "./BodyTransition.web"
import { useStackDirection } from "./useStackDirection"
import type { CompactShellProps } from "./CompactShell.types"

const SHEET_SCROLL_HOST = makeKeyboardAwareScrollHost(PLAIN_SCROLL_HOST, {
  onKeyboardShow: () => useNavStore.getState().setSnap(2, false),
})


const SETTLE_TRANSITION = cssTransition(
  ["height", "left", "right", "border-radius"],
  motion.sheetMove,
)

const FLING_VELOCITY = 0.5
const TAP_SLOP = 6

function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, n))
}

function WebSheetHeader({
  active,
  stack,
  view,
}: {
  active: DetailEntry | null
  stack: readonly DetailEntry[]
  view: NavView
}) {
  const setSnap = useNavStore((s) => s.setSnap)
  return (
    <SheetHeader
      view={view}
      active={active}
      stack={stack}
      SearchHeaderComponent={SearchHeader}
      onSearchFocus={() => setSnap(2, !isCoarsePointer())}
    />
  )
}

export function CompactShell({ renderBody = defaultRenderBody, closing = false, onClosed }: CompactShellProps) {
  const styles = useStyles()
  const { t: tNav } = useT("nav")
  const { height: winH } = useWindowDimensions()

  useLayoutEffect(() => {
    if (closing) onClosed?.()
  }, [closing, onClosed])

  const snap = useNavStore((s) => s.snap)
  const snapAnimated = useNavStore((s) => s.snapAnimated)
  const setSnap = useNavStore((s) => s.setSnap)
  const active = useNavStore((s) => s.active)
  const view = useNavStore((s) => s.view)
  const stack = useNavStore((s) => s.stack)
  const collapseToParent = useNavStore((s) => s.collapseToParent)

  const transitionKey = surfaceKey(view, active)
  const direction = useStackDirection(stack.length)

  const contentHeight = useSheetContentHeight((s) => s.height)
  const [headerHeight, setHeaderHeight] = useState(0)
  const fitsContent = active?.kind === "drop-pin" && contentHeight > 0 && headerHeight > 0
  const snapPx = useMemo(() => {
    const points = sheetSnapPoints(winH, space["8"])
    if (!fitsContent) return points
    // A short menu opens at its own height: the standard half detent left a blank under Cancel.
    const fit = SHEET_HANDLE_HEIGHT + headerHeight + contentHeight
    return [points[0], Math.max(points[0] + 1, Math.min(fit, points[1])), points[2]] as typeof points
  }, [winH, fitsContent, headerHeight, contentHeight])

  const [dragHeight, setDragHeight] = useState<number | null>(null)

  const snapRef = useRef<Snap>(snap)
  const snapPxRef = useRef(snapPx)
  const startHeightRef = useRef(0)
  snapRef.current = snap
  snapPxRef.current = snapPx

  const settledHeight = snapPx[snap]
  const dragging = dragHeight !== null
  const height = dragging ? dragHeight : settledHeight

  const [peek, mid, full] = snapPx
  let frac: number
  if (height <= mid) {
    frac = mid === peek ? 0 : (height - peek) / (mid - peek)
  } else {
    frac = full === mid ? 1 : 1 + (height - mid) / (full - mid)
  }
  frac = clamp(frac, 0, 2)
  const t = frac / 2
  const side = lerp(t, ...SHEET_FLOAT_SIDE)
  const bottom = lerp(t, ...SHEET_FLOAT_BOTTOM)
  const radius = lerp(t, ...SHEET_FLOAT_RADIUS)

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dy) > 4 && Math.abs(g.dy) > Math.abs(g.dx),
        onPanResponderGrant: () => {
          startHeightRef.current = snapPxRef.current[snapRef.current]
        },
        onPanResponderMove: (_e, g) => {
          const [pk, , fl] = snapPxRef.current
          setDragHeight(clamp(startHeightRef.current - g.dy, pk, fl))
        },
        onPanResponderRelease: (_e, g) => {
          const px = snapPxRef.current
          const cur = snapRef.current
          const moved = Math.abs(g.dy) + Math.abs(g.dx)
          let next: Snap
          if (moved < TAP_SLOP) {
            next = (((cur + 1) % 3) as Snap)
          } else if (g.vy < -FLING_VELOCITY) {
            next = (Math.min(cur + 1, 2) as Snap)
          } else if (g.vy > FLING_VELOCITY) {
            next = (Math.max(cur - 1, 0) as Snap)
          } else {
            const h = clamp(startHeightRef.current - g.dy, px[0], px[2])
            let best: Snap = 0
            let bestDist = Infinity
            ;([0, 1, 2] as Snap[]).forEach((i) => {
              const d = Math.abs(px[i] - h)
              if (d < bestDist) {
                bestDist = d
                best = i
              }
            })
            next = best
          }
          setDragHeight(null)
          setSnap(next)
          if (isPeekIndex(next)) collapseToParent()
        },
        onPanResponderTerminate: () => setDragHeight(null),
      }),
    [setSnap, collapseToParent],
  )

  const onHandleKeyDown = (event: { key?: string; preventDefault?: () => void }) => {
    const cur = snapRef.current
    const outcome = sheetSnapKeyOutcome(cur, event.key)
    if (!outcome.consumed) return
    event.preventDefault?.()
    if (outcome.next === null) return
    setSnap(outcome.next)
    if (isPeekIndex(outcome.next)) collapseToParent()
  }

  const settleTransition =
    dragging || !snapAnimated || prefersReducedMotion() ? "none" : SETTLE_TRANSITION
  const anchorStyle = {
    height,
    bottom: 0,
    transition: settleTransition,
  } as unknown as ViewStyle

  const cardStyle = {
    left: side,
    right: side,
    bottom,
    borderTopLeftRadius: radius,
    borderTopRightRadius: radius,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    transition: settleTransition,
  } as unknown as ViewStyle

  const headerVPad = sheetHeaderPad(snap)

  const body = useMemo(() => renderBody(active, view), [renderBody, active, view])
  const showSheetHeader = active !== null || compactBottomChrome(view) !== "docked-search"

  return (
    <View style={[styles.anchor, anchorStyle]}>
      <ChromeSurface kind="sheet" style={[styles.card, cardStyle]}>
        <View
          style={styles.handleArea}
          {...panResponder.panHandlers}
          accessibilityRole="adjustable"
          accessibilityLabel={tNav("a11y.drag_handle")}
          {...({
            "aria-valuemin": SHEET_SNAP_RANGE.min,
            "aria-valuemax": SHEET_SNAP_RANGE.max,
            "aria-valuenow": snap,
            "aria-valuetext": tNav(sheetSnapValueKey(snap)),
            "aria-orientation": "vertical",
            tabIndex: 0,
            onKeyDown: onHandleKeyDown,
          } as object)}
          {...focusRingProps}
        >
          <View style={styles.handleBar} />
        </View>
        <View style={styles.contentHost}>
          <BodyTransition transitionKey={transitionKey} direction={direction}>
            <View style={styles.transitionContent}>
              {showSheetHeader ? (
                <View
                  style={[styles.headerHost, headerVPad]}
                  onLayout={(e) => setHeaderHeight(e.nativeEvent.layout.height)}
                >
                  <WebSheetHeader active={active} stack={stack} view={view} />
                </View>
              ) : null}
              <ScrollHostProvider value={SHEET_SCROLL_HOST}>
                <View style={styles.bodyHost}>{body}</View>
              </ScrollHostProvider>
            </View>
          </BodyTransition>
        </View>
      </ChromeSurface>
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  anchor: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 60,
    pointerEvents: "box-none",
  },
  card: {
    position: "absolute",
    top: 0,
    overflow: "hidden",
    ...t.shadows.overlay,
  },
  handleArea: {
    height: SHEET_HANDLE_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
    paddingTop: t.space["2"],
    ...({ touchAction: "none", cursor: "grab", userSelect: "none" } as unknown as ViewStyle),
  },
  handleBar: {
    ...SHEET_HANDLE_BAR,
    backgroundColor: t.chrome.grabHandle,
  },
  contentHost: {
    flex: 1,
  },
  transitionContent: {
    flex: 1,
  },
  headerHost: {
    paddingHorizontal: SHEET_TITLE_SIDE_PAD,
  },
  bodyHost: {
    flex: 1,
  },
}))
