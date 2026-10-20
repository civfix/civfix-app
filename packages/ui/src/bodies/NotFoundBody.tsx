import React from "react"
import { Pressable, View, useWindowDimensions } from "react-native"
import { MIN_TOUCH_TARGET, focusRingProps, headingLevel, makeThemedStyles, useTheme } from "../theme"
import { Text } from "../typography"
import { useT } from "../i18n"
import { Brand } from "../primitives/Brand"
import { Button } from "../primitives/Button"

export interface NotFoundBodyProps {
  onHome: () => void
  /** Hosts that can open search pass it: someone holding a dead link was looking for something specific. */
  onSearch?: () => void
  topInset?: number
}

/**
 * The page for a link that leads nowhere, the same on web and in the app: what happened in one line and the
 * two ways forward. Nothing here pretends a report was filed; on a civic record that would be a false claim.
 */
// The web standalone pages (claim, unsubscribe, legal) start their content 24 below the header, 40 from the
// `sm` breakpoint up; a dead link is one of those pages, so it keeps the same offset.
const WIDE_MIN_WIDTH = 640

export function NotFoundBody({ onHome, onSearch, topInset = 0 }: NotFoundBodyProps) {
  const styles = useStyles()
  const th = useTheme()
  const { width } = useWindowDimensions()
  const { t } = useT("not-found")
  return (
    <View style={[styles.page, { paddingTop: topInset }]}>
      <View style={styles.column}>
        <View style={styles.top}>
          <Pressable onPress={onHome} accessibilityRole="link" accessibilityLabel={t("home_label")} {...focusRingProps} style={styles.home}>
            <Brand size={24} />
          </Pressable>
        </View>
        <View style={{ paddingTop: width >= WIDE_MIN_WIDTH ? th.space["10"] : th.space["6"] }}>
          <Text variant="title1" accessibilityRole="header" {...headingLevel(1)}>
            {t("title")}
          </Text>
          <Text variant="body" color={th.colors.text2} style={styles.body}>
            {t("body")}
          </Text>
          <View style={styles.actions}>
            <Button label={t("cta")} onPress={onHome} />
            {onSearch ? <Button label={t("search")} variant="secondary" onPress={onSearch} /> : null}
          </View>
        </View>
      </View>
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  page: {
    flex: 1,
    minHeight: "100%",
    backgroundColor: t.colors.bg,
    paddingHorizontal: t.space["4"],
  },
  // The wordmark and the message share one column, so on a wide screen they keep one left edge.
  column: {
    width: "100%",
    maxWidth: 520,
    alignSelf: "center",
  },
  top: {
    height: 56,
    flexDirection: "row",
    alignItems: "center",
  },
  home: {
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: "center",
    borderRadius: t.radius.sm,
  },
  body: {
    marginTop: t.space["2"],
  },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: t.space["3"],
    marginTop: t.space["6"],
  },
}))
