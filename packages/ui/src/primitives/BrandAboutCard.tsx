import React, { useContext, useEffect, useRef } from "react"
import { Animated, Easing, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native"
import { SafeAreaInsetsContext } from "react-native-safe-area-context"
import { makeThemedStyles, useTheme, useReducedMotion, useLayoutMode, motion, webScrimProps } from "../theme"
import { Text, iconMap } from "../typography"
import { useOpenExternal } from "../capabilities"
import { useT } from "../i18n"
import { Brand } from "./Brand"
import { Button } from "./Button"
import { IconButton } from "./IconButton"
import { DONATE_URL, PRIVACY_URL, TERMS_URL, offProductionApiHost, sourceUrl } from "./externalUrls"

/**
 * Zero-width non-joiner (U+200C). Interpolated into the `{{zwnj}}` slot (between "(" and "c") so the font
 * cannot fuse the "(c)" sequence into a single copyright glyph; the line then shows a literal "501(c)(3)".
 * Built from its code point (not a literal char) so it stays visible/reviewable in source.
 */
const ZWNJ = String.fromCharCode(0x200c)

const FACT_KEYS = ["facts.nonprofit", "facts.tracking", "facts.photos"] as const

export interface BrandAboutCardProps {
  onClose: () => void
}

/**
 * What civfix is and who runs it, in the app's one sheet anatomy: a bottom sheet on a phone, a dialog on
 * desktop. The facts are the three commitments people ask about (who runs it, tracking, photo location),
 * stated plainly where someone looking for them would look.
 */
export function BrandAboutCard({ onClose }: BrandAboutCardProps) {
  const styles = useStyles()
  const th = useTheme()
  const insets = useContext(SafeAreaInsetsContext)
  const openExternal = useOpenExternal()
  const { t } = useT("about")
  const offProductionHost = offProductionApiHost()
  const asSheet = useLayoutMode() === "compact"

  const closeRef = useRef<View>(null)
  useEffect(() => {
    // Keyboard focus would otherwise stay on the control behind the scrim that opened this card.
    if (Platform.OS === "web") closeRef.current?.focus()
  }, [])

  const reducedMotion = useReducedMotion()
  const progress = useRef(new Animated.Value(0)).current
  useEffect(() => {
    if (reducedMotion === null) return
    if (reducedMotion) {
      progress.setValue(1)
      return
    }
    // `progress` feeds only opacity and transform, which the native driver can own.
    const enter = Animated.timing(progress, {
      toValue: 1,
      duration: motion.dur.d3,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== "web",
    })
    enter.start()
    return () => enter.stop()
  }, [progress, reducedMotion])

  const open = (url: string) => {
    void openExternal?.open(url)
  }

  const cardTransform = [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }]

  return (
    <View
      style={StyleSheet.absoluteFill}
      role="dialog"
      aria-modal
      aria-label={t("dialog_a11y")}
      accessibilityViewIsModal
      onAccessibilityEscape={onClose}
    >
      <Animated.View style={[StyleSheet.absoluteFill, styles.scrim, { opacity: progress }]}>
        <Pressable
          style={StyleSheet.absoluteFill}
          accessibilityRole="button"
          accessibilityLabel={t("close")}
          onPress={onClose}
          {...webScrimProps}
        />
      </Animated.View>

      <View style={[styles.frame, asSheet ? styles.frameSheet : null]} pointerEvents="box-none">
        <Animated.View
          style={[
            styles.card,
            asSheet ? [styles.cardSheet, { paddingBottom: (insets?.bottom ?? 0) + th.space["4"] }] : null,
            { opacity: progress, transform: cardTransform },
          ]}
        >
          <View style={styles.header}>
            <Brand size={28} />
            <View style={styles.close}>
              <IconButton ref={closeRef} icon={iconMap.Close} glyph="md" accessibilityLabel={t("close")} onPress={onClose} />
            </View>
          </View>

          <ScrollView
            style={styles.body}
            contentContainerStyle={styles.bodyContent}
            showsVerticalScrollIndicator={false}
            bounces={false}
          >
            <Text variant="body">{t("lede")}</Text>
            <View style={styles.facts}>
              {FACT_KEYS.map((key) => (
                <Text key={key} variant="footnote" color={th.colors.text2}>
                  {t(key, { zwnj: ZWNJ })}
                </Text>
              ))}
            </View>
            <Button
              label={t("donate")}
              variant="secondary"
              accessibilityLabel={t("donate_a11y")}
              onPress={() => open(DONATE_URL)}
              style={styles.donate}
            />
            <View style={styles.links}>
              <Button
                label={t("legal.terms")}
                variant="tertiary"
                size="compact"
                accessibilityLabel={t("legal.terms_a11y")}
                onPress={() => open(TERMS_URL)}
              />
              <Button
                label={t("legal.privacy")}
                variant="tertiary"
                size="compact"
                accessibilityLabel={t("legal.privacy_a11y")}
                onPress={() => open(PRIVACY_URL)}
              />
              <Button
                label={t("legal.source")}
                variant="tertiary"
                size="compact"
                accessibilityLabel={t("legal.source_a11y")}
                onPress={() => open(sourceUrl())}
              />
            </View>
            {offProductionHost ? (
              <Text
                variant="caption"
                color={th.colors.text2}
                accessibilityLabel={t("api_host_a11y", { host: offProductionHost })}
              >
                {t("api_host", { host: offProductionHost })}
              </Text>
            ) : null}
          </ScrollView>
        </Animated.View>
      </View>
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  scrim: {
    backgroundColor: t.colors.scrim,
  },
  frame: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: t.space["4"],
  },
  frameSheet: {
    justifyContent: "flex-end",
    padding: 0,
  },
  card: {
    width: "100%",
    maxWidth: 420,
    maxHeight: "92%",
    backgroundColor: t.colors.surface,
    borderRadius: t.radius.xl,
    paddingTop: t.space["4"],
    paddingHorizontal: t.space["4"],
    paddingBottom: t.space["4"],
    ...t.shadows.overlay,
  },
  cardSheet: {
    maxWidth: "100%",
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  close: {
    marginRight: -t.space["3"],
  },
  body: {
    flexGrow: 0,
  },
  bodyContent: {
    paddingTop: t.space["3"],
    gap: t.space["3"],
  },
  facts: {
    gap: t.space["1"],
  },
  donate: {
    marginTop: t.space["2"],
  },
  links: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginLeft: -t.space["3"],
  },
}))
