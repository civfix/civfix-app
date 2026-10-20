import React from "react"
import { Pressable, View } from "react-native"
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
export function NotFoundBody({ onHome, onSearch, topInset = 0 }: NotFoundBodyProps) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("not-found")
  return (
    <View style={[styles.page, { paddingTop: topInset }]}>
      <View style={styles.column}>
        <View style={styles.top}>
          <Pressable onPress={onHome} accessibilityRole="link" accessibilityLabel={t("home_label")} {...focusRingProps} style={styles.home}>
            <Brand size={24} />
          </Pressable>
        </View>
        <View style={styles.content}>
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
  content: {
    paddingTop: t.space["16"],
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
