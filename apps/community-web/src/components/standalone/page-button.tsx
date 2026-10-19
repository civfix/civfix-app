"use client"

import * as React from "react"
import { Button, type ButtonProps } from "@civfix/ui"

/**
 * The app's Button on a prerendered page. Its colours come from the theme, which the static export can only
 * know after hydration, and hydration keeps the prerender's light-scheme classes; mounting it after
 * hydration draws it in the viewer's scheme. The placeholder holds the button's height so nothing shifts.
 */
export function PageButton(props: ButtonProps) {
  const [mounted, setMounted] = React.useState(false)
  React.useEffect(() => setMounted(true), [])
  return mounted ? <Button {...props} /> : <span aria-hidden="true" className="inline-block h-12" />
}
