import React from "react"
import { View, Pressable } from "react-native"
import type { TicketTypeDTO } from "@civfix/contract"
import { focusRingProps, makeThemedStyles, useTheme, webCursor, webHover, webTransition } from "../../../theme"
import { Text, Icon, iconMap } from "../../../typography"
import { useT } from "../../../i18n"
import { ticketTypeSelectable } from "@civfix/contract/host"

export interface TicketTypePickerProps {
  ticketTypes: readonly TicketTypeDTO[]
  selectedId: string | null
  onSelect: (ticketTypeId: string) => void
  disabled?: boolean
}

export function TicketTypePicker({
  ticketTypes,
  selectedId,
  onSelect,
  disabled = false,
}: TicketTypePickerProps) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("host-ticket")

  if (ticketTypes.length === 0) return null

  return (
    <View
      style={styles.list}
      accessibilityRole="radiogroup"
      accessibilityLabel={t("picker.heading")}
    >
      {ticketTypes.map((type) => {
        const selected = type.id === selectedId
        const selectable = ticketTypeSelectable(type)
        const inert = disabled || !selectable
        const status = type.soldOut
          ? t("picker.sold_out")
          : !type.salesOpen
            ? t("picker.closed")
            : type.remaining != null
              ? t("picker.remaining", { count: type.remaining })
              : null
        return (
          <Pressable
            key={type.id}
            onPress={inert ? undefined : () => onSelect(type.id)}
            disabled={inert}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected, disabled: inert }}
            accessibilityLabel={type.name}
            {...focusRingProps}
            style={(state) => [
              styles.row,
              webTransition,
              webCursor(inert),
              selected ? styles.rowSelected : null,
              inert ? styles.rowInert : null,
              !inert && webHover(state) ? styles.rowHovered : null,
              state.pressed && !inert ? styles.rowPressed : null,
            ]}
          >
            <Icon
              icon={selected ? iconMap.CircleDot : iconMap.Circle}
              size="md"
              color={selected ? th.colors.action : th.colors.text3}
            />
            <View style={styles.meta}>
              <Text variant="headline" style={styles.name} numberOfLines={1}>
                {type.name}
              </Text>
              {type.description ? (
                <Text variant="caption" style={styles.description} numberOfLines={2}>
                  {type.description}
                </Text>
              ) : null}
              {status ? <Text variant="captionStrong" style={styles.status}>{status}</Text> : null}
            </View>
            {type.visibility === "access_code" ? (
              <Icon icon={iconMap.Lock} size="sm" color={th.colors.text3} />
            ) : null}
          </Pressable>
        )
      })}
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  list: {
    gap: t.space["2"],
  },
  row: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
    paddingHorizontal: t.space["3"],
    paddingVertical: t.space["2"],
    borderRadius: t.radius.lg,
    borderWidth: 1.5,
    borderColor: t.colors.separator,
    backgroundColor: t.colors.surface,
  },
  rowSelected: {
    borderColor: t.colors.action,
  },
  rowHovered: {
    borderColor: t.colors.outline,
  },
  rowPressed: {
    opacity: 0.9,
  },
  rowInert: {
    opacity: 0.55,
  },
  meta: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    color: t.colors.text,
  },
  description: {
    color: t.colors.text2,
    marginTop: t.space.hair,
  },
  status: {
    color: t.colors.text3,
    marginTop: t.space.hair,
  },
}))
