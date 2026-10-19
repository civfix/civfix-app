import React from "react"
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native"
import { makeThemedStyles } from "../theme"
import { SectionHeader } from "./SectionHeader"

export type SectionCardVariant = "padded" | "list"

export interface SectionCardProps {
  label?: string
  trailing?: React.ReactNode
  children: React.ReactNode
  style?: StyleProp<ViewStyle>
  testID?: string
  variant?: SectionCardVariant
  dividerInset?: number
  listHeader?: React.ReactNode
}

export function SectionCard({
  label,
  trailing,
  children,
  style,
  testID,
  variant = "padded",
  dividerInset,
  listHeader,
}: SectionCardProps) {
  const styles = useStyles()
  const list = variant === "list"
  const rows = list ? React.Children.toArray(children).filter(Boolean) : null
  const rowDivider = dividerInset ? [styles.divider, { marginLeft: dividerInset }] : styles.divider
  return (
    <View style={style} testID={testID}>
      {label ? <SectionHeader title={label} trailing={trailing} /> : trailing ? <View style={styles.trailingOnly}>{trailing}</View> : null}
      <View style={[styles.card, list ? styles.cardList : null]}>
        {rows ? (
          <>
            {listHeader ? (
              <>
                {listHeader}
                <View style={styles.divider} />
              </>
            ) : null}
            {rows.map((row, index) => (
              <React.Fragment key={React.isValidElement(row) && row.key != null ? row.key : index}>
                {index > 0 ? <View style={rowDivider} /> : null}
                {row}
              </React.Fragment>
            ))}
          </>
        ) : (
          children
        )}
      </View>
    </View>
  )
}

// The one card type: a surface with a hairline, no shadow. One separation device per surface, so it
// reads as a container on the white ground without floating above it.
const useStyles = makeThemedStyles((t) => ({
  trailingOnly: {
    alignItems: "flex-end",
    marginBottom: t.space["2"],
  },
  card: {
    backgroundColor: t.colors.surface,
    borderRadius: t.radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.separator,
    padding: t.space["4"],
  },
  cardList: {
    paddingVertical: 0,
    paddingHorizontal: 0,
    overflow: "hidden",
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: t.colors.separator,
  },
}))
