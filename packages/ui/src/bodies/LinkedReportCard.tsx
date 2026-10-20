import React from "react"
import { View, Pressable } from "react-native"
import { makeThemedStyles, useTheme, focusRingProps, webCursor, MIN_TOUCH_TARGET } from "../theme"
import { Icon, iconMap } from "../typography"
import { useT } from "../i18n"
import { reportKindLabelKey } from "../report/categoryLabel"
import { ReportRowView } from "./ReportRow"
import { linkedReportHeadline, type LinkedReportHeadline } from "./linkedReportHeadline"
import type { LinkedReportCardData } from "./linkedReportCards"

/** A strip card rides in a horizontal scroller, so it takes a fixed width instead of the row's full width. */
const STRIP_CARD_WIDTH = 280

/**
 * A report embedded in another surface (a post, a chat message, the composer, a picker, an event). It is
 * the canonical report row inside one bordered surface, so the report reads the same everywhere.
 */
export function LinkedReportCard({
  report,
  onPress,
  layout = "strip",
  selectable = false,
  selected = false,
  disabled = false,
  onRemove,
  headline = "reference",
  subtitle,
  code,
  a11yLabel,
}: {
  report: LinkedReportCardData
  onPress?: () => void
  /** `row` is the flat face for pickers: no frame, the list draws the rules between rows. */
  layout?: "strip" | "list" | "row"
  headline?: LinkedReportHeadline
  selectable?: boolean
  selected?: boolean
  disabled?: boolean
  onRemove?: () => void
  subtitle?: string | null
  code?: string | null
  a11yLabel?: string
}) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("report-linked")
  const typeLabel = t(reportKindLabelKey(report.category, report.type))
  const title =
    layout === "strip"
      ? report.title?.trim() || typeLabel
      : linkedReportHeadline(report, headline, typeLabel, typeLabel)
  const place = [subtitle?.trim() || report.addr?.trim() || null, code?.trim() || null]
    .filter((part): part is string => !!part)
    .join(" · ")

  const card = (
    <ReportRowView
      id={report.id}
      category={report.category}
      type={report.type}
      status={report.status}
      title={title}
      thumbUrl={report.thumbUrl ?? null}
      subtitle={place || null}
      card={layout !== "row"}
      selectable={selectable}
      selected={selected}
      disabled={disabled}
      accessibilityLabel={a11yLabel ?? t("card.a11yLabel", { title, category: typeLabel })}
      onPress={onPress}
      trailing={onRemove ? <View style={styles.removeSpace} /> : undefined}
    />
  )

  const framed = layout === "strip" ? <View style={styles.strip}>{card}</View> : card
  if (!onRemove) return framed

  return (
    <View style={styles.removeWrap}>
      {framed}
      <Pressable
        onPress={onRemove}
        accessibilityRole="button"
        accessibilityLabel={t("card.removeA11yLabel", { title })}
        {...focusRingProps}
        style={({ pressed }) => [styles.removeBtn, webCursor(), pressed ? styles.removePressed : null]}
      >
        <Icon icon={iconMap.Close} size="sm" color={th.colors.text2} />
      </Pressable>
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  strip: {
    width: STRIP_CARD_WIDTH,
  },
  removeWrap: {
    position: "relative",
    width: "100%",
  },
  removeSpace: {
    width: MIN_TOUCH_TARGET - t.space["3"],
  },
  removeBtn: {
    position: "absolute",
    top: 0,
    bottom: 0,
    right: 0,
    width: MIN_TOUCH_TARGET,
    alignItems: "center",
    justifyContent: "center",
  },
  removePressed: {
    opacity: 0.6,
  },
}))
