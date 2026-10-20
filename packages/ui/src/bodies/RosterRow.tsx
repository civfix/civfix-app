import React, { useState } from "react"
import { View } from "react-native"
import type { PersonDTO } from "@civfix/contract"
import { makeThemedStyles, useTheme } from "../theme"
import { Text, iconMap } from "../typography"
import { ConfirmSheet, IconButton, PersonRow, PopoverMenu, usePopoverAnchor, LIST_LEADING } from "../primitives"
import type { PopoverMenuItem, AnchorRect } from "../primitives"

/** A destructive menu item's confirm: the question, its consequence, and the act (DECISIONS "One confirm"). */
export interface RosterRowConfirm {
  title: string
  body: string
  cancelLabel: string
  confirmLabel: string
  onConfirm: () => void
}

export interface RosterRowMenu {
  a11yLabel: string
  buildItems: (goToConfirm: (step: string) => void) => PopoverMenuItem[]
  confirms?: Record<string, RosterRowConfirm>
}

export interface RosterRowProps {
  person: PersonDTO
  onOpenPerson: (navId: string) => void
  openA11yLabel: string
  /** The person's part on this roster ("Owner", "Joined Oct 3"), read after the handle. */
  meta?: string | null
  nameSuffix?: React.ReactNode
  menu?: RosterRowMenu | null
  /** A failed action on this person, said on the row it happened to (an error is never only a toast). */
  error?: string | null
}

const CLOSED = "closed"
const ACTIONS = "actions"

/**
 * A person on a roster you may manage: the shared person row, with the manage menu as its one trailing
 * control. A destructive item opens the shared ConfirmSheet, so a removal is never one tap.
 */
export function RosterRow({ person, onOpenPerson, openA11yLabel, meta, nameSuffix, menu, error }: RosterRowProps) {
  const styles = useStyles()
  const th = useTheme()
  const [menuStep, setMenuStep] = useState<string>(CLOSED)
  const [menuRect, setMenuRect] = useState<AnchorRect | null>(null)
  const { ref: menuAnchorRef, measure: measureMenu } = usePopoverAnchor(setMenuRect)

  if (person.deleted) {
    return <PersonRow person={person} />
  }

  const navId = person.handle ?? person.id
  const actionItems = menu ? menu.buildItems(setMenuStep) : []
  const hasKebab = actionItems.length > 0
  const confirms = menu?.confirms ?? {}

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
      {error ? (
        <View style={styles.error} accessibilityLiveRegion="polite">
          <Text variant="footnote" color={th.colors.danger}>
            {error}
          </Text>
        </View>
      ) : null}
      {hasKebab ? (
        <>
          <PopoverMenu
            visible={menuStep === ACTIONS}
            anchorRect={menuRect}
            onClose={() => setMenuStep(CLOSED)}
            items={actionItems}
          />
          {Object.entries(confirms).map(([step, confirm]) => (
            <ConfirmSheet
              key={step}
              visible={menuStep === step}
              title={confirm.title}
              body={confirm.body}
              cancelLabel={confirm.cancelLabel}
              confirmLabel={confirm.confirmLabel}
              onCancel={() => setMenuStep(CLOSED)}
              onConfirm={() => {
                setMenuStep(CLOSED)
                confirm.onConfirm()
              }}
            />
          ))}
        </>
      ) : null}
    </>
  )
}

const useStyles = makeThemedStyles((t) => ({
  error: {
    paddingLeft: LIST_LEADING + t.space["3"],
    paddingBottom: t.space["2"],
  },
}))
