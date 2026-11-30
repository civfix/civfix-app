/**
 * A segmented track: the selected tab is a raised card-coloured pill on the fill track, the others tertiary ink.
 *
 * No tab-swap motion: the swap is a content replace, and a slide here would fight `BodyTransition`.
 *
 * react-native-web drops `accessibilityState` for the `tab` role, so the explicit `aria-selected` is
 * what lets a web screen reader announce which tab is selected.
 */
import React from "react"
import { View, Pressable } from "react-native"
import { MIN_TOUCH_TARGET, makeThemedStyles, webCursorPointer, webHover, webTransition, focusRingProps } from "../../theme"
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
    <View style={styles.track} accessibilityRole={model.role} accessibilityLabel={t("tabs.a11y")}>
      {model.tabs.map((tab) => (
        <Pressable
          key={tab.id}
          onPress={() => onSelect(tab.id)}
          accessibilityRole={tab.role}
          accessibilityState={{ selected: tab.selected }}
          {...({ "aria-selected": tab.selected } as object)}
          {...focusRingProps}
          style={[styles.tab, webCursorPointer]}
        >
          {(state) => (
            // The press target is the full 44pt height of the track (react-native-web drops hitSlop); the
            // pill is drawn inside it, inset by the track's own padding.
            <View
              style={[
                styles.pill,
                webTransition,
                tab.selected ? styles.pillOn : null,
                !tab.selected && webHover(state) ? styles.pillHovered : null,
                state.pressed && !tab.selected ? styles.pillPressed : null,
              ]}
            >
              <Text style={[styles.text, tab.selected ? styles.textOn : null]} numberOfLines={1}>
                {t(LABEL_KEY[tab.id])}
              </Text>
            </View>
          )}
        </Pressable>
      ))}
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  track: {
    flexDirection: "row",
    paddingHorizontal: t.space["1"],
    borderRadius: t.radius.pill,
    backgroundColor: t.colors.fill,
    marginTop: t.space["5"],
    marginBottom: t.space["4"],
  },
  tab: {
    minHeight: MIN_TOUCH_TARGET,
    flex: 1,
    minWidth: 0,
    paddingVertical: t.space["1"],
    borderRadius: t.radius.pill,
  },
  pill: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: t.space["1"],
    borderRadius: t.radius.pill,
  },
  pillOn: {
    backgroundColor: t.colors.surface,
    ...t.shadows.raised,
  },
  pillHovered: {
    backgroundColor: t.colors.fillPressed,
  },
  pillPressed: {
    opacity: 0.7,
  },
  text: {
    ...t.type.footnote,
    fontFamily: t.fontFamily.bodyBold,
    color: t.colors.text3,
  },
  textOn: {
    color: t.colors.text,
  },
}))
