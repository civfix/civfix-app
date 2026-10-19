import React, { useCallback, useEffect, useMemo, useState } from "react"
import { View, Pressable, StyleSheet } from "react-native"
import { makeThemedStyles, useTheme, focusRingProps, MIN_TOUCH_TARGET } from "../theme"
import { Text, Icon, iconMap } from "../typography"
import { useReverseLabel, reverseLabelText } from "../data"
import { useNavStore } from "../nav"
import { useScrollHost } from "../shell/ScrollHost"
import { useT } from "../i18n"
import { useDraftReportStore } from "../report/draftStore"
import { useDroppedPin } from "../map/droppedPinStore"
import { armDropPinCleanup } from "../map/dropPinFlow"
import { planDropPinReportSeed } from "./cleanupDraftExit"
import { openReportFlow } from "./composerCreateFlow"

export interface DropPinBodyProps {
  lat: number | null
  lng: number | null
}

function ActionCard({
  icon,
  tone,
  title,
  sub,
  onPress,
}: {
  icon: React.ComponentProps<typeof Icon>["icon"]
  tone: string
  title: string
  sub: string
  onPress: () => void
}) {
  const styles = useStyles()
  const th = useTheme()
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      {...focusRingProps}
      style={({ pressed }) => [styles.card, pressed ? styles.pressed : null]}
    >
      <View style={[styles.cardIcon, { backgroundColor: th.colors.surface }]}>
        <Icon icon={icon} size="md" color={tone} />
      </View>
      <View style={styles.cardMeta}>
        <Text variant="headline" style={styles.cardTitle}>{title}</Text>
        <Text variant="caption" style={styles.cardSub}>{sub}</Text>
      </View>
      <Icon icon={iconMap.ChevronRight} size="md" color={th.colors.text3} />
    </Pressable>
  )
}

export function DropPinBody({ lat, lng }: DropPinBodyProps) {
  const { ScrollView } = useScrollHost()
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("map-ui")

  const point = useMemo(() => (lat != null && lng != null ? { lat, lng } : null), [lat, lng])
  const label = useReverseLabel(point)
  const display = point ? reverseLabelText(label.data, point) : ""

  const [confirmReset, setConfirmReset] = useState(false)

  useEffect(() => {
    if (lat != null && lng != null) useDroppedPin.getState().drop(lat, lng)
    armDropPinCleanup()
  }, [lat, lng])

  const seedReport = useCallback((p: { lat: number; lng: number }) => {
    useDraftReportStore.getState().setPrefilledLocation(p.lat, p.lng)
    openReportFlow()
  }, [])

  const onReport = useCallback(() => {
    if (!point) return
    const plan = planDropPinReportSeed(useDraftReportStore.getState().draft, point)
    if (plan === "confirm-reset") {
      setConfirmReset(true)
      return
    }
    seedReport(point)
  }, [point, seedReport])

  const onConfirmReset = useCallback(() => {
    if (!point) return
    setConfirmReset(false)
    useDraftReportStore.getState().reset()
    seedReport(point)
  }, [point, seedReport])

  const onCancel = useCallback(() => {
    const nav = useNavStore.getState()
    nav.back()
    if (nav.mode === "compact" && useNavStore.getState().stack.length === 0) nav.setSnap(0)
  }, [])

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.locationRow}>
        <Icon icon={iconMap.MapPin} size="sm" color={th.colors.action} />
        <Text variant="headline" style={styles.locationText} numberOfLines={2}>
          {display}
        </Text>
      </View>

      {confirmReset ? (
        <View style={styles.confirm}>
          <Text variant="headline" style={styles.confirmTitle}>{t("dropPin.confirm.title")}</Text>
          <Text variant="footnote" style={styles.confirmBody}>{t("dropPin.confirm.body")}</Text>
          <View style={styles.confirmActions}>
            <Pressable
              onPress={() => setConfirmReset(false)}
              accessibilityRole="button"
              accessibilityLabel={t("dropPin.confirm.keep")}
              {...focusRingProps}
              style={({ pressed }) => [styles.confirmKeep, pressed ? styles.pressed : null]}
            >
              <Text variant="headline" style={styles.confirmKeepText}>{t("dropPin.confirm.keep")}</Text>
            </Pressable>
            <Pressable
              onPress={onConfirmReset}
              accessibilityRole="button"
              accessibilityLabel={t("dropPin.confirm.discard")}
              {...focusRingProps}
              style={({ pressed }) => [styles.confirmDiscard, pressed ? styles.pressed : null]}
            >
              <Text variant="headline" style={styles.confirmDiscardText}>{t("dropPin.confirm.discard")}</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <ActionCard
          icon={iconMap.Camera}
          title={t("dropPin.report.title")}
          sub={t("dropPin.report.sub")}
          onPress={onReport}
          tone={th.colors.action}
        />
      )}

      <Pressable
        onPress={onCancel}
        accessibilityRole="button"
        accessibilityLabel={t("dropPin.cancelA11y")}
        {...focusRingProps}
        style={({ pressed }) => [styles.cancel, pressed ? styles.pressed : null]}
      >
        <Text variant="headline" style={styles.cancelText}>{t("dropPin.cancel")}</Text>
      </Pressable>
    </ScrollView>
  )
}

const useStyles = makeThemedStyles((t) => ({
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: t.space["4"],
    paddingTop: t.space["2"],
    paddingBottom: t.space["10"],
    gap: t.space["3"],
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
    backgroundColor: t.colors.surface,
    borderRadius: t.radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.separator,
    paddingHorizontal: t.space["3"],
    paddingVertical: t.space["3"],
  },
  locationText: {
    flex: 1,
    color: t.colors.text,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
    backgroundColor: t.colors.surface,
    borderRadius: t.radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.separator,
    paddingHorizontal: t.space["4"],
    paddingVertical: t.space["4"],
  },
  cardIcon: {
    width: 38,
    height: 38,
    flexShrink: 0,
    borderRadius: t.radius.md,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.separator,
  },
  cardMeta: {
    flex: 1,
    gap: t.space.hair,
  },
  cardTitle: {
    color: t.colors.text,
  },
  cardSub: {
    color: t.colors.text3,
  },
  confirm: {
    gap: t.space["2"],
    backgroundColor: t.colors.surface,
    borderRadius: t.radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.outline,
    paddingHorizontal: t.space["4"],
    paddingVertical: t.space["4"],
  },
  confirmTitle: {
    color: t.colors.text,
  },
  confirmBody: {
    color: t.colors.text2,
  },
  confirmActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
    marginTop: t.space["1"],
  },
  confirmKeep: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    height: MIN_TOUCH_TARGET,
    borderRadius: t.radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.separator,
  },
  confirmKeepText: {
    color: t.colors.text2,
  },
  confirmDiscard: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    height: MIN_TOUCH_TARGET,
    borderRadius: t.radius.pill,
    backgroundColor: t.colors.action,
  },
  confirmDiscardText: {
    color: t.colors.onAction,
  },
  cancel: {
    alignItems: "center",
    justifyContent: "center",
    height: MIN_TOUCH_TARGET,
  },
  cancelText: {
    color: t.colors.text2,
  },
  pressed: {
    opacity: 0.9,
  },
}))
