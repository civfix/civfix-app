import React, { useCallback, useEffect, useMemo, useState } from "react"
import { View } from "react-native"
import { makeThemedStyles, useTheme } from "../theme"
import { Text, iconMap } from "../typography"
import { Button } from "../primitives/Button"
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
      <Text variant="body" color={th.colors.text2} numberOfLines={2}>
        {display}
      </Text>

      {confirmReset ? (
        <View style={styles.confirm} accessibilityLiveRegion="polite">
          <View style={styles.confirmText}>
            <Text variant="title3">{t("dropPin.confirm.title")}</Text>
            <Text variant="footnote" color={th.colors.text2}>{t("dropPin.confirm.body")}</Text>
          </View>
          <Button variant="destructive" label={t("dropPin.confirm.discard")} onPress={onConfirmReset} />
          <Button variant="secondary" label={t("dropPin.confirm.keep")} onPress={openReportFlow} />
        </View>
      ) : (
        <Button label={t("dropPin.report.title")} icon={iconMap.Camera} onPress={onReport} />
      )}

      <Button
        variant="tertiary"
        label={t("dropPin.cancel")}
        accessibilityLabel={t("dropPin.cancelA11y")}
        onPress={onCancel}
      />
    </ScrollView>
  )
}

const useStyles = makeThemedStyles((t) => ({
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: t.space["4"],
    paddingTop: t.space["3"],
    paddingBottom: t.space["10"],
    gap: t.space["4"],
  },
  confirm: {
    gap: t.space["3"],
  },
  confirmText: {
    gap: t.space["1"],
  },
}))
