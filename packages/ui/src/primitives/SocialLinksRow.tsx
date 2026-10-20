import React from "react"
import { Pressable, View, type StyleProp, type ViewStyle } from "react-native"
import { SOCIAL_PLATFORM_LABELS, socialLinkUrl, type SocialLinks } from "@civfix/contract"
import {
  MIN_TOUCH_TARGET,
  focusRingProps,
  makeThemedStyles,
  useTheme,
  webCursor,
  webHover,
  webTransition,
} from "../theme"
import { useOpenExternal } from "../capabilities"
import { useT } from "../i18n"
import { ICON_SIZE } from "../typography"
import { SocialGlyph } from "./SocialGlyph"
import { useToast } from "./toastContext"
import { presentSocialPlatforms } from "./socialLinksModel"

const SOCIAL_LINK_HIT_SIZE = MIN_TOUCH_TARGET
const SOCIAL_LINK_GLYPH_SIZE = ICON_SIZE.md

export interface SocialLinksRowProps {
  links: SocialLinks | null | undefined
  style?: StyleProp<ViewStyle>
}

export function SocialLinksRow({ links, style }: SocialLinksRowProps) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("profile-view")
  const openExternal = useOpenExternal()
  const toast = useToast()
  const present = presentSocialPlatforms(links)
  if (present.length === 0) return null
  return (
    <View style={[styles.row, style]}>
      {present.map(({ platform, value }) => {
        const url = socialLinkUrl(platform, value)
        return (
          <Pressable
            key={platform}
            onPress={() => {
              const failed = () => toast.show(t("social.link_failed"), { variant: "error" })
              if (!openExternal) {
                failed()
                return
              }
              void openExternal.open(url).catch(failed)
            }}
            accessibilityRole="link"
            accessibilityLabel={t("social.link_a11y", { platform: SOCIAL_PLATFORM_LABELS[platform] })}
            {...focusRingProps}
            style={(state) => [
              styles.button,
              webTransition,
              webCursor(),
              webHover(state) ? styles.buttonHovered : null,
              state.pressed ? styles.buttonPressed : null,
            ]}
          >
            <SocialGlyph
              platform={platform}
              size={SOCIAL_LINK_GLYPH_SIZE}
              color={th.colors.text2}
            />
          </Pressable>
        )
      })}
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
  },
  // A bare glyph in a 44pt target, like every other icon button on a plain surface: a filled circle around
  // a brand mark read as one more tinted tile (S43).
  button: {
    width: SOCIAL_LINK_HIT_SIZE,
    height: SOCIAL_LINK_HIT_SIZE,
    borderRadius: SOCIAL_LINK_HIT_SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonHovered: {
    backgroundColor: t.colors.fill,
  },
  buttonPressed: {
    backgroundColor: t.colors.fill,
  },
}))
