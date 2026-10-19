import React from "react"
import { View, Pressable } from "react-native"
import { useBottomSheetInternal, type BottomSheetBackgroundProps } from "@gorhom/bottom-sheet"
import Animated, { useAnimatedStyle, interpolate, Extrapolation, type SharedValue } from "react-native-reanimated"
import { makeThemedStyles } from "../theme"
import { useNavStore } from "../nav"
import { useT } from "../i18n"
import { SHEET_SNAP_RANGE, sheetSnapValueKey } from "./tabBarLogic"
import {
  SHEET_FLOAT_BOTTOM,
  SHEET_FLOAT_RADIUS,
  SHEET_FLOAT_SIDE,
  SHEET_HANDLE_BAR,
  SHEET_HANDLE_HEIGHT,
} from "./sheetChrome"


const ADJUST_ACTIONS = [{ name: "increment" }, { name: "decrement" }]

// Its own component so the live snap value re-renders only the handle: a new
// handleComponent identity would remount it and drop screen-reader focus mid-adjust.
export function SheetGrabHandle({
  label,
  onCycle,
  onAdjust,
}: {
  label: string
  onCycle: () => void
  onAdjust: (actionName: string) => void
}) {
  const styles = useStyles()
  const { t } = useT("nav")
  const snap = useNavStore((s) => s.snap)
  return (
    <Pressable
      onPress={onCycle}
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ ...SHEET_SNAP_RANGE, now: snap, text: t(sheetSnapValueKey(snap)) }}
      accessibilityActions={ADJUST_ACTIONS}
      onAccessibilityAction={(e) => onAdjust(e.nativeEvent.actionName)}
      style={styles.handleArea}
    >
      <View style={styles.handleBar} />
    </Pressable>
  )
}

export function makeBackground(
  animatedIndex: SharedValue<number>,
  animatedPosition: SharedValue<number>,
  screenH: number,
) {
  return function GlassBackground({ style }: BottomSheetBackgroundProps) {
    const styles = useStyles()
    // gorhom's measured container height is where the sheet bottoms in animatedPosition's space.
    // useWindowDimensions under-reports it by varying system-bar amounts on Android edge-to-edge.
    const { animatedLayoutState } = useBottomSheetInternal()
    const cardStyle = useAnimatedStyle(() => {
      const i = animatedIndex.value
      const side = interpolate(i, [0, 2], SHEET_FLOAT_SIDE, Extrapolation.CLAMP)
      const gap = interpolate(i, [0, 2], SHEET_FLOAT_BOTTOM, Extrapolation.CLAMP)
      const radius = interpolate(i, [0, 2], SHEET_FLOAT_RADIUS, Extrapolation.CLAMP)
      // rawContainerHeight is -999 until laid out, so the first frame falls back to the window height.
      const rawH = animatedLayoutState.value.rawContainerHeight
      const sheetBottom = rawH > 0 ? rawH : screenH
      const cardH = Math.max(sheetBottom - animatedPosition.value - gap, 0)
      return {
        left: side,
        right: side,
        height: cardH,
        // Rounded top only: rounding the flush bottom edge would open background slivers at the corners.
        borderTopLeftRadius: radius,
        borderTopRightRadius: radius,
        borderBottomLeftRadius: 0,
        borderBottomRightRadius: 0,
      }
    })
    return (
      <Animated.View style={[style, styles.bgRoot]}>
        <Animated.View style={[styles.cardShadow, cardStyle]} />
      </Animated.View>
    )
  }
}

const useStyles = makeThemedStyles((t) => ({
  bgRoot: {
    backgroundColor: "transparent",
    pointerEvents: "none",
  },
  // An opaque fill so the shadow casts on iOS.
  cardShadow: {
    position: "absolute",
    top: 0,
    backgroundColor: t.chrome.sheet.fill,
    ...t.shadows.overlay,
  },
  handleArea: {
    height: SHEET_HANDLE_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
    paddingTop: t.space["2"],
  },
  handleBar: {
    ...SHEET_HANDLE_BAR,
    backgroundColor: t.chrome.grabHandle,
  },
}))
