import React from "react"
import { Pressable, View } from "react-native"
import { focusRingProps, useTheme, webHover, webTransition } from "../../theme"
import { Icon, iconMap, Text } from "../../typography"
import { useNavStore } from "../../nav"
import { useT } from "../../i18n"
import { useSearchRecentStore } from "./searchRecentStore"
import { SearchSectionHeader } from "./SearchSectionHeader"
import { useSearchStyles } from "./searchStyles"

export function RecentlySearched() {
  const styles = useSearchStyles()
  const th = useTheme()
  const { t } = useT("home-sidebar")
  const recent = useSearchRecentStore((state) => state.recent)
  const clear = useSearchRecentStore((state) => state.clear)
  const setQuery = useNavStore((state) => state.setQuery)
  return (
    <>
      <SearchSectionHeader
        title={t("search_page.recent")}
        link={
          recent.length > 0
            ? { label: t("search_page.clear"), a11y: t("search_page.clear_a11y"), onPress: clear }
            : null
        }
      />

      {recent.length > 0 ? (
        <View style={styles.recents}>
          {recent.map((item) => (
            <Pressable
              key={item}
              accessibilityRole="button"
              accessibilityLabel={t("search_page.recent_a11y", { query: item })}
              onPress={() => setQuery(item)}
              {...focusRingProps}
              style={(state) => [
                styles.recentRow,
                webTransition,
                state.pressed || webHover(state) ? styles.recentRowActive : null,
              ]}
            >
              <Icon icon={iconMap.Clock} size="md" color={th.colors.text2} />
              <Text variant="headline" style={styles.recentLabel} numberOfLines={1}>
                {item}
              </Text>
              <Icon icon={iconMap.ChevronRight} size="sm" color={th.colors.text3} />
            </Pressable>
          ))}
        </View>
      ) : (
        <Text variant="footnote" style={styles.emptyRecents}>
          {t("search_page.recent_empty")}
        </Text>
      )}
    </>
  )
}
