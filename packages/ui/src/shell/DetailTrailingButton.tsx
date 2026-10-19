import React from "react"
import { iconMap } from "../typography"
import { useNavStore } from "../nav"
import { useT } from "../i18n"
import { IconButton } from "../primitives/IconButton"
import { HEADER_GLYPH_SIZE } from "../primitives/headerControls"
import type { DetailTrailingAction } from "./detailTrailingAction"

export interface DetailTrailingButtonProps {
  action: DetailTrailingAction | null
}

export function DetailTrailingButton({ action }: DetailTrailingButtonProps) {
  const push = useNavStore((s) => s.push)
  const { t } = useT("nav")
  if (!action) return null
  return (
    <IconButton
      icon={iconMap[action.icon]}
      glyph={HEADER_GLYPH_SIZE}
      accessibilityLabel={t(action.a11yKey)}
      onPress={() => push(action.push)}
    />
  )
}
