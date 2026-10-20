import React from "react"
import { DetailHeaderFrame } from "../shell/DetailHeaderFrame"
import { ScreenHeader } from "../shell/ScreenHeader"

export interface GroupWizardHeaderProps {
  title: string
  backLabel: string
  onBack: () => void
  trailing?: React.ReactNode
}

/** The create pages own their header (they are full-screen), drawn with the shared detail toolbar. */
export function GroupWizardHeader({ title, backLabel, onBack, trailing }: GroupWizardHeaderProps) {
  return (
    <DetailHeaderFrame>
      <ScreenHeader title={title} onBack={onBack} backLabel={backLabel} trailing={trailing} />
    </DetailHeaderFrame>
  )
}
