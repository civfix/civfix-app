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
  surface?: "filled" | "overlay"
  expanded?: boolean
  ref?: React.Ref<RNView>
}

/** A root header's action (Your Feed's "+", the inbox's compose): a filled disc the size of the avatar beside it. */
export function HeaderIconButton({ icon, label, onPress, surface = "filled", expanded, ref }: HeaderIconButtonProps) {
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
