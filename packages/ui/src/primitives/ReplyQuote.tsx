import React from "react"
import { View, Pressable } from "react-native"
import { avatarGradient, type ReplyToDTO } from "@civfix/contract"
import { alpha } from "../theme/alpha"
import { makeThemedStyles, useTheme, webCursorPointer, focusRingProps, PRESSED_OPACITY, type Theme } from "../theme"
import { Text } from "../typography"
import { useT } from "../i18n"
import { QUOTE_ACCENT_LINE, excerptOf } from "./quoteStrip"

export interface ReplyQuoteProps {
  replyTo: ReplyToDTO
  mine: boolean
  onPress?: () => void
  loading?: boolean
}

function quoteAccent(replyTo: ReplyToDTO, mine: boolean, th: Theme): string {
  if (mine) return th.colors.onAction
  if (replyTo.from) return avatarGradient(replyTo.from.id)[0]
  return th.colors.text2
}

export function ReplyQuote({ replyTo, mine, onPress, loading = false }: ReplyQuoteProps) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("conversation")
  const author = replyTo.from?.displayName ?? t("bubble.reply_unknown_author")
  const deleted = replyTo.deleted === true
  const excerptBody = excerptOf(replyTo.excerpt)
  const excerpt = deleted ? t("bubble.reply_deleted") : excerptBody || t("bubble.reply_media")
  const accent = quoteAccent(replyTo, mine, th)
  const inner = (
    <>
      <View style={[styles.accentLine, { backgroundColor: accent }]} />
      <View style={styles.textCol}>
        <Text variant="captionStrong" style={[styles.author, { color: accent }]} numberOfLines={1}>
          {author}
        </Text>
        <Text variant="caption"
          style={[
            styles.excerpt,
            mine ? styles.excerptMine : styles.excerptTheirs,
            deleted ? styles.excerptDeleted : null,
          ]}
          numberOfLines={1}
        >
          {excerpt}
        </Text>
      </View>
    </>
  )
  const a11yLabel = t("bubble.reply_quote_a11y", { name: author, excerpt })
  if (!onPress) {
    return (
      <View
        accessible
        accessibilityRole="text"
        accessibilityLabel={a11yLabel}
        style={[styles.root, mine ? styles.rootMine : styles.rootTheirs, loading ? styles.loading : null]}
      >
        {inner}
      </View>
    )
  }
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={a11yLabel}
      {...focusRingProps}
      style={({ pressed }) => [
        styles.root,
        mine ? styles.rootMine : styles.rootTheirs,
        webCursorPointer,
        pressed ? styles.pressed : null,
        loading ? styles.loading : null,
      ]}
    >
      {inner}
    </Pressable>
  )
}

const ON_BLOOM_QUOTE_BG_ALPHA = 0.18
const ON_BLOOM_EXCERPT_ALPHA = 0.85

const useStyles = makeThemedStyles((t) => ({
  root: {
    flexDirection: "row",
    alignSelf: "stretch",
    gap: t.space["2"],
    paddingVertical: t.space["1"],
    paddingLeft: t.space["2"],
    paddingRight: t.space["3"],
    borderRadius: t.radius.sm,
    marginBottom: t.space["1"],
    overflow: "hidden",
  },
  rootTheirs: {
    backgroundColor: t.colors.fill,
  },
  rootMine: {
    backgroundColor: alpha(t.colors.onAction, ON_BLOOM_QUOTE_BG_ALPHA),
  },
  accentLine: QUOTE_ACCENT_LINE,
  textCol: {
    flex: 1,
    minWidth: 0,
  },
  author: {
    color: t.colors.text,
  },
  excerpt: {
    color: t.colors.text,
    marginTop: t.space.hair,
  },
  excerptTheirs: {
    color: t.colors.text2,
  },
  excerptMine: {
    color: alpha(t.colors.onAction, ON_BLOOM_EXCERPT_ALPHA),
  },
  excerptDeleted: {
    fontStyle: "italic",
  },
  pressed: {
    opacity: PRESSED_OPACITY,
  },
  loading: {
    opacity: 0.5,
  },
}))
