import React from "react"
import { Pressable, View, StyleSheet, useWindowDimensions, type TextStyle } from "react-native"
import { focusRingProps, makeThemedStyles, wordmarkColors, WORDMARK_LETTERS } from "@/theme"
import { Text } from "@civfix/ui"
import { useT } from "@civfix/ui/i18n"
import { retrySessionRestore, useBootGate } from "@/hooks/useBootGate"
import { LAUNCH_SCHEME } from "@/boot/launchTheme"

function wordmarkSize(width: number): number {
  return Math.max(72, Math.min(width * 0.22, 112))
}

/**
 * Held only while the session restores. It draws the same still wordmark as the native launch image, so the
 * hand-off from the OS splash is invisible; anything that moved here would replay an intro on every cold start.
 */
export function LoadingSplash() {
  const { t } = useT("mobile-branding")
  const { width } = useWindowDimensions()
  const { showNotice, showRetry } = useBootGate()
  const fontSize = wordmarkSize(width)

  return (
    <View style={styles.root}>
      <View style={styles.row} accessibilityRole="header" accessibilityLabel={t("a11y.brand_logo")}>
        {WORDMARK_LETTERS.map((char, i) => (
          <Text
            key={`${char}-${i}`}
            style={[styles.letter, { color: wordmarkColors[i], fontSize }]}
            accessibilityElementsHidden
            importantForAccessibility="no"
          >
            {char}
          </Text>
        ))}
      </View>
      {showNotice ? (
        <View style={styles.connecting} accessibilityLiveRegion="polite">
          <Text variant="footnote" style={styles.connectingText}>
            {t("boot.still_connecting")}
          </Text>
          {showRetry ? (
            <Pressable
              accessibilityRole="button"
              onPress={retrySessionRestore}
              {...focusRingProps}
              style={({ pressed }) => [styles.connectingAction, pressed ? styles.pressed : null]}
            >
              <Text variant="footnoteStrong" style={styles.connectingActionLabel}>
                {t("boot.retry")}
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  )
}

const styles = makeThemedStyles((t) => ({
  root: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: t.colors.bg,
    alignItems: "center",
    justifyContent: "center",
  },
  row: {
    flexDirection: "row",
    alignItems: "baseline",
  },
  letter: {
    fontFamily: t.fontFamily.brand,
    includeFontPadding: false,
  } as TextStyle,
  connecting: {
    position: "absolute",
    bottom: t.space["10"],
    alignItems: "center",
    gap: t.space["2"],
    paddingHorizontal: t.space["8"],
  },
  connectingText: {
    textAlign: "center",
    color: t.colors.text2,
  },
  // The splash paints in the launch scheme, so its one control spells out its ink instead of using the
  // live-themed Button, which would turn dark on this light ground.
  connectingAction: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: t.space["4"],
    borderRadius: t.radius.pill,
    backgroundColor: t.colors.fill,
  },
  connectingActionLabel: {
    color: t.colors.actionText,
  },
  pressed: { opacity: 0.82 },
})).for(LAUNCH_SCHEME)
