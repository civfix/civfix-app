import { View, Pressable } from "react-native"
import type { TFunction } from "i18next"
import type { ReplyToDTO } from "@civfix/contract"
import { alpha } from "../theme/alpha"
import { makeThemedStyles, webCursorPointer, focusRingProps, PRESSED_OPACITY } from "../theme"
import { Text } from "../typography"
import { useT } from "../i18n"
import { excerptOf } from "./quoteStrip"

export interface ReplyQuoteProps {
  replyTo: ReplyToDTO
  mine: boolean
  onPress?: (() => void) | undefined
  loading?: boolean
}

function replyQuoteParts(replyTo: ReplyToDTO, t: TFunction): { author: string; excerpt: string } {
  const author = replyTo.from?.displayName ?? t("bubble.reply_unknown_author")
  const excerpt =
    replyTo.deleted === true
      ? t("bubble.reply_deleted")
      : excerptOf(replyTo.excerpt) || t("bubble.reply_media")
  return { author, excerpt }
}

/** `t` is bound to `conversation`. */
export function replyQuoteA11yLabel(replyTo: ReplyToDTO, t: TFunction): string {
  const { author, excerpt } = replyQuoteParts(replyTo, t)
  return t("bubble.reply_quote_a11y", { name: author, excerpt })
}

export function ReplyQuote({ replyTo, mine, onPress, loading = false }: ReplyQuoteProps) {
  const styles = useStyles()
  const { t } = useT("conversation")
  const { author, excerpt } = replyQuoteParts(replyTo, t)
  const deleted = replyTo.deleted === true
  const inner = (
    <>
      <View style={styles.textCol}>
        <Text
          variant="caption"
          style={[styles.author, mine ? styles.authorMine : null]}
          numberOfLines={1}
        >
          {author}
        </Text>
        <Text
          variant="caption"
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
  const a11yLabel = replyQuoteA11yLabel(replyTo, t)
  if (!onPress) {
    return (
      <View
        accessible
        accessibilityRole="text"
        accessibilityLabel={a11yLabel}
        style={[
          styles.root,
          mine ? styles.rootMine : styles.rootTheirs,
          loading ? styles.loading : null,
        ]}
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
    paddingHorizontal: t.space["2"],
    borderRadius: t.radius.sm,
    marginBottom: t.space["1"],
    overflow: "hidden",
  },
  rootTheirs: {
    backgroundColor: t.colors.bgAlt,
  },
  rootMine: {
    backgroundColor: alpha(t.colors.onAccent, ON_BLOOM_QUOTE_BG_ALPHA),
  },
  textCol: {
    flex: 1,
    minWidth: 0,
  },
  author: {
    fontFamily: t.fontFamily.bodySemiBold,
    color: t.colors.text,
  },
  authorMine: {
    color: t.colors.onAccent,
  },
  excerpt: {
    marginTop: 2,
  },
  excerptTheirs: {
    color: t.colors.textMuted,
  },
  excerptMine: {
    color: alpha(t.colors.onAccent, ON_BLOOM_EXCERPT_ALPHA),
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
