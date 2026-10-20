import React from "react"
import { View, StyleSheet } from "react-native"
import type { TicketTypeDTO } from "@civfix/contract"
import { makeThemedStyles } from "../../../theme"
import { Text } from "../../../typography"
import { RadioOptionRow } from "../../../primitives/RadioOptionRow"
import { useT } from "../../../i18n"
import { ticketTypeSelectable } from "@civfix/contract/host"

export interface TicketTypePickerProps {
  ticketTypes: readonly TicketTypeDTO[]
  selectedId: string | null
  onSelect: (ticketTypeId: string) => void
  disabled?: boolean
}

/**
 * What the attendee signs up as, drawn as a form field (label, an outlined box of single choices): each
 * choice says what it involves and how many spots are left, and a full one stays in the list, unpressable,
 * so the attendee sees why it is not on offer.
 */
export function TicketTypePicker({ ticketTypes, selectedId, onSelect, disabled = false }: TicketTypePickerProps) {
  const styles = useStyles()
  const { t } = useT("host-ticket")

  if (ticketTypes.length === 0) return null

  return (
    <View>
      <Text variant="footnoteStrong" style={styles.label} nativeID="ticket-type-label">
        {t("picker.heading")}
      </Text>
      <View style={styles.box} accessibilityRole="radiogroup" aria-labelledby="ticket-type-label">
        {ticketTypes.map((type, index) => {
          const selectable = ticketTypeSelectable(type)
          const status = type.soldOut
            ? t("picker.sold_out")
            : !type.salesOpen
              ? t("picker.closed")
              : type.remaining != null
                ? t("picker.remaining", { count: type.remaining })
                : null
          const sub = [status, type.description?.trim() || null].filter(Boolean).join(" · ")
          return (
            <React.Fragment key={type.id}>
              {index > 0 ? <View style={styles.divider} /> : null}
              <RadioOptionRow
                label={type.visibility === "access_code" ? t("picker.with_code", { name: type.name }) : type.name}
                sub={sub || undefined}
                selected={type.id === selectedId}
                pending={false}
                disabled={disabled || !selectable}
                onPress={() => onSelect(type.id)}
              />
            </React.Fragment>
          )
        })}
      </View>
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  label: {
    marginBottom: t.space["2"],
  },
  box: {
    borderWidth: 1,
    borderColor: t.colors.outline,
    borderRadius: t.radius.md,
    overflow: "hidden",
    backgroundColor: t.colors.surface,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: t.colors.separator,
    marginLeft: t.space["4"],
  },
}))
