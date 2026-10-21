import React, { memo, useCallback, useState } from "react"
import type { HostedEventDTO } from "@civfix/contract"
import { eventChip } from "@civfix/contract/datetime"
import { useTheme } from "../../../theme"
import { iconMap } from "../../../typography"
import type { IconName } from "../../../typography"
import { Button, IconButton, PopoverMenu, usePopoverAnchor } from "../../../primitives"
import type { AnchorRect, PopoverMenuItem } from "../../../primitives"
import { useEventWhen, useLocale, useT } from "../../../i18n"
import { EventFaceLines, EventRowFrame } from "../../EventRow"
import { formatHoursDisplay } from "../../formatHours"
import {
  hostedEventActions,
  hostedEventHasActions,
  hostedEventWhen,
  type HostedEventActions,
} from "./dashboardModel"
import { hasHostCapability } from "../../../data/hooks/host"
import { hostedEventFacts } from "../../../data/hostedEventFacts"

const CLOSED = "closed"

export type HostedEventWindow = "upcoming" | "past"

interface MenuEntry {
  flag: keyof HostedEventActions
  key: string
  label: string
  icon: IconName
  action: (event: HostedEventDTO) => void
}

export interface HostedEventRowProps {
  event: HostedEventDTO
  window: HostedEventWindow
  live: boolean
  now: Date
  onOpen: (event: HostedEventDTO) => void
  onCheckIn: (event: HostedEventDTO) => void
  onHostTools: (event: HostedEventDTO) => void
  onOpenChat: (event: HostedEventDTO) => void
  onAnnounce: (event: HostedEventDTO) => void
  onDuplicate: (event: HostedEventDTO) => void
  onEdit: (event: HostedEventDTO) => void
}

export const HostedEventRow = memo(function HostedEventRow({
  event,
  window: eventWindow,
  live,
  now,
  onOpen,
  onCheckIn,
  onHostTools,
  onOpenChat,
  onAnnounce,
  onDuplicate,
  onEdit,
}: HostedEventRowProps) {
  const th = useTheme()
  const { t } = useT("event-dashboard")
  const { locale } = useLocale()
  const [menuOpen, setMenuOpen] = useState<string>(CLOSED)
  const [menuRect, setMenuRect] = useState<AnchorRect | null>(null)
  const { ref: menuAnchorRef, measure: measureMenu } = usePopoverAnchor(setMenuRect)

  const actions = hostedEventActions(event, now)
  const hasMenu = hostedEventHasActions(actions)
  const canCheckIn = live && hasHostCapability(event, "check_in")

  const open = useCallback(() => onOpen(event), [event, onOpen])
  const checkIn = useCallback(() => onCheckIn(event), [event, onCheckIn])
  const openMenu = useCallback(() => {
    measureMenu()
    setMenuOpen("actions")
  }, [measureMenu])
  const close = useCallback(() => setMenuOpen(CLOSED), [])

  const run = useCallback(
    (action: (event: HostedEventDTO) => void) => () => {
      setMenuOpen(CLOSED)
      action(event)
    },
    [event],
  )

  const when = useEventWhen(hostedEventWhen(event))
  const { day, month } = eventChip(event.startsAt, locale, when.timeZone)
  const time = [when.dow, when.timeWithZone].filter(Boolean).join(" ")

  // The canonical event row; what it says is shared with the console's row (`hostedEventFacts`).
  const facts = hostedEventFacts(event, eventWindow, now)
  const lead = facts.lead ? t(facts.lead.key, facts.lead.values) : null
  const fact = facts.fact
    ? t(facts.fact.key, { ...facts.fact.values, hours: formatHoursDisplay(facts.hours ?? 0, locale) })
    : null

  const menuEntries: readonly MenuEntry[] = [
    { flag: "hostTools", key: "host-tools", label: t("events.host_tools"), icon: "ClipboardList", action: onHostTools },
    { flag: "edit", key: "edit", label: t("events.edit"), icon: "Pencil", action: onEdit },
    { flag: "chat", key: "chat", label: t("events.open_chat"), icon: "MessageCircle", action: onOpenChat },
    { flag: "announce", key: "announce", label: t("events.announce"), icon: "Megaphone", action: onAnnounce },
    { flag: "duplicate", key: "duplicate", label: t("events.duplicate"), icon: "Copy", action: onDuplicate },
  ]
  const items: PopoverMenuItem[] = menuEntries
    .filter((entry) => actions[entry.flag])
    .map(({ key, label, icon, action }) => ({ key, label, icon, onPress: run(action) }))

  return (
    <>
      <EventRowFrame
        onPress={open}
        accessibilityLabel={[event.title, lead, time, fact].filter(Boolean).join(", ")}
        trailing={
          canCheckIn ? (
            <Button
              variant="secondary"
              size="compact"
              label={t("events.check_in")}
              accessibilityLabel={t("events.check_in_a11y", { title: event.title })}
              onPress={checkIn}
            />
          ) : hasMenu ? (
            <IconButton
              ref={menuAnchorRef}
              icon={iconMap.Ellipsis}
              color={th.colors.text2}
              onPress={openMenu}
              accessibilityLabel={t("events.actions_a11y", { title: event.title })}
              accessibilityState={{ expanded: menuOpen !== CLOSED }}
            />
          ) : null
        }
      >
        <EventFaceLines
          title={event.title}
          day={day}
          month={month}
          lead={lead}
          leadTone={facts.leadTone}
          time={time}
          fact={fact}
        />
      </EventRowFrame>
      {hasMenu ? (
        <PopoverMenu
          visible={menuOpen === "actions"}
          anchorRect={menuRect}
          onClose={close}
          items={items}
        />
      ) : null}
    </>
  )
})
