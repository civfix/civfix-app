import React, { useState } from "react"
import { View, Pressable, StyleSheet } from "react-native"
import { makeThemedStyles, useTheme, categoryColor, focusRingProps, webCursor, webHover, webTransition } from "../../theme"
import { Text } from "../../typography"
import { Button, SectionHeader, LIST_LEADING } from "../../primitives"
import { PinSvg, glyphForCategory } from "../../map"
import { REPORT_TYPES, type ReportTypeOption } from "../../report/reportTypes"
import { useDraftReportStore } from "../../report/draftStore"
import { useT } from "../../i18n"

const TYPE_PIN_SIZE = 28

function TypeMark({ type }: { type: ReportTypeOption }) {
  const styles = useStyles()
  const th = useTheme()
  return (
    <View style={styles.mark}>
      <PinSvg fill={categoryColor(type.category, th.scheme)} glyph={glyphForCategory(type.category)} size={TYPE_PIN_SIZE} />
    </View>
  )
}

function TypeRow({
  type,
  selected,
  last,
  onPress,
}: {
  type: ReportTypeOption
  selected: boolean
  last: boolean
  onPress: () => void
}) {
  const styles = useStyles()
  const { t } = useT("report-wizard")
  const label = t(`enums:reportType.${type.id}`)
  const sub = t(`types.${type.id}.sub`)
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={t("types.row_a11y", { label, sub })}
      {...focusRingProps}
      style={(state) => [
        styles.row,
        webTransition,
        webCursor(),
        webHover(state) || state.pressed ? styles.rowActive : null,
      ]}
    >
      <TypeMark type={type} />
      <View style={[styles.rowText, last ? null : styles.rowDivider]}>
        <Text variant="headline">{label}</Text>
        <Text variant="footnote">{sub}</Text>
      </View>
    </Pressable>
  )
}

/**
 * "What is it?" on the compose screen. With nothing chosen it lists every type; one tap chooses and folds
 * the list to the chosen row, so the rest of the form moves up instead of a step advancing.
 */
export function CategorySection() {
  const styles = useStyles()
  const { t } = useT("report-wizard")
  const reportTypeId = useDraftReportStore((s) => s.draft.reportTypeId)
  const setCategory = useDraftReportStore((s) => s.setCategory)
  const [open, setOpen] = useState(reportTypeId === null)
  const chosen = REPORT_TYPES.find((type) => type.id === reportTypeId) ?? null
  const showList = open || chosen === null

  return (
    <View>
      <SectionHeader title={t("compose.category_label")} />
      {showList ? (
        <View accessibilityRole="radiogroup" accessibilityLabel={t("compose.category_label")}>
          {REPORT_TYPES.map((type, i) => (
            <TypeRow
              key={type.id}
              type={type}
              selected={reportTypeId === type.id}
              last={i === REPORT_TYPES.length - 1}
              onPress={() => {
                setCategory(type.category, type.glyph ? "" : t(`enums:reportType.${type.id}`), type.id)
                setOpen(false)
              }}
            />
          ))}
        </View>
      ) : (
        <View style={styles.chosen}>
          <TypeMark type={chosen} />
          <View style={styles.chosenText}>
            <Text variant="headline">{t(`enums:reportType.${chosen.id}`)}</Text>
            <Text variant="footnote">{t(`types.${chosen.id}.sub`)}</Text>
          </View>
          <Button
            label={t("compose.category_change")}
            accessibilityLabel={t("compose.category_change_a11y")}
            variant="tertiary"
            size="compact"
            onPress={() => setOpen(true)}
          />
        </View>
      )}
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  mark: {
    width: LIST_LEADING,
    height: LIST_LEADING,
    alignItems: "center",
    justifyContent: "center",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
    minHeight: 56,
    marginHorizontal: -t.space["2"],
    paddingHorizontal: t.space["2"],
    borderRadius: t.radius.sm,
  },
  rowActive: {
    backgroundColor: t.colors.fill,
  },
  rowText: {
    flex: 1,
    minWidth: 0,
    alignSelf: "stretch",
    justifyContent: "center",
    paddingVertical: t.space["2"],
  },
  rowDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: t.colors.separator,
  },
  chosen: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
    minHeight: 56,
  },
  chosenText: {
    flex: 1,
    minWidth: 0,
  },
}))
