import React, { useMemo } from "react"
import { View } from "react-native"
import type { EventRegistrationDTO, EventSlotDTO } from "@civfix/contract"
import { DELETED_USER_LABEL } from "@civfix/contract"
import { attendeeDisplayName, lastCheckedInSeat, nextCheckinSeat } from "@civfix/contract/host"
import { makeThemedStyles, useTheme } from "../../theme"
import { TextLink, Icon, iconMap } from "../../typography"
import { Button, PersonRow } from "../../primitives"
import { joinParts } from "../../primitives/joinParts"
import { useT } from "../../i18n"
import { SlotGroupHeader } from "../SlotGroupHeader"
import { rosterListKey } from "../rosterSlotGroups"
import { rosterCheckinItems, type RosterCheckinItem } from "./rosterListModel"

const NAME_FALLBACKS = { guest: "", deleted: DELETED_USER_LABEL }

const RosterCheckinRow = React.memo(function RosterCheckinRow({
  row,
  canCheckIn,
  pending,
  onCheckIn,
  onUndo,
}: {
  row: EventRegistrationDTO
  canCheckIn: boolean
  pending: boolean
  onCheckIn: (seatId: string) => void
  onUndo: (seatId: string) => void
}) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("host-common")
  const name = attendeeDisplayName(row, NAME_FALLBACKS)
  const checkedIn = row.checkedInAt != null
  const nextSeat = nextCheckinSeat(row)
  const undoSeat = lastCheckedInSeat(row)
  const meta = joinParts([
    row.ticketTypeName ?? null,
    row.seatCount > 1 ? t("roster.seats", { count: row.seatCount }) : null,
    row.kind === "guest" ? t("roster.guest") : null,
    row.waitlistPosition != null
      ? t("roster.waitlist_position", { position: row.waitlistPosition })
      : null,
  ])

  return (
    <PersonRow
      person={{
        id: row.person?.id ?? row.id,
        name,
        handle: row.person?.handle ?? null,
        avatarUrl: row.person?.avatarUrl ?? null,
        avatar: row.person?.avatar ?? null,
      }}
      meta={meta}
      trailing={
        checkedIn ? (
          <View style={styles.checkedIn}>
            <Icon icon={iconMap.UserCheck} size="sm" color={th.colors.success} />
            {canCheckIn && undoSeat ? (
              <TextLink
                variant="footnoteStrong"
                standalone
                disabled={pending}
                onPress={() => onUndo(undoSeat)}
                accessibilityLabel={t("roster.undo_a11y", { name })}
              >
                {t("roster.undo")}
              </TextLink>
            ) : null}
          </View>
        ) : canCheckIn && nextSeat ? (
          <Button
            label={t("roster.check_in")}
            accessibilityLabel={t("roster.check_in_a11y", { name })}
            variant="secondary"
            size="compact"
            disabled={pending}
            onPress={() => onCheckIn(nextSeat)}
          />
        ) : null
      }
    />
  )
})

export function useRosterListItems(
  rows: readonly EventRegistrationDTO[],
  slots: readonly EventSlotDTO[],
): RosterCheckinItem[] {
  const { t } = useT("event-slots")
  return useMemo(() => rosterCheckinItems(rows, slots, t("roster.unassigned")), [rows, slots, t])
}

export interface RosterRowOptions {
  timeZone: string | undefined
  canCheckIn: boolean
  pending: boolean
  onCheckIn: (seatId: string) => void
  onUndo: (seatId: string) => void
}

function rosterItemRenderer({ timeZone, canCheckIn, pending, onCheckIn, onUndo }: RosterRowOptions) {
  return function renderRosterItem({ item }: { item: RosterCheckinItem }) {
    if (item.kind === "slot-header") {
      return (
        <SlotGroupHeader
          key={rosterListKey(item)}
          title={item.title}
          claimed={item.claimed}
          capacity={item.capacity}
          startsAt={item.startsAt}
          endsAt={item.endsAt}
          timeZone={timeZone}
        />
      )
    }
    if (item.kind === "slot-empty") return null
    return (
      <RosterCheckinRow
        key={rosterListKey(item)}
        row={item.person}
        canCheckIn={canCheckIn}
        pending={pending}
        onCheckIn={onCheckIn}
        onUndo={onUndo}
      />
    )
  }
}

export function useRosterItemRenderer({ timeZone, canCheckIn, pending, onCheckIn, onUndo }: RosterRowOptions) {
  return useMemo(
    () => rosterItemRenderer({ timeZone, canCheckIn, pending, onCheckIn, onUndo }),
    [timeZone, canCheckIn, pending, onCheckIn, onUndo],
  )
}

export interface RosterCheckinListProps extends RosterRowOptions {
  rows: readonly EventRegistrationDTO[]
  slots: readonly EventSlotDTO[]
}

export function RosterCheckinList({ rows, slots, ...rowOptions }: RosterCheckinListProps) {
  const items = useRosterListItems(rows, slots)
  const renderItem = useRosterItemRenderer(rowOptions)
  return <View>{items.map((item) => renderItem({ item }))}</View>
}

const useStyles = makeThemedStyles((t) => ({
  checkedIn: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
  },
}))
