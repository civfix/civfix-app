import React from "react"
import { Pressable, View } from "react-native"
import { focusRingProps, useTheme, webHover, webTransition } from "../../theme"
import { Icon, iconMap, Text } from "../../typography"
import { Button, SectionHeader } from "../../primitives"
import { useNavStore } from "../../nav"
import { useT } from "../../i18n"
import { useSearchRecentStore } from "./searchRecentStore"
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
      <SectionHeader
        title={t("search_page.recent")}
        style={styles.discoveryHeader}
        trailing={
          recent.length > 0 ? (
            <Button
              label={t("search_page.clear")}
              accessibilityLabel={t("search_page.clear_a11y")}
              variant="tertiary"
              edge="end"
              size="compact"
              onPress={clear}
            />
          ) : null
        }
      />

      {recent.length > 0 ? (
        <View>
          {recent.map((item, index) => (
            <React.Fragment key={item}>
            {index > 0 ? <View style={styles.recentDivider} /> : null}
            <Pressable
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
              <Text variant="body" style={styles.recentLabel} numberOfLines={1}>
                {item}
              </Text>
            </Pressable>
            </React.Fragment>
          ))}
        </View>
      ) : (
        <Text variant="footnote" style={styles.emptyRecents}>{t("search_page.recent_empty")}</Text>
      )}
    </>
  )
}
