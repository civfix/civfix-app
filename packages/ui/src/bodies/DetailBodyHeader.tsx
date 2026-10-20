import React from "react"
import { DetailHeaderFrame } from "../shell/DetailHeaderFrame"
import { ScreenHeader } from "../shell/ScreenHeader"

/**
 * How the title is announced. `heading`: the level-1 page heading. `label`: a plain label, for a body
 * whose content carries its own heading.
 */
export type DetailBodyCompactTitle = "heading" | "label"

export interface DetailBodyHeaderProps {
  title: string
  backLabel: string
  onBack: () => void
  compactTitle: DetailBodyCompactTitle
}

/** A body that owns its header (thread, person) renders the shared detail toolbar, in every layout. */
export function DetailBodyHeader({ title, backLabel, onBack, compactTitle }: DetailBodyHeaderProps) {
  return (
    <DetailHeaderFrame>
      <ScreenHeader title={title} onBack={onBack} backLabel={backLabel} titleRole={compactTitle} />
    </DetailHeaderFrame>
  )
}
