import React from "react"
import { motion } from "../theme"
import { useT } from "../i18n"
import { DetailTrailingButton } from "./DetailTrailingButton"
import type { DetailTrailingAction } from "./detailTrailingAction"
import { backPressDecision } from "./pageStackModel"
import { ScreenHeader } from "./ScreenHeader"

const BACK_PRESS_WINDOW_MS = motion.pagePop.duration

export interface DetailBarProps {
  title: string
  onBack: () => void
  showBack?: boolean
  leading?: "back" | "close"
  trailingAction?: DetailTrailingAction | null
}

export function DetailBar({
  title,
  onBack,
  showBack = true,
  leading = "back",
  trailingAction = null,
}: DetailBarProps) {
  const { t } = useT("nav")
  const lastBackRef = React.useRef<number | null>(null)
  const handleBack = React.useCallback(() => {
    const now = Date.now()
    if (backPressDecision(now, lastBackRef.current, BACK_PRESS_WINDOW_MS) === "ignore") return
    lastBackRef.current = now
    onBack()
  }, [onBack])
  return (
    <ScreenHeader
      title={title}
      onBack={showBack ? handleBack : undefined}
      backLabel={leading === "close" ? t("a11y.close") : t("a11y.back")}
      leading={leading}
      trailing={trailingAction ? <DetailTrailingButton action={trailingAction} /> : null}
      titleRole="label"
      titleProps={{ accessibilityRole: "header", "data-civfix-panel-heading": "", tabIndex: -1 }}
    />
  )
}
