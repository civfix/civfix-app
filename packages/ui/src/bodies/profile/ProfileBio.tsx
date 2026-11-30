import React, { useState } from "react"
import { View, type StyleProp, type TextStyle, type ViewStyle } from "react-native"
import { Text, TextLink } from "../../typography"
import { useT } from "../../i18n"

/** Past this many characters a bio is clamped to four lines with "Show more", so the tabs stay on screen. */
const BIO_CLAMP_CHARS = 200
const BIO_CLAMP_LINES = 4

export function ProfileBio({
  bio,
  style,
  textStyle,
  centered = false,
}: {
  bio: string
  style?: StyleProp<ViewStyle>
  textStyle?: StyleProp<TextStyle>
  centered?: boolean
}) {
  const { t } = useT("profile-view")
  const [open, setOpen] = useState(false)
  const long = bio.length > BIO_CLAMP_CHARS
  return (
    <View style={[{ alignItems: centered ? "center" : "flex-start" }, style]}>
      <Text style={textStyle} numberOfLines={long && !open ? BIO_CLAMP_LINES : undefined}>
        {bio}
      </Text>
      {long ? (
        // The standalone link pins itself to the start edge; the wrapper is what centres it under a centred bio.
        <View>
          <TextLink variant="footnoteStrong" standalone onPress={() => setOpen((value) => !value)}>
            {open ? t("bio.less") : t("bio.more")}
          </TextLink>
        </View>
      ) : null}
    </View>
  )
}
