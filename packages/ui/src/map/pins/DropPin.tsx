import React from "react"
import { View } from "react-native"
import { useTheme, pinShadow } from "../../theme"
import { PinSvg } from "./PinSvg"
import { DROP_PIN_GLYPH } from "./glyphs"

const DROP_PIN_SIZE = 52

export const DropPin = React.memo(function DropPin({ size = DROP_PIN_SIZE }: { size?: number }) {
  const t = useTheme()
  return (
    <View style={pinShadow(t)}>
      <PinSvg fill={t.colors.action} glyph={DROP_PIN_GLYPH} size={size} />
    </View>
  )
})
