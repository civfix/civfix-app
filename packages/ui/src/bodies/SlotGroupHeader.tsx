import React from "react"
import { View } from "react-native"
import { timeRangeLabel } from "@civfix/contract/datetime"
import { headingLevel, makeThemedStyles } from "../theme"
import { Text } from "../typography"
import { useLocale, useT } from "../i18n"
import { slotGroupHeaderA11yLabel } from "./rosterSlotGroups"

export interface SlotGroupHeaderProps {
  title: string
  claimed: number | null
  capacity: number | null
  startsAt: string | null
  endsAt: string | null
  timeZone: string | undefined
}

export function SlotGroupHeader({
  title,
  claimed,
  capacity,
  startsAt,
  endsAt,
  timeZone,
}: SlotGroupHeaderProps) {
  const styles = useStyles()
  const { t } = useT("event-slots")
  const { locale } = useLocale()
  const range = startsAt && endsAt ? timeRangeLabel(startsAt, endsAt, locale, timeZone) : null
  const a11yLabel = slotGroupHeaderA11yLabel(t, { title, range, claimed, capacity })
  return (
    <View
      style={styles.slotHeaderBlock}
      accessibilityRole="header"
      {...headingLevel(2)}
      {...(a11yLabel ? { accessibilityLabel: a11yLabel } : {})}
    >
      <View style={styles.slotHeader}>
        <Text variant="captionStrong" style={styles.slotHeaderTitle} numberOfLines={1}>
          {title}
        </Text>
        {claimed == null ? null : (
          <View style={styles.slotHeaderCount}>
            <Text variant="captionStrong" style={styles.slotHeaderCountText}>
              {capacity == null ? String(claimed) : `${claimed}/${capacity}`}
            </Text>
          </View>
        )}
      </View>
      {range ? (
        <Text variant="caption" style={styles.slotHeaderRange} numberOfLines={1}>
          {range}
        </Text>
      ) : null}
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  slotHeaderBlock: {
    paddingTop: t.space["4"],
    paddingBottom: t.space["2"],
  },
  slotHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
  },
  slotHeaderRange: {
    marginTop: t.space["1"],
    color: t.colors.text3,
  },
  slotHeaderTitle: {
    flexShrink: 1,
    color: t.colors.text3,
  },
  slotHeaderCount: {
    flexShrink: 0,
    paddingHorizontal: t.space["2"],
    paddingVertical: t.space.hair,
    borderRadius: t.radius.pill,
    backgroundColor: t.colors.fill,
  },
  slotHeaderCountText: {
    color: t.colors.text3,
  },
}))
