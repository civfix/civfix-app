import React, { useState } from "react"
import type { PersonDTO } from "@civfix/contract"
import { iconMap } from "../typography"
import { IconButton, PersonRow, PopoverMenu, usePopoverAnchor } from "../primitives"
import type { PopoverMenuItem, AnchorRect } from "../primitives"

export interface RosterRowMenu {
  a11yLabel: string
  buildItems: (goToConfirm: (step: string) => void) => PopoverMenuItem[]
  confirmSteps?: Record<string, PopoverMenuItem[]>
}

export interface RosterRowProps {
  person: PersonDTO
  onOpenPerson: (navId: string) => void
  openA11yLabel: string
  /** The person's part on this roster ("Owner", "Joined Oct 3"), read after the handle. */
  meta?: string | null
  nameSuffix?: React.ReactNode
  menu?: RosterRowMenu | null
}

const CLOSED = "closed"
const ACTIONS = "actions"

/**
 * A person on a roster you may manage: the shared person row, with the manage menu as its one trailing
 * control. The menu walks through its confirm steps in the same popover, so a removal is never one tap.
 */
export function RosterRow({ person, onOpenPerson, openA11yLabel, meta, nameSuffix, menu }: RosterRowProps) {
  const [menuStep, setMenuStep] = useState<string>(CLOSED)
  const [menuRect, setMenuRect] = useState<AnchorRect | null>(null)
  const { ref: menuAnchorRef, measure: measureMenu } = usePopoverAnchor(setMenuRect)

  if (person.deleted) {
    return <PersonRow person={person} />
  }

  const navId = person.handle ?? person.id
  const actionItems = menu ? menu.buildItems(setMenuStep) : []
  const hasKebab = actionItems.length > 0
  const confirmSteps = menu?.confirmSteps ?? {}

  const openMenu = () => {
    measureMenu()
    setMenuStep(ACTIONS)
  }

  return (
    <>
      <PersonRow
        person={person}
        meta={meta}
        nameSuffix={nameSuffix}
        onPress={() => onOpenPerson(navId)}
        accessibilityLabel={openA11yLabel}
        trailing={
          hasKebab ? (
            <IconButton
              ref={menuAnchorRef}
              icon={iconMap.Ellipsis}
              accessibilityLabel={menu?.a11yLabel ?? ""}
              expanded={menuStep !== CLOSED}
              onPress={openMenu}
            />
          ) : null
        }
      />
      {hasKebab ? (
        <>
          <PopoverMenu
            visible={menuStep === ACTIONS}
            anchorRect={menuRect}
            onClose={() => setMenuStep(CLOSED)}
            items={actionItems}
          />
          {Object.entries(confirmSteps).map(([step, items]) => (
            <PopoverMenu
              key={step}
              visible={menuStep === step}
              anchorRect={menuRect}
              onClose={() => setMenuStep(CLOSED)}
              items={items}
            />
          ))}
        </>
      ) : null}
    </>
  )
}
