import React from "react"
import { View, Pressable } from "react-native"
import { makeThemedStyles, webCursor, webHover, focusRingProps, HOVERED_OPACITY, MIN_TOUCH_TARGET, PRESSED_OPACITY } from "../theme"
import { Text } from "../typography"
import { useT } from "../i18n"
import { Button } from "./Button"
import { CheckboxBox } from "./CheckboxBox"

export interface AgeConfirmationProps {
  confirmed: boolean
  onConfirmedChange: (next: boolean) => void
}

export function AgeConfirmation({ confirmed, onConfirmedChange }: AgeConfirmationProps) {
  const styles = useStyles()
  const { t } = useT("onboarding-age")
  const affirmation = t("affirmation")
  const [under13, setUnder13] = React.useState(false)

  const toggle = React.useCallback(() => {
    if (!confirmed) setUnder13(false)
    onConfirmedChange(!confirmed)
  }, [confirmed, onConfirmedChange])

  const declareUnder13 = React.useCallback(() => {
    setUnder13(true)
    if (confirmed) onConfirmedChange(false)
  }, [confirmed, onConfirmedChange])

  return (
    <View style={styles.wrap}>
      <Pressable
        onPress={toggle}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: confirmed }}
        accessibilityLabel={affirmation}
        {...focusRingProps}
        style={(state) => [
          styles.row,
          webCursor(),
          webHover(state) ? styles.rowHovered : null,
          state.pressed ? styles.rowPressed : null,
        ]}
      >
        <CheckboxBox checked={confirmed} />
        <Text variant="body" style={styles.label}>
          {affirmation}
        </Text>
      </Pressable>

      {under13 ? (
        <Text variant="footnote" style={styles.notice} accessibilityRole="alert" accessibilityLiveRegion="polite">
          {t("under13.message")}
        </Text>
      ) : (
        <View style={styles.underRow}>
          <Button label={t("under13.declare")} variant="tertiary" size="compact" onPress={declareUnder13} />
        </View>
      )}
    </View>
  )
}

// The checkbox box (22) plus the row gap: the under-13 line starts under the label, not under the box.
const LABEL_INSET = 22 + 12

const useStyles = makeThemedStyles((t) => ({
  wrap: {
    gap: t.space.hair,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: t.radius.sm,
  },
  rowHovered: {
    opacity: HOVERED_OPACITY,
  },
  rowPressed: {
    opacity: PRESSED_OPACITY,
  },
  label: {
    flex: 1,
  },
  underRow: {
    flexDirection: "row",
    paddingLeft: LABEL_INSET - t.space["3"],
  },
  notice: {
    color: t.colors.text2,
    paddingLeft: LABEL_INSET,
  },
}))
