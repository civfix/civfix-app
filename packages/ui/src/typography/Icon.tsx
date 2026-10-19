import React from "react"

/** Structural rather than lucide's own `LucideIcon`, so the public seam does not leak the dependency's internals. */
export type LucideIcon = React.ComponentType<{
  size?: number
  color?: string
  strokeWidth?: number
}>

/** sm sits inline with footnote/caption text and in chips, md in rows, buttons, inputs and menus, lg in the tab bar and toolbars. */
export const ICON_SIZE = { sm: 16, md: 20, lg: 24 } as const

export type IconSize = keyof typeof ICON_SIZE

const ICON_STROKE = 2

export interface IconProps {
  icon: LucideIcon
  size?: IconSize
  color?: string
}

export function Icon({ icon: IconCmp, size = "md", color }: IconProps) {
  return <IconCmp size={ICON_SIZE[size]} color={color} strokeWidth={ICON_STROKE} />
}
