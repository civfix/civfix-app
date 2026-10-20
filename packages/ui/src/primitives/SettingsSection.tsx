import React from "react"
import { View, StyleSheet, type StyleProp, type ViewStyle } from "react-native"
import { makeThemedStyles } from "../theme"
import { Text } from "../typography"
import { LIST_DIVIDER_INSET } from "./ListRow"
import { SectionHeader } from "./SectionHeader"

export interface SettingsSectionProps {
  label?: string
  /** A footnote under the group for what the whole group means; a single row's consequence is its own sub line. */
  footer?: string
  children: React.ReactNode
  /** `icon` when the rows lead with a 40pt glyph or avatar, so the divider starts where the labels do. */
  dividerInset?: "icon" | "text"
  style?: StyleProp<ViewStyle>
}

/**
 * A grouped-list section: the quiet section header, then the rows on one surface. The surface is a fill
 * step on the grouped ground (no border, no shadow), the platform settings idiom.
 */
export function SettingsSection({ label, footer, children, dividerInset = "text", style }: SettingsSectionProps) {
  const styles = useStyles()
  const rows = React.Children.toArray(children).filter(Boolean)
  return (
    <View style={style}>
      {label ? <SectionHeader title={label} style={styles.header} /> : null}
      <View style={styles.card}>
        {rows.map((row, index) => (
          <React.Fragment key={React.isValidElement(row) && row.key != null ? row.key : index}>
            {index > 0 ? <View style={[styles.divider, dividerInset === "icon" ? styles.dividerIcon : null]} /> : null}
            {row}
          </React.Fragment>
        ))}
      </View>
      {footer ? (
        <Text variant="footnote" style={styles.footer}>
          {footer}
        </Text>
      ) : null}
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  header: {
    marginLeft: t.space["4"],
  },
  card: {
    backgroundColor: t.colors.surface,
    borderRadius: t.radius.md,
    overflow: "hidden",
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: t.colors.separator,
    marginLeft: t.space["4"],
  },
  dividerIcon: {
    marginLeft: LIST_DIVIDER_INSET,
  },
  footer: {
    marginTop: t.space["2"],
    marginHorizontal: t.space["4"],
  },
}))
