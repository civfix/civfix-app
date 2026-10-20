/**
 * Drawn like the app's own tab bar: the selected tab is the one in full ink on a fill lozenge, the others
 * secondary ink, no track. A black selected segment read as the screen's primary button (S33).
 *
 * No tab-swap motion: the swap is a content replace, and a slide here would fight `BodyTransition`.
 *
 * The tabs size to their labels and the track scrolls sideways when a locale's four labels outgrow a
 * phone ("Publicaciones" alone is 13 letters), instead of squeezing every label into a quarter.
 *
 * The track is labelled because it is not the only tablist on screen: with `events` active,
 * `ProfileEventsSection` opens its own tablist (Upcoming / Past) directly underneath, labelled
 * `events.section`. Without `tabs.a11y` a screen reader would announce two nested tab groups, one unnamed.
 *
 * react-native-web drops `accessibilityState` for the `tab` role, so the explicit `aria-selected` is
 * what lets a web screen reader announce which tab is selected.
 */
import React from "react"
import { ScrollView, View, Pressable } from "react-native"
import { makeThemedStyles, webCursorPointer, webHover, webTransition, focusRingProps, MIN_TOUCH_TARGET } from "../../theme"
import { Text } from "../../typography"
import { useT } from "../../i18n"
import type { ProfileTabId, ProfileTabsModel } from "../profileTabsModel"

/** Deliberately SHORT strings - see the `profile-view:tabs.*` catalog entries. */
const LABEL_KEY: Record<ProfileTabId, string> = {
  posts: "tabs.posts",
  events: "tabs.events",
  hours: "tabs.hours",
  reports: "tabs.reports",
}

export interface ProfileTabBarProps {
  model: ProfileTabsModel
  onSelect: (id: ProfileTabId) => void
}

export function ProfileTabBar({ model, onSelect }: ProfileTabBarProps) {
  const styles = useStyles()
  const { t } = useT("profile-view")
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.scroller}
      contentContainerStyle={styles.track}
    >
      <View style={styles.tabs} accessibilityRole={model.role} accessibilityLabel={t("tabs.a11y")}>
        {model.tabs.map((tab) => (
          <Pressable
            key={tab.id}
            onPress={() => onSelect(tab.id)}
            accessibilityRole={tab.role}
            accessibilityState={{ selected: tab.selected }}
            {...({ "aria-selected": tab.selected } as object)}
            {...focusRingProps}
            style={(state) => [
              styles.tab,
              webCursorPointer,
              webTransition,
              tab.selected ? styles.tabOn : null,
              !tab.selected && webHover(state) ? styles.tabHovered : null,
              state.pressed && !tab.selected ? styles.tabPressed : null,
            ]}
          >
            <Text variant="headline" style={[styles.text, tab.selected ? styles.textOn : null]} numberOfLines={1}>
              {t(LABEL_KEY[tab.id])}
            </Text>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  )
}

const useStyles = makeThemedStyles((t) => ({
  scroller: {
    flexGrow: 0,
    marginTop: t.space["5"],
    marginBottom: t.space["2"],
    marginHorizontal: -t.space["4"],
  },
  track: {
    paddingHorizontal: t.space["1"],
  },
  tabs: {
    flexDirection: "row",
    gap: t.space["1"],
  },
  tab: {
    minWidth: 0,
    alignItems: "center",
    justifyContent: "center",
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: t.space["3"],
    borderRadius: t.radius.pill,
  },
  // On the near-black ground the plain fill is too close to read, so dark takes the next fill step.
  tabOn: {
    backgroundColor: t.scheme === "dark" ? t.colors.fillPressed : t.colors.fill,
  },
  tabHovered: {
    backgroundColor: t.colors.fill,
  },
  tabPressed: {
    backgroundColor: t.colors.fillPressed,
  },
  text: {
    color: t.colors.text2,
  },
  textOn: {
    color: t.colors.text,
  },
}))
