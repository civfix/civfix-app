import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"
import { View, Pressable, StyleSheet, Animated, Easing } from "react-native"
import { motion, focusRingProps, makeThemedStyles, useTheme, MIN_TOUCH_TARGET } from "../theme"
import { useReducedMotion } from "../theme/useReducedMotion"
import { Icon, Text, iconMap } from "../typography"
import { useT } from "../i18n"
import { ChromeSurface } from "../surface"
import { EventPin, TeardropPin } from "./pins"
import { useReportFilterStore, FILTER_CATEGORIES } from "./filterStore"
import { reportKindLabelKey } from "../report/categoryLabel"

const LAYERS_POPOVER_ANIM_MS = motion.fadeUp.duration
/** Unmounts the card anyway if its exit never reports finished, a little after the animation would. */
const POPOVER_UNMOUNT_SLACK_MS = 40
const POPOVER_WIDTH = 264
/** The legend pin: the map's own marker at a row's glyph size. */
const LEGEND_PIN = 20
const CHECK_SLOT = 20
/** A hidden layer's pin stays recognisable but clearly not on the map. */
const OFF_OPACITY = 0.35

export interface LayersPopoverPresence {
  mounted: boolean
  isClosing: boolean
  onClosed: () => void
}

/** Keeps the card mounted after `open` turns false, for exactly its exit animation. */
export function useLayersPopoverPresence(open: boolean): LayersPopoverPresence {
  const [isClosing, setIsClosing] = useState(false)
  const prevOpenRef = useRef(open)
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    const wasOpen = prevOpenRef.current
    prevOpenRef.current = open
    if (wasOpen && !open) {
      setIsClosing(true)
      if (closeTimer.current) clearTimeout(closeTimer.current)
      closeTimer.current = setTimeout(() => {
        setIsClosing(false)
      }, LAYERS_POPOVER_ANIM_MS + POPOVER_UNMOUNT_SLACK_MS)
    } else if (!wasOpen && open) {
      if (closeTimer.current) {
        clearTimeout(closeTimer.current)
        closeTimer.current = null
      }
      setIsClosing(false)
    }
  }, [open])

  useEffect(
    () => () => {
      if (closeTimer.current) clearTimeout(closeTimer.current)
    },
    [],
  )

  const onClosed = useCallback(() => {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current)
      closeTimer.current = null
    }
    setIsClosing(false)
  }, [])

  return { mounted: open || isClosing, isClosing, onClosed }
}

export interface LayersPopoverProps {
  /** The parent keeps the card mounted while this is true, until `onClosed` fires. */
  isClosing?: boolean
  onClosed?: () => void
}

export function LayersPopover({ isClosing = false, onClosed }: LayersPopoverProps) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("map-ui")
  const enabled = useReportFilterStore((s) => s.enabled)
  const eventsEnabled = useReportFilterStore((s) => s.eventsEnabled)
  const toggle = useReportFilterStore((s) => s.toggle)
  const toggleEvents = useReportFilterStore((s) => s.toggleEvents)
  const showAll = useReportFilterStore((s) => s.showAll)
  const hideAll = useReportFilterStore((s) => s.hideAll)

  // Core RN `Animated`, not reanimated, so the same animation runs on react-native-web, where the native
  // driver is a no-op. The card never unmounts during the exit, so a re-open mid-exit reuses the value.
  const progress = useRef(new Animated.Value(0)).current
  const onClosedRef = useRef(onClosed)
  useLayoutEffect(() => {
    onClosedRef.current = onClosed
  })
  // A rapid toggle must stop the previous timing, or two race on the same Animated.Value and the card jumps.
  const animRef = useRef<Animated.CompositeAnimation | null>(null)
  const reducedMotion = useReducedMotion() === true

  useEffect(() => {
    animRef.current?.stop()
    if (reducedMotion) {
      animRef.current = null
      progress.setValue(isClosing ? 0 : 1)
      if (isClosing) onClosedRef.current?.()
      return
    }
    const anim = Animated.timing(progress, {
      toValue: isClosing ? 0 : 1,
      duration: LAYERS_POPOVER_ANIM_MS,
      easing: Easing.bezier(...motion.fadeUp.easing),
      useNativeDriver: false,
    })
    animRef.current = anim
    anim.start(({ finished }) => {
      if (finished && isClosing) onClosedRef.current?.()
    })
    return () => anim.stop()
  }, [isClosing, reducedMotion, progress])

  const cardTransform = [
    {
      translateY: progress.interpolate({
        inputRange: [0, 1],
        outputRange: [motion.fadeUp.distance, 0],
      }),
    },
    { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [motion.fadeUp.scaleFrom, 1] }) },
  ]
  const counts = useReportFilterStore((s) => s.counts)
  const eventCount = useReportFilterStore((s) => s.eventCount)
  const allOn = eventsEnabled && FILTER_CATEGORIES.every((c) => enabled.has(c))

  return (
    <Animated.View style={[styles.animWrap, { opacity: progress, transform: cardTransform }]}>
      <ChromeSurface kind="popover" style={[styles.card, th.shadows.overlay]}>
        <View style={styles.head}>
          <Text variant="footnoteStrong" color={th.colors.text2} style={styles.headTitle} accessibilityRole="header">
            {t("layers.title")}
          </Text>
          <Pressable
            onPress={allOn ? hideAll : showAll}
            accessibilityRole="button"
            accessibilityLabel={allOn ? t("layers.hideAllA11y") : t("layers.showAllA11y")}
            hitSlop={8}
            {...focusRingProps}
            style={({ pressed }) => [styles.headAction, pressed ? styles.rowPressed : null]}
          >
            <Text variant="footnoteStrong" color={th.colors.text}>
              {allOn ? t("layers.hideAll") : t("layers.showAll")}
            </Text>
          </Pressable>
        </View>

        {/* One control idiom for every layer: the pin you see on the map, its name, how many are in view,
            and a checkbox. The rows double as the legend, so the pin is the only colour here. */}
        <LayerRow
          label={t("layers.events")}
          a11yLabel={t("layers.eventsA11y")}
          checked={eventsEnabled}
          onPress={toggleEvents}
          count={eventCount ?? undefined}
          pin={<EventPin size={LEGEND_PIN} />}
        />
        {FILTER_CATEGORIES.map((cat) => {
          const label = t(reportKindLabelKey(cat))
          // Once counts exist, a category with nothing in view says 0 rather than leaving a gap.
          const count = counts ? (counts[cat] ?? 0) : undefined
          return (
            <LayerRow
              key={cat}
              label={label}
              a11yLabel={t("layers.categoryPinsA11y", { category: label })}
              checked={enabled.has(cat)}
              onPress={() => toggle(cat)}
              count={count}
              pin={<TeardropPin category={cat} size={LEGEND_PIN} />}
            />
          )
        })}
      </ChromeSurface>
    </Animated.View>
  )
}

function LayerRow({
  label,
  a11yLabel,
  checked,
  onPress,
  count,
  pin,
}: {
  label: string
  a11yLabel: string
  checked: boolean
  onPress: () => void
  count?: number
  pin: React.ReactNode
}) {
  const styles = useStyles()
  const th = useTheme()
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={a11yLabel}
      {...focusRingProps}
      style={({ pressed }) => [styles.row, pressed ? styles.rowPressed : null]}
    >
      <View style={[styles.pin, checked ? null : styles.off]}>{pin}</View>
      <Text
        variant="body"
        color={checked ? th.colors.text : th.colors.text3}
        style={styles.label}
        numberOfLines={1}
      >
        {label}
      </Text>
      {count !== undefined ? (
        <Text variant="footnote" color={count === 0 ? th.colors.text3 : th.colors.text2} numeric>
          {count}
        </Text>
      ) : null}
      {/* A check, not a box: seven ink squares made the legend the loudest thing over the map. A hidden
          layer reads as hidden by its dimmed pin and label, so "off" needs no mark of its own. */}
      <View style={styles.check}>
        {checked ? <Icon icon={iconMap.Check} size="md" color={th.colors.text} /> : null}
      </View>
    </Pressable>
  )
}

const useStyles = makeThemedStyles((t) => ({
  animWrap: {
    width: POPOVER_WIDTH,
  },
  card: {
    width: POPOVER_WIDTH,
    borderRadius: t.radius.lg,
    paddingVertical: t.space["2"],
    overflow: "hidden",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.chrome.popover.border,
  },
  head: {
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: t.space["4"],
    paddingRight: t.space["2"],
    minHeight: MIN_TOUCH_TARGET,
  },
  headTitle: {
    flex: 1,
  },
  headAction: {
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: t.space["2"],
    justifyContent: "center",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
    paddingHorizontal: t.space["4"],
    minHeight: MIN_TOUCH_TARGET,
  },
  rowPressed: {
    backgroundColor: t.colors.fill,
  },
  pin: {
    width: LEGEND_PIN,
    alignItems: "center",
  },
  label: {
    flex: 1,
  },
  off: {
    opacity: OFF_OPACITY,
  },
  check: {
    width: CHECK_SLOT,
    alignItems: "center",
  },
}))
