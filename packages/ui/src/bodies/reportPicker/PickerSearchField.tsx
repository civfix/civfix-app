import React, { useState } from "react"
import { Pressable, StyleSheet, View } from "react-native"
import { focusRingProps, makeThemedStyles, useTheme, webCursorPointer, webInputReset } from "../../theme"
import { Icon, iconMap } from "../../typography"
import { TextInput } from "../../primitives"
import { useT } from "../../i18n"

const SEARCH_MIN_HEIGHT = 42

export function PickerSearchField({
  query,
  onChangeQuery,
  expanded,
}: {
  query: string
  onChangeQuery: (query: string) => void
  expanded: boolean
}) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("report-picker")
  const [searchFocused, setSearchFocused] = useState(false)
  return (
    <View style={[styles.search, searchFocused ? styles.searchFocused : null, expanded ? styles.searchPane : styles.searchFloat]}>
      <Icon icon={iconMap.Search} size="sm" color={th.colors.text3} />
      <TextInput
        value={query}
        onChangeText={onChangeQuery}
        placeholder={t("search_placeholder")}
        placeholderTextColor={th.colors.text3}
        accessibilityLabel={t("search_a11y")}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        onFocus={() => setSearchFocused(true)}
        onBlur={() => setSearchFocused(false)}
        style={[webInputReset, styles.searchInput]}
      />
      {query.length > 0 ? (
        <Pressable
          onPress={() => onChangeQuery("")}
          accessibilityRole="button"
          accessibilityLabel={t("search_clear_a11y")}
          hitSlop={8}
          {...focusRingProps}
          style={webCursorPointer}
        >
          <Icon icon={iconMap.Close} size="sm" color={th.colors.text2} />
        </Pressable>
      ) : null}
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
    minHeight: SEARCH_MIN_HEIGHT,
    paddingHorizontal: t.space["3"],
    borderRadius: t.radius.md,
    backgroundColor: t.colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.separator,
  },
  searchFloat: {
    position: "absolute",
    top: t.space["3"],
    left: t.space["3"],
    right: t.space["3"],
    ...t.shadows.raised,
  },
  searchPane: {
    marginHorizontal: t.space["3"],
    marginTop: t.space["3"],
    backgroundColor: t.colors.fill,
  },
  searchFocused: {
    borderColor: t.colors.action,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    paddingVertical: t.space["2"],
    ...t.type.body,
    color: t.colors.text,
  },
}))
