import React, { useCallback } from "react"
import { View, Pressable, StyleSheet } from "react-native"
import type { ReportCategory, ReportStatus, ReportType } from "@civfix/contract"
import { makeThemedStyles, useTheme, categoryColor, focusRingProps, webCursor, webHover, webTransition } from "../theme"
import { Text } from "../typography"
import { ReportMetaLine, FramedImage, LIST_LEADING } from "../primitives"
import { CheckboxBox } from "../primitives/CheckboxBox"
import { PinSvg, glyphForCategory } from "../map"
import { useNavStore } from "../nav"
import { useT } from "../i18n"
import { reportKindLabelKey } from "../report/categoryLabel"

/** The pin is taller than wide; this width keeps its head inside the 40pt leading box. */
const MARK_PIN_SIZE = 28
/** The 32pt mark a conversation header draws (the header's avatar size). */
const COMPACT_MARK = 32
const COMPACT_PIN_SIZE = 24

/**
 * The report's leading mark everywhere it is listed: its own photo when it has one, otherwise the same pin
 * and glyph it wears on the map, so a reader matches a row to a pin without a legend.
 */
export function ReportMark({
  category,
  thumbUrl,
  size = "row",
}: {
  category: ReportCategory
  thumbUrl?: string | null
  size?: "row" | "compact"
}) {
  const styles = useStyles()
  const th = useTheme()
  const compact = size === "compact" ? styles.compact : null
  if (thumbUrl) {
    return (
      <FramedImage
        source={{ uri: thumbUrl }}
        style={[styles.thumb, compact]}
        resizeMode="cover"
        accessibilityIgnoresInvertColors
      />
    )
  }
  return (
    <View style={[styles.mark, compact]}>
      <PinSvg
        fill={categoryColor(category, th.scheme)}
        glyph={glyphForCategory(category)}
        size={size === "compact" ? COMPACT_PIN_SIZE : MARK_PIN_SIZE}
      />
    </View>
  )
}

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
        {subtitle ? (
          <Text variant="footnote" style={styles.place} numberOfLines={1}>
            {subtitle}
          </Text>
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
  thumb: {
    width: LIST_LEADING,
    height: LIST_LEADING,
    borderRadius: t.radius.sm,
    flexShrink: 0,
    backgroundColor: t.colors.fill,
  },
  mark: {
    width: LIST_LEADING,
    height: LIST_LEADING,
    flexShrink: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  compact: {
    width: COMPACT_MARK,
    height: COMPACT_MARK,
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
}))
