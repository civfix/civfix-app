import React from "react"
import { View, Pressable, Image, StyleSheet } from "react-native"
import { makeThemedStyles, useTheme, focusRingProps, webCursor, webHover, webTransition, MIN_TOUCH_TARGET } from "../theme"
import { Text, Icon, iconMap } from "../typography"
import { CategoryChip, StatusBadge, FramedImage } from "../primitives"
import { CheckboxBox } from "../primitives/CheckboxBox"
import { useT } from "../i18n"
import { reportKindLabelKey } from "../report/categoryLabel"
import { ReportRowView } from "./ReportRow"
import { linkedReportHeadline, type LinkedReportHeadline } from "./linkedReportHeadline"
import type { LinkedReportCardData } from "./linkedReportCards"

const STRIP_CARD_WIDTH = 212
const LIST_THUMB = 64
const STRIP_THUMB_H = 96

/**
 * A report embedded in another surface (a post, a chat message, the composer, an event): one white card
 * holding the report's photo, its title, its place and its status, so the photo never floats apart from
 * the words that say what it shows. `row` is the flat picker face, where the list draws the rules.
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
  const title = report.title?.trim() || typeLabel
  const listTitle = linkedReportHeadline(report, headline, typeLabel, typeLabel)
  const listSubtitle = subtitle?.trim() || report.addr?.trim() || report.description?.trim() || typeLabel
  const label = a11yLabel ?? t("card.a11yLabel", { title, category: typeLabel })

  if (layout === "row") {
    const place = [subtitle?.trim() || report.addr?.trim() || null, code?.trim() || null]
      .filter((part): part is string => !!part)
      .join(" · ")
    return (
      <View style={styles.removeWrapList}>
        <ReportRowView
          id={report.id}
          category={report.category}
          type={report.type}
          status={report.status}
          title={listTitle}
          thumbUrl={report.thumbUrl ?? null}
          subtitle={place || null}
          card={false}
          selectable={selectable}
          selected={selected}
          disabled={disabled}
          accessibilityLabel={label}
          onPress={onPress}
          trailing={onRemove ? <View style={styles.removeSpace} /> : undefined}
        />
        {onRemove ? <RemoveButton title={title} onRemove={onRemove} /> : null}
      </View>
    )
  }

  const isList = layout === "list"
  const interactive = !!onPress && !disabled

  const content = (
    <>
      {report.thumbUrl ? (
        isList ? (
          <FramedImage source={{ uri: report.thumbUrl }} style={styles.thumbList} resizeMode="cover" />
        ) : (
          <View style={[styles.thumb, th.imageFrame]}>
            <Image source={{ uri: report.thumbUrl }} style={StyleSheet.absoluteFill} resizeMode="cover" />
          </View>
        )
      ) : (
        <View style={[isList ? styles.thumbList : styles.thumb, styles.thumbPlaceholder]}>
          <CategoryChip category={report.category} size={isList ? 26 : 34} />
        </View>
      )}
      <View style={[styles.body, isList ? styles.bodyList : null]}>
        <Text variant="headline" numberOfLines={isList ? 1 : 2}>
          {isList ? listTitle : title}
        </Text>
        <Text variant="footnote" numberOfLines={isList ? 2 : 1} ellipsizeMode="tail">
          {isList ? listSubtitle : typeLabel}
        </Text>
        {isList && code ? (
          <Text variant="mono" color={th.colors.text3} numberOfLines={1}>
            {code}
          </Text>
        ) : null}
        {report.status ? (
          <View style={styles.statusRow}>
            <StatusBadge status={report.status} />
          </View>
        ) : null}
      </View>
      {selectable ? (
        <View style={[styles.check, isList ? styles.checkList : styles.checkStrip]}>
          <CheckboxBox checked={selected} />
        </View>
      ) : null}
    </>
  )

  const card =
    onPress || selectable ? (
      <Pressable
        onPress={onPress}
        disabled={!interactive}
        accessibilityRole={selectable ? "checkbox" : "button"}
        accessibilityState={selectable ? { checked: selected, disabled } : disabled ? { disabled } : undefined}
        accessibilityLabel={label}
        {...focusRingProps}
        style={(state) => [
          styles.card,
          isList ? styles.cardList : styles.cardStrip,
          webTransition,
          webCursor(!interactive),
          selectable && selected ? styles.cardSelected : null,
          webHover(state) && interactive ? styles.hovered : null,
          state.pressed && interactive ? styles.pressed : null,
          disabled ? styles.disabled : null,
          onRemove ? styles.cardRemovable : null,
        ]}
      >
        {content}
      </Pressable>
    ) : (
      <View
        style={[
          styles.card,
          isList ? styles.cardList : styles.cardStrip,
          disabled ? styles.disabled : null,
          onRemove ? styles.cardRemovable : null,
        ]}
      >
        {content}
      </View>
    )

  if (!onRemove) return card
  return (
    <View style={isList ? styles.removeWrapList : styles.removeWrap}>
      {card}
      <RemoveButton title={title} onRemove={onRemove} />
    </View>
  )
}

function RemoveButton({ title, onRemove }: { title: string; onRemove: () => void }) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("report-linked")
  return (
    <Pressable
      onPress={onRemove}
      accessibilityRole="button"
      accessibilityLabel={t("card.removeA11yLabel", { title })}
      {...focusRingProps}
      style={({ pressed }) => [styles.removeBtn, webCursor(), pressed ? styles.removePressed : null]}
    >
      <Icon icon={iconMap.Close} size="sm" color={th.colors.text2} />
    </Pressable>
  )
}

const useStyles = makeThemedStyles((t) => ({
  card: {
    backgroundColor: t.colors.surface,
    borderRadius: t.radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.separator,
    overflow: "hidden",
  },
  cardStrip: {
    width: STRIP_CARD_WIDTH,
  },
  cardList: {
    width: "100%",
    flexDirection: "row",
    alignItems: "stretch",
  },
  cardRemovable: {
    paddingRight: MIN_TOUCH_TARGET,
  },
  cardSelected: {
    borderColor: t.colors.action,
  },
  hovered: {
    borderColor: t.colors.outline,
  },
  pressed: {
    opacity: 0.86,
  },
  disabled: {
    opacity: 0.55,
  },
  thumb: {
    width: "100%",
    height: STRIP_THUMB_H,
    overflow: "hidden",
    backgroundColor: t.colors.fill,
  },
  thumbList: {
    width: LIST_THUMB,
    alignSelf: "stretch",
    minHeight: LIST_THUMB,
    flexShrink: 0,
    backgroundColor: t.colors.fill,
  },
  thumbPlaceholder: {
    alignItems: "center",
    justifyContent: "center",
  },
  body: {
    padding: t.space["3"],
    gap: t.space.hair,
  },
  bodyList: {
    flex: 1,
    minWidth: 0,
  },
  statusRow: {
    marginTop: t.space["1"],
    flexDirection: "row",
  },
  check: {
    alignItems: "center",
    justifyContent: "center",
  },
  checkStrip: {
    position: "absolute",
    top: t.space["2"],
    right: t.space["2"],
  },
  checkList: {
    alignSelf: "center",
    marginRight: t.space["3"],
  },
  removeWrap: {
    position: "relative",
  },
  removeWrapList: {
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
