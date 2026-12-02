import React, { useCallback } from "react"
import { View, Pressable, StyleSheet } from "react-native"
import type { ReportCategory, ReportStatus, ReportType } from "@civfix/contract"
import { makeThemedStyles, focusRingProps, webHover, webTransition } from "../theme"
import { Text } from "../typography"
import { ReportMetaLine } from "../primitives"
import { ReportMark } from "../map/ReportMark"
import { useNavStore } from "../nav"
import { useT } from "../i18n"
import { reportKindLabelKey } from "../report/categoryLabel"
import { useReportA11yLabel } from "../report/reportA11yLabel"
import { useListCardStyles } from "./listCard"

export interface ReportRowViewProps {
  id: string
  category: ReportCategory
  type?: ReportType | null | undefined
  status: ReportStatus
  title: string
  lat: number
  lng: number
  thumbUrl?: string | null | undefined
  subtitle?: string | null | undefined
  distance?: string | null | undefined
  when?: string | null | undefined
  divider?: boolean | undefined
  frame?: "card" | "row" | undefined
  onPress?: () => void
}

/**
 * The one report face every report list draws: the photo or map pin mark, a title of up to two lines, the
 * shared info line (status pill, kind, age), then the place. The pill sits under the title, not beside it,
 * so a long title keeps its width.
 */
export const ReportRowView = React.memo(function ReportRowView({
  id,
  category,
  type,
  status,
  title,
  lat,
  lng,
  thumbUrl,
  subtitle,
  distance,
  when,
  divider = true,
  frame = "card",
  onPress,
}: ReportRowViewProps) {
  const styles = useStyles()
  const cardStyles = useListCardStyles()
  const { t } = useT("report-row")
  const a11yLabel = useReportA11yLabel()
  const kind = t(reportKindLabelKey(category, type))
  const isCard = frame === "card"
  const pushDetail = useCallback(() => {
    useNavStore.getState().push({ kind: "pin", id, lat, lng })
  }, [id, lat, lng])

  return (
    <Pressable
      onPress={onPress ?? pushDetail}
      accessibilityRole="button"
      accessibilityLabel={a11yLabel({ title, status, kind, place: subtitle })}
      {...focusRingProps}
      style={(state) => [
        styles.row,
        isCard
          ? [cardStyles.card, divider ? cardStyles.gap : null]
          : divider
            ? styles.divider
            : null,
        webTransition,
        webHover(state) || state.pressed ? (isCard ? cardStyles.active : styles.active) : null,
      ]}
    >
      <ReportMark category={category} thumbUrl={thumbUrl} />
      <View style={styles.meta}>
        <Text variant="bodyStrong" numberOfLines={2}>
          {title}
        </Text>
        <ReportMetaLine status={status} kind={kind} when={when} />
        {subtitle || distance ? (
          <View style={styles.placeLine}>
            {subtitle ? (
              <Text variant="label" numberOfLines={1} style={[styles.place, styles.placeShrink]}>
                {subtitle}
              </Text>
            ) : null}
            {distance ? (
              <Text variant="label" numberOfLines={1} style={[styles.place, styles.distance]}>
                {subtitle ? `\u00a0· ${distance}` : distance}
              </Text>
            ) : null}
          </View>
        ) : null}
      </View>
    </Pressable>
  )
})

const useStyles = makeThemedStyles((t) => ({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
    minHeight: t.space["16"],
    paddingVertical: t.space["3"],
  },
  divider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: t.colors.border,
  },
  active: {
    backgroundColor: t.colors.bgAlt,
  },
  meta: {
    flex: 1,
    minWidth: 0,
    gap: t.space["1"],
  },
  place: {
    fontFamily: t.fontFamily.bodyRegular,
    color: t.colors.textMuted,
  },
  placeLine: {
    flexDirection: "row",
    minWidth: 0,
  },
  placeShrink: {
    flexShrink: 1,
    minWidth: 0,
  },
  distance: {
    flexShrink: 0,
    fontVariant: ["tabular-nums"],
  },
}))
