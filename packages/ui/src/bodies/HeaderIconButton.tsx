import React from "react"
import type { View as RNView } from "react-native"
import { iconMap, type IconName } from "../typography"
import { IconButton } from "../primitives/IconButton"
import { HEADER_GLYPH_SIZE } from "../primitives/headerControls"

export interface HeaderIconButtonProps {
  icon: IconName
  label: string
  onPress: () => void
  /** `overlay` only where the header floats over the map or a photo. */
  surface?: "plain" | "overlay"
  expanded?: boolean
  ref?: React.Ref<RNView>
}

export function HeaderIconButton({ icon, label, onPress, surface = "plain", expanded, ref }: HeaderIconButtonProps) {
  return (
    <IconButton
      ref={ref}
      icon={iconMap[icon]}
      glyph={HEADER_GLYPH_SIZE}
      surface={surface}
      accessibilityLabel={label}
      onPress={onPress}
      expanded={expanded}
    />
  )
}
