import React, { useCallback } from "react"
import { View, Pressable, StyleSheet } from "react-native"
import type { ReportCategory, ReportStatus, ReportType } from "@civfix/contract"
import { makeThemedStyles, focusRingProps, webCursor, webHover, webTransition } from "../theme"
import { Text } from "../typography"
import { ReportMetaLine } from "../primitives"
import { CheckboxBox } from "../primitives/CheckboxBox"
import { ReportMark } from "../map/ReportMark"
import { useNavStore } from "../nav"
import { useT } from "../i18n"
import { reportKindLabelKey } from "../report/categoryLabel"

export interface ReportRowViewProps {
  id: string
  category: ReportCategory
  type?: ReportType | null
  status: ReportStatus | null
  title: string
  lat?: number
  lng?: number
  thumbUrl?: string | null
  /** The place line: the report's address, or a distance and street from a nearby query. */
  subtitle?: string | null
  /** Ends the place line and stays whole while the place truncates (DECISIONS "Place line"). */
  distance?: string | null
  when?: string | null
  divider?: boolean
  /** The embedded face (post, chat, composer, picker): the same anatomy inside one bordered surface. */
  card?: boolean
  selectable?: boolean
  selected?: boolean
  disabled?: boolean
  trailing?: React.ReactNode
  accessibilityLabel?: string
  onPress?: () => void
}

/**
 * The one report row. Every list and embed draws a report with this anatomy: mark, a title of up to two
 * lines, the info line (status, kind, age) and then the place. Status is a word on the info line, never a
 * pill beside the title, so titles keep their width.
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
  card = false,
  selectable = false,
  selected = false,
  disabled = false,
  trailing,
  accessibilityLabel,
  onPress,
}: ReportRowViewProps) {
  const styles = useStyles()
  const { t } = useT("report-row")
  const pushDetail = useCallback(() => {
    if (lat == null || lng == null) return
    useNavStore.getState().push({ kind: "pin", id, lat, lng })
  }, [id, lat, lng])
  const press = onPress ?? (lat != null && lng != null ? pushDetail : undefined)
  const statusWord = status ? t(`enums:status.${status}`) : null
  const label =
    accessibilityLabel ?? (statusWord ? t("a11y.row", { title, status: statusWord }) : title)

  const body = (
    <>
      <ReportMark category={category} thumbUrl={thumbUrl} />
      <View style={styles.meta}>
        <Text variant="headline" numberOfLines={2} style={styles.title}>
          {title}
        </Text>
        <ReportMetaLine status={status} kind={t(reportKindLabelKey(category, type))} when={when} />
        {subtitle || distance ? (
          <View style={styles.placeLine}>
            {subtitle ? (
              <Text variant="footnote" style={[styles.place, styles.placeShrink]} numberOfLines={1}>
                {subtitle}
              </Text>
            ) : null}
            {distance ? (
              <Text variant="footnote" numeric style={[styles.place, styles.distance]} numberOfLines={1}>
                {subtitle ? `\u00a0· ${distance}` : distance}
              </Text>
            ) : null}
          </View>
        ) : null}
      </View>
      {selectable ? <CheckboxBox checked={selected} /> : null}
      {trailing}
    </>
  )

  const frame = [styles.row, card ? styles.card : divider ? styles.divider : null, disabled ? styles.disabled : null]

  if (!press) {
    return (
      <View style={frame} accessible accessibilityLabel={label}>
        {body}
      </View>
    )
  }

  return (
    <Pressable
      onPress={press}
      disabled={disabled}
      accessibilityRole={selectable ? "checkbox" : "button"}
      accessibilityState={selectable ? { checked: selected, disabled } : { disabled }}
      accessibilityLabel={label}
      {...focusRingProps}
      style={(state) => [
        frame,
        webTransition,
        webCursor(disabled),
        selectable && selected ? styles.selected : null,
        !disabled && (webHover(state) || state.pressed) ? styles.active : null,
      ]}
    >
      {body}
    </Pressable>
  )
})

const useStyles = makeThemedStyles((t) => ({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
    minHeight: 64,
    paddingVertical: t.space["3"],
  },
  divider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: t.colors.separator,
  },
  card: {
    paddingHorizontal: t.space["3"],
    borderRadius: t.radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.separator,
    backgroundColor: t.colors.surface,
  },
  selected: {
    borderColor: t.colors.action,
  },
  active: {
    backgroundColor: t.colors.fill,
  },
  disabled: {
    opacity: 0.5,
  },
  meta: {
    flex: 1,
    minWidth: 0,
    gap: t.space.hair,
  },
  title: {
    color: t.colors.text,
  },
  place: {
    color: t.colors.text2,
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
  },
}))
