import React from "react"
import { Pressable } from "react-native"
import type { TFunction } from "i18next"
import type { UserMentionDTO } from "@civfix/contract"
import { focusRingProps, makeThemedStyles, stopPress, useTheme, webCursor } from "../../theme"
import { Text } from "../../typography"
import { POST_BODY_CLAMP_LINES, splitPostBodyMentions } from "../postCardModel"

export interface PostTextProps {
  body: string
  mentions?: readonly UserMentionDTO[]
  t: TFunction
  onOpenPerson: (personId: string) => void
  /** A long body in a list folds to ten lines with Show more; the open post never clamps. */
  clamp?: boolean
  muted?: boolean
}

/** A post's words: `body` type everywhere it appears, with each @mention a link in the headline weight. */
export function PostText({ body, mentions, t, onOpenPerson, clamp = false, muted = false }: PostTextProps) {
  const styles = useStyles()
  const th = useTheme()
  const [expanded, setExpanded] = React.useState(false)
  const segments = React.useMemo(() => splitPostBodyMentions(body, mentions), [body, mentions])
  if (segments.length === 0) return null
  const clamped = clamp && !expanded
  return (
    <>
      <Text
        variant="body"
        color={muted ? th.colors.text2 : th.colors.text}
        numberOfLines={clamped ? POST_BODY_CLAMP_LINES : undefined}
      >
        {segments.map((segment, index) =>
          segment.kind === "mention" ? (
            <Text
              key={`${segment.userId}-${index}`}
              variant="headline"
              color={th.colors.actionText}
              accessibilityRole="link"
              accessibilityLabel={t("post_card.profile_a11y", { name: segment.handle })}
              onPress={(event) => {
                stopPress(event)
                onOpenPerson(segment.userId)
              }}
            >
              {segment.text}
            </Text>
          ) : (
            segment.text
          ),
        )}
      </Text>
      {clamped ? (
        <Pressable
          onPress={(event) => {
            stopPress(event)
            setExpanded(true)
          }}
          accessibilityRole="button"
          accessibilityLabel={t("post_card.show_more")}
          hitSlop={6}
          {...focusRingProps}
          style={(state) => [styles.showMore, webCursor(false), state.pressed ? styles.pressed : null]}
        >
          <Text variant="headline">{t("post_card.show_more")}</Text>
        </Pressable>
      ) : null}
    </>
  )
}

const useStyles = makeThemedStyles((t) => ({
  showMore: {
    alignSelf: "flex-start",
    paddingVertical: t.space["1"],
  },
  pressed: {
    opacity: 0.62,
  },
}))
