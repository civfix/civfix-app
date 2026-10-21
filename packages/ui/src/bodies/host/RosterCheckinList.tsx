import React, { useMemo } from "react"
import { View } from "react-native"
import type { EventRegistrationDTO, EventSlotDTO } from "@civfix/contract"
import { DELETED_USER_LABEL } from "@civfix/contract"
import { attendeeDisplayName, lastCheckedInSeat, nextCheckinSeat } from "@civfix/contract/host"
import { timeLabel } from "@civfix/contract/datetime"
import { Button, PersonRow } from "../../primitives"
import { joinParts } from "../../primitives/joinParts"
import { useLocale, useT } from "../../i18n"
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
  timeZone,
  ended,
}: {
  row: EventRegistrationDTO
  canCheckIn: boolean
  pending: boolean
  timeZone: string | undefined
  ended: boolean
  onCheckIn: (seatId: string) => void
  onUndo: (seatId: string) => void
}) {
  const { t } = useT("host-common")
  const { locale } = useLocale()
  const name = attendeeDisplayName(row, NAME_FALLBACKS)
  const checkedIn = row.checkedInAt != null
  const nextSeat = nextCheckinSeat(row)
  const undoSeat = lastCheckedInSeat(row)
  // Whether they arrived is a word on the person's line, not a lone green glyph: "Checked in 3:12 PM", or,
  // once the event is over, "Didn't check in".
  const arrival = checkedIn
    ? t("roster.checked_in_at", { time: timeLabel(row.checkedInAt as string, locale, timeZone) })
    : ended && row.waitlistPosition == null
      ? t("roster.not_checked_in")
      : null
  const meta = joinParts([
    arrival,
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
          canCheckIn && undoSeat ? (
            <Button
              label={t("roster.undo")}
              accessibilityLabel={t("roster.undo_a11y", { name })}
              variant="tertiary"
              size="compact"
              edge="end"
              disabled={pending}
              onPress={() => onUndo(undoSeat)}
            />
          ) : null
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
  /** After the event an unmarked row says "Didn't check in". */
  ended?: boolean
  canCheckIn: boolean
  pending: boolean
  onCheckIn: (seatId: string) => void
  onUndo: (seatId: string) => void
}

function rosterItemRenderer({ timeZone, ended = false, canCheckIn, pending, onCheckIn, onUndo }: RosterRowOptions) {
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
        timeZone={timeZone}
        ended={ended}
      />
    )
  }
}

export function useRosterItemRenderer({ timeZone, ended, canCheckIn, pending, onCheckIn, onUndo }: RosterRowOptions) {
  return useMemo(
    () => rosterItemRenderer({ timeZone, ended, canCheckIn, pending, onCheckIn, onUndo }),
    [timeZone, ended, canCheckIn, pending, onCheckIn, onUndo],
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
