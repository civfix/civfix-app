import React, { useEffect, useRef } from "react"
import { Animated, Easing, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native"
import { makeThemedStyles, useTheme, useReducedMotion, focusRingProps, webScrimProps } from "../theme"
import { Text, Icon, iconMap } from "../typography"
import { useOpenExternal } from "../capabilities"
import { useT } from "../i18n"
import { Brand } from "./Brand"
import { DONATE_URL, PRIVACY_URL, TERMS_URL, offProductionApiHost, sourceUrl } from "./externalUrls"

/**
 * Zero-width non-joiner (U+200C). Interpolated into the eyebrow's `{{zwnj}}` slot (between "(" and "c") so
 * the font cannot fuse the "(c)" sequence into a single copyright glyph; the line then shows a literal
 * "501(c)(3)". Built from its code point (not a literal char) so it stays visible/reviewable in source.
 */
const ZWNJ = String.fromCharCode(0x200c)
const ENTER_MS = 260

export interface BrandAboutCardProps {
  onClose: () => void
}

export function BrandAboutCard({ onClose }: BrandAboutCardProps) {
  const styles = useStyles()
  const th = useTheme()
  const openExternal = useOpenExternal()
  const { t } = useT("about")
  const offProductionHost = offProductionApiHost()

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
      duration: ENTER_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== "web",
    })
    enter.start()
    return () => enter.stop()
  }, [progress, reducedMotion])

  const donate = () => {
    void openExternal?.open(DONATE_URL)
  }

  const openLegal = (url: string) => {
    void openExternal?.open(url)
  }

  const cardTransform = [
    { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [28, 0] }) },
    { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) },
  ]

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

      <View style={styles.center} pointerEvents="box-none">
        <Animated.View style={[styles.card, { opacity: progress, transform: cardTransform }]}>
          <Pressable
            ref={closeRef}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel={t("close")}
            hitSlop={8}
            {...focusRingProps}
            style={({ pressed }) => [styles.close, pressed ? styles.closePressed : null]}
          >
            <Icon icon={iconMap.Close} size="md" color={th.colors.text3} />
          </Pressable>

          <ScrollView
            style={styles.body}
            contentContainerStyle={styles.bodyContent}
            showsVerticalScrollIndicator={false}
            bounces={false}
          >
            <Brand size={40} />
            <Text variant="captionStrong" style={styles.eyebrow}>{t("eyebrow", { zwnj: ZWNJ })}</Text>
            <Text variant="body" style={styles.lede}>{t("lede")}</Text>

            <Pressable
              onPress={donate}
              accessibilityRole="button"
              accessibilityLabel={t("support_civfix_a11y")}
              {...focusRingProps}
              style={({ pressed }) => [styles.donate, pressed ? styles.donatePressed : null]}
            >
              <Text variant="headline" style={styles.donateText}>{t("support_civfix")}</Text>
              <Icon icon={iconMap.ArrowRight} size="md" color={th.colors.onAction} />
            </Pressable>

            <View style={styles.legalRow}>
              <Pressable
                onPress={() => openLegal(TERMS_URL)}
                accessibilityRole="link"
                accessibilityLabel={t("legal.terms_a11y")}
                hitSlop={6}
                {...focusRingProps}
                style={({ pressed }) => (pressed ? styles.legalPressed : null)}
              >
                <Text variant="captionStrong" style={styles.legalLink}>{t("legal.terms")}</Text>
              </Pressable>
              <Text variant="caption" style={styles.legalDot}>·</Text>
              <Pressable
                onPress={() => openLegal(PRIVACY_URL)}
                accessibilityRole="link"
                accessibilityLabel={t("legal.privacy_a11y")}
                hitSlop={6}
                {...focusRingProps}
                style={({ pressed }) => (pressed ? styles.legalPressed : null)}
              >
                <Text variant="captionStrong" style={styles.legalLink}>{t("legal.privacy")}</Text>
              </Pressable>
              <Text variant="caption" style={styles.legalDot}>·</Text>
              <Pressable
                onPress={() => openLegal(sourceUrl())}
                accessibilityRole="link"
                accessibilityLabel={t("legal.source_a11y")}
                hitSlop={6}
              {...focusRingProps}
              >
                <Text variant="captionStrong" style={styles.legalLink}>{t("legal.source")}</Text>
              </Pressable>
            </View>

            {offProductionHost ? (
              <Text variant="caption"
                style={styles.apiHost}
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
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: t.space["5"],
  },
  card: {
    width: "100%",
    maxWidth: 340,
    maxHeight: "86%",
    backgroundColor: t.colors.surface,
    borderRadius: t.radius.xl,
    overflow: "hidden",
    ...t.shadows.overlay,
  },
  body: {
    flexGrow: 0,
  },
  bodyContent: {
    paddingTop: t.space["8"],
    paddingHorizontal: t.space["6"],
    paddingBottom: t.space["6"],
  },
  close: {
    position: "absolute",
    top: 14,
    right: 14,
    width: 32,
    height: 32,
    borderRadius: t.radius.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: t.colors.fill,
    zIndex: 2,
  },
  closePressed: {
    opacity: 0.8,
    transform: [{ scale: 0.92 }],
  },
  eyebrow: {
    color: t.colors.text3,
    marginTop: -t.space["1"],
  },
  lede: {
    color: t.colors.text2,
    marginTop: t.space["4"],
    marginBottom: t.space["5"],
  },
  donate: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: t.space["2"],
    height: 50,
    borderRadius: t.radius.pill,
    backgroundColor: t.colors.action,
    ...t.shadows.pin,
  },
  donatePressed: {
    opacity: 0.95,
    transform: [{ scale: 0.98 }],
  },
  donateText: {
    color: t.colors.onAction,
  },
  legalRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: t.space["2"],
    marginTop: t.space["4"],
  },
  legalLink: {
    color: t.colors.text3,
    textDecorationLine: "underline",
  },
  legalPressed: {
    opacity: 0.6,
  },
  legalDot: {
    color: t.colors.text3,
  },
  apiHost: {
    textAlign: "center",
    color: t.colors.text3,
    marginTop: t.space["3"],
  },
}))
