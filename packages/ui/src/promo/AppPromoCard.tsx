import React from "react"
import {
  View,
  Pressable,
  Image,
  Linking,
  StyleSheet,
  type LayoutChangeEvent,
} from "react-native"
import {
  makeThemedStyles,
  focusRingProps,
  headingLevel,
  linkKeyProps,
  webCursor,
  webTransition,
  webHover,
  HOVERED_OPACITY,
  PRESSED_OPACITY,
} from "../theme"
import { Text, iconMap } from "../typography"
import { IconButton } from "../primitives/IconButton"
import { useT } from "../i18n"
import { useOpenExternal } from "../capabilities"
import { useToast } from "../primitives/toastContext"
import { useAppPromo } from "./useAppPromo"
import { useAppPromoStore } from "./appPromoStore"
import type { AppStore } from "./platform"

// The store badge artwork's own aspect, not a spacing value.
const BADGE_HEIGHT = 40
const BADGE_WIDTH: Record<AppStore, number> = {
  "app-store": 120,
  "google-play": 135,
}


export function AppPromoCard() {
  const styles = useStyles()
  const { surface, links, dismiss } = useAppPromo()
  const setCardHeight = useAppPromoStore((s) => s.setCardHeight)
  const { t } = useT("web-common")
  const openExternal = useOpenExternal()
  const toast = useToast()

  const visible = surface === "card"

  const openStore = React.useCallback(
    (href: string) => {
      const opening = openExternal ? openExternal.open(href) : Linking.openURL(href)
      opening.catch(() => {
        toast.show(t("app_promo.open_failed"), { variant: "error" })
      })
    },
    [openExternal, toast, t],
  )

  const onLayout = React.useCallback(
    (e: LayoutChangeEvent) => setCardHeight(e.nativeEvent.layout.height),
    [setCardHeight],
  )

  React.useEffect(() => {
    if (!visible) setCardHeight(0)
    return () => setCardHeight(0)
  }, [visible, setCardHeight])

  if (!visible) return null

  return (
    <View style={styles.section} onLayout={onLayout}>
      <View style={styles.head}>
        <Text variant="headline" style={styles.title} accessibilityRole="header" {...headingLevel(2)}>
          {t("app_promo.card_title")}
        </Text>
        <View style={styles.dismiss}>
          <IconButton icon={iconMap.Close} glyph="md" accessibilityLabel={t("app_promo.dismiss")} onPress={dismiss} />
        </View>
      </View>

      <Text variant="footnote" style={styles.body}>{t("app_promo.card_body")}</Text>

      <View style={styles.badges}>
        {links.map((link) => (
          <Pressable
            key={link.store}
            onPress={() => openStore(link.href)}
            accessibilityRole="link"
            accessibilityLabel={t(link.labelKey)}
            {...linkKeyProps(() => openStore(link.href))}
            {...focusRingProps}
            style={(state) => [
              styles.badge,
              webCursor(),
              webTransition,
              webHover(state) ? styles.hovered : null,
              state.pressed ? styles.badgePressed : null,
            ]}
          >
            <Image
              source={{ uri: link.badgeSrc }}
              style={{ width: BADGE_WIDTH[link.store], height: BADGE_HEIGHT }}
              resizeMode="contain"
              accessibilityIgnoresInvertColors
            />
          </Pressable>
        ))}
      </View>
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  section: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: t.space["3"],
    paddingBottom: t.space["3"],
    paddingHorizontal: t.space["4"],
    backgroundColor: t.colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: t.colors.separator,
  },
  head: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: t.space["1"],
  },
  title: {
    color: t.colors.text,
  },
  // The 44pt box overhangs the gutter so the glyph lines up with the badges' right edge.
  dismiss: {
    marginRight: -t.space["3"],
    marginVertical: -t.space["2"],
  },
  hovered: {
    opacity: HOVERED_OPACITY,
  },
  body: {
    color: t.colors.text2,
    marginBottom: t.space["3"],
  },
  badges: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: t.space["2"],
    paddingBottom: t.space["1"],
  },
  badge: {
    borderRadius: t.radius.xs,
  },
  badgePressed: {
    opacity: PRESSED_OPACITY,
  },
}))
