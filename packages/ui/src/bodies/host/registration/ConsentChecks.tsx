import React from "react"
import { View, Pressable } from "react-native"
import {
  focusRingProps,
  makeThemedStyles,
  MIN_TOUCH_TARGET,
  HOVERED_OPACITY,
  webCursor,
  webHover,
  webTransition,
} from "../../../theme"
import { Text, TextLink } from "../../../typography"
import { useOpenExternal } from "../../../capabilities"
import { useT } from "../../../i18n"
import { PRIVACY_URL, TERMS_URL } from "../../../primitives/externalUrls"
import { CheckboxBox } from "../../../primitives/CheckboxBox"
import type { ConsentState } from "./consentModel"

export interface ConsentChecksProps {
  value: ConsentState
  onChange: (next: ConsentState) => void
  showHostContact?: boolean
  showSms?: boolean
  disabled?: boolean
}

function Row({
  checked,
  onToggle,
  disabled,
  a11yLabel,
  children,
  after,
}: {
  checked: boolean
  onToggle: () => void
  disabled: boolean
  a11yLabel: string
  children: React.ReactNode
  /** Links that complete the sentence: siblings of the checkbox, so screen readers and keyboards reach them. */
  after?: React.ReactNode
}) {
  const styles = useStyles()
  return (
    <View style={styles.rowLine}>
      <Pressable
        onPress={disabled ? undefined : onToggle}
        disabled={disabled}
        accessibilityRole="checkbox"
        accessibilityState={{ checked, disabled }}
        accessibilityLabel={a11yLabel}
        {...focusRingProps}
        style={(state) => [
          styles.row,
          after ? styles.rowShrink : styles.rowFill,
          webTransition,
          webCursor(disabled),
          webHover(state) && !disabled ? styles.rowHovered : null,
        ]}
      >
        <CheckboxBox checked={checked} />
        <Text variant="body" style={styles.label}>{children}</Text>
      </Pressable>
      {after}
    </View>
  )
}

export function ConsentChecks({
  value,
  onChange,
  showHostContact = true,
  showSms = false,
  disabled = false,
}: ConsentChecksProps) {
  const styles = useStyles()
  const { t } = useT("host-ticket")
  const openExternal = useOpenExternal()

  const openLegal = React.useCallback(
    (url: string) => {
      void openExternal?.open(url)
    },
    [openExternal],
  )

  return (
    <View style={styles.list}>
      <Row
        checked={value.terms}
        disabled={disabled}
        a11yLabel={t("consent.terms_a11y")}
        onToggle={() => onChange({ ...value, terms: !value.terms })}
        after={
          <Text variant="body" style={styles.links}>
            <TextLink variant="body" onPress={() => openLegal(TERMS_URL)}>
              {t("consent.terms_link")}
            </TextLink>
            {t("consent.terms_conjunction")}
            <TextLink variant="body" onPress={() => openLegal(PRIVACY_URL)}>
              {t("consent.privacy_link")}
            </TextLink>
            {t("consent.terms_trailing")}
          </Text>
        }
      >
        {t("consent.terms_lead").trim()}
      </Row>

      {showHostContact ? (
        <Row
          checked={value.hostContactOptIn}
          disabled={disabled}
          a11yLabel={t("consent.host_contact_a11y")}
          onToggle={() => onChange({ ...value, hostContactOptIn: !value.hostContactOptIn })}
        >
          {t("consent.host_contact")}
        </Row>
      ) : null}

      {showSms ? (
        <Row
          checked={value.smsOptIn}
          disabled={disabled}
          a11yLabel={t("consent.sms_a11y")}
          onToggle={() => onChange({ ...value, smsOptIn: !value.smsOptIn })}
        >
          {t("consent.sms")}
        </Row>
      ) : null}

    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  list: {
    gap: t.space["1"],
  },
  rowLine: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: t.space["1"],
  },
  row: {
    minHeight: MIN_TOUCH_TARGET,
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
    borderRadius: t.radius.sm,
  },
  rowFill: {
    flex: 1,
  },
  rowShrink: {
    flexShrink: 1,
  },
  rowHovered: {
    opacity: HOVERED_OPACITY,
  },
  label: {
    flexShrink: 1,
    color: t.colors.text,
  },
  links: {
    flexShrink: 1,
    color: t.colors.text,
  },
}))
