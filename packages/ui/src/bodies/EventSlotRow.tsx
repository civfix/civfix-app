/**
 * One row of the attendee-facing slot board (`EventSlotsBlock`): the disclosure that opens the slot's
 * people, and beside it the one button that signs up, switches or gives the slot up.
 *
 * The disclosure is a sibling of the button, never its parent: react-native-web renders `Pressable` as a
 * `<button>`, and a nested button is invalid DOM the browser silently re-parents.
 */
import React, { memo, useCallback } from "react"
import { View, Pressable, StyleSheet } from "react-native"
import type { AttendeeDTO, CleanupAttendeesResponse, EventSlotDTO } from "@civfix/contract"
import { makeThemedStyles, useTheme, webCursorPointer, webHover, webTransition, focusRingProps } from "../theme"
import { Text, Icon, iconMap, TextLink } from "../typography"
import { Avatar, Button, PersonRow, SkeletonList, AVATAR_SIZE } from "../primitives"
import { useNavStore } from "../nav"
import { useLocale, useT } from "../i18n"
import { FACE_CAP, FACE_NAME_CAP, facePileOverflow, slotPeopleView, type SlotPeopleView } from "./slotPeopleVisibility"
import { slotRemaining, slotWindowRangeLabel, type SlotRowState } from "./eventSlotsModel"

type Translate = (key: string, options?: Record<string, unknown>) => string

/**
 * The row's capacity fact, or null when the state has nothing to say about counts.
 *
 * `open`/`switch` prefer the concrete "N spots left" over the vaguer "Open": a number is what decides
 * whether someone signs up now or later. "Open" stays only for a slot with no limit.
 */
function capacityLine(slot: EventSlotDTO, state: SlotRowState, owned: boolean, t: Translate): string | null {
  if (owned) return t("row.you_claimed")
  switch (state) {
    case "full":
      return t("row.full")
    case "readonly":
      return t("row.claimed_count", { count: slot.claimed })
    default: {
      const remaining = slotRemaining(slot)
      return remaining === null ? t("row.open") : t("row.remaining", { count: remaining })
    }
  }
}

/** The label a roster prints for one person. "You" wins over a real name for the viewer's own row. */
function personLabel(person: AttendeeDTO, viewerId: string | null, t: Translate): string {
  if (viewerId !== null && person.id === viewerId) return t("people.you")
  return person.name
}

function firstNameOf(label: string): string {
  const trimmed = label.trim()
  const cut = trimmed.indexOf(" ")
  return cut > 0 ? trimmed.slice(0, cut) : trimmed
}

/**
 * The viewer's own row first, everyone else in server order. A stable PARTITION, not a sort: the server's
 * ordering is meaningful (claim time) and re-sorting the whole list to lift one row would destroy it.
 */
function viewerFirst(people: readonly AttendeeDTO[], viewerId: string | null): AttendeeDTO[] {
  if (viewerId === null) return [...people]
  const mine = people.filter((p) => p.id === viewerId)
  if (mine.length === 0) return [...people]
  return [...mine, ...people.filter((p) => p.id !== viewerId)]
}

function SlotPeople({
  people,
  view,
  loading,
  errored,
  viewerId,
  hostLabel,
  onRetry,
  onViewAll,
}: {
  people: readonly AttendeeDTO[]
  view: SlotPeopleView
  loading: boolean
  errored: boolean
  viewerId: string | null
  hostLabel: string
  onRetry: () => void
  onViewAll: () => void
}) {
  const styles = useStyles()
  const { t } = useT("event-slots")

  if (loading) return <SkeletonList rows={2} kind="person" />
  if (errored) {
    return (
      <View style={styles.peopleNote}>
        <Text variant="footnote" style={styles.peopleState}>{t("people.error")}</Text>
        <TextLink variant="footnoteStrong" onPress={onRetry} standalone>
          {t("people.retry")}
        </TextLink>
      </View>
    )
  }
  if (view.shown === 0 && view.claimed === 0) {
    return <Text variant="footnote" style={[styles.peopleState, styles.peopleNote]}>{t("roster.empty_slot")}</Text>
  }
  if (view.shown === 0) {
    return (
      <View style={styles.peopleNote}>
        <Text variant="footnote" style={styles.peopleState}>
          {view.showGate ? t("people.gated_empty", { count: view.claimed }) : t("people.partial", { shown: 0, claimed: view.claimed })}
        </Text>
        {view.showGate ? null : (
          <TextLink variant="footnoteStrong" onPress={onViewAll} standalone accessibilityLabel={t("people.more_a11y")}>
            {t("people.more", { count: view.hidden })}
          </TextLink>
        )}
      </View>
    )
  }

  const ordered = viewerFirst(people, viewerId)
  return (
    <>
      {ordered.map((person, index) => (
        <PersonRow
          key={person.id}
          person={{
            id: person.id,
            name: person.name,
            handle: person.handle ?? null,
            avatarUrl: person.avatarUrl ?? null,
            avatar: person.avatar ?? null,
          }}
          nameLabel={personLabel(person, viewerId, t)}
          meta={person.role === "organizer" || person.role === "cohost" ? hostLabel : null}
          divider={index < ordered.length - 1}
          onPress={() => useNavStore.getState().push({ kind: "person", id: person.handle ?? person.id })}
          accessibilityLabel={t("people.view_profile_a11y", { name: person.name })}
        />
      ))}
      {view.hidden > 0 && view.access === "full" ? (
        <TextLink variant="footnoteStrong" onPress={onViewAll} standalone accessibilityLabel={t("people.more_a11y")}>
          {t("people.more", { count: view.hidden })}
        </TextLink>
      ) : null}
      {view.showGate ? (
        <Text variant="footnote" style={[styles.peopleState, styles.peopleNote]}>
          {t("people.partial", { shown: view.shown, claimed: view.claimed })}. {t("people.gated_hint")}
        </Text>
      ) : null}
    </>
  )
}

function SlotButton({
  slot,
  state,
  busy,
  pending,
  primary,
  onPress,
}: {
  slot: EventSlotDTO
  state: Exclude<SlotRowState, "readonly" | "full">
  busy: boolean
  pending: boolean
  primary: boolean
  onPress: () => void
}) {
  const { t } = useT("event-slots")
  if (state === "mine") {
    return (
      <Button
        variant="tertiary"
        size="compact"
        label={t("row.release")}
        accessibilityLabel={t("row.release_a11y", { title: slot.title })}
        onPress={onPress}
        disabled={busy}
        loading={pending}
      />
    )
  }
  const switching = state === "switch"
  return (
    <Button
      variant={primary ? "primary" : "secondary"}
      size="compact"
      label={t(switching ? "row.switch" : "row.claim")}
      accessibilityLabel={t(switching ? "row.switch_a11y" : "row.claim_a11y", { title: slot.title })}
      onPress={onPress}
      disabled={busy}
      loading={pending}
    />
  )
}

/** The collapsed row's first faces and first names, with a "+N" counted against what the row prints. */
function SlotFacePreview({
  slot,
  people,
  viewerId,
}: {
  slot: EventSlotDTO
  people: readonly AttendeeDTO[]
  viewerId: string | null
}) {
  const styles = useStyles()
  const { t } = useT("event-slots")
  const faces = people.slice(0, FACE_CAP)
  const previewNames = people
    .slice(0, FACE_NAME_CAP)
    .map((person) => firstNameOf(personLabel(person, viewerId, t)))
    .join(", ")
  const previewOverflow = facePileOverflow(slot.claimed, people.length)

  return (
    <View style={styles.facesRow}>
      <View style={styles.faces}>
        {faces.map((person, index) => (
          <View key={person.id} style={[styles.faceRing, index === 0 ? null : styles.faceOverlap]}>
            <Avatar
              name={person.name}
              seed={person.id}
              photoUrl={person.avatarUrl ?? null}
              gradient={person.avatar ?? null}
              size={AVATAR_SIZE.inline}
              decorative
            />
          </View>
        ))}
      </View>
      <Text variant="footnote" style={styles.facesNames} numberOfLines={1}>
        {previewOverflow > 0 ? t("row.faces_names_more", { names: previewNames, count: previewOverflow }) : previewNames}
      </Text>
    </View>
  )
}

// Memoized with slot-id handlers so a disclosure toggle or a parent re-render repaints only the rows whose
// props changed, not the whole board.
export const SlotRow = memo(function SlotRow({
  slot,
  state,
  busy,
  pending,
  mixedBoard,
  timeZone,
  showButton,
  primary = false,
  expanded,
  people,
  peopleScope,
  peopleLoading,
  peopleErrored,
  viewerId,
  hostLabel,
  divider,
  onToggle,
  onRetryPeople,
  onViewAll,
  onClaim,
}: {
  slot: EventSlotDTO
  state: SlotRowState
  /**
   * ANY claim is in flight, so EVERY row's button is disabled. The viewer's slot is a singular resource:
   * two overlapping PUTs resolve last-RESPONSE-wins, not last-request, so the cache can end up marking a
   * slot the server does not hold. Disabling only the tapped row would leave that race one tap wide.
   */
  busy: boolean
  /** THIS row is the one in flight: only its button shows the spinner. */
  pending: boolean
  mixedBoard: boolean
  timeZone: string | undefined
  /** A ticketed event hides the button until the viewer has registered; the disclosure stays live. */
  showButton: boolean
  /**
   * The board's only way in: one open slot for a viewer who is not going is the page's one primary action.
   * With several, each is one choice of equal weight, so none is filled (S33).
   */
  primary?: boolean
  expanded: boolean
  people: readonly AttendeeDTO[]
  peopleScope: CleanupAttendeesResponse["scope"] | undefined
  peopleLoading: boolean
  peopleErrored: boolean
  viewerId: string | null
  hostLabel: string
  divider: boolean
  onToggle: (slotId: string) => void
  onRetryPeople: () => void
  onViewAll: () => void
  /** Claim / switch / release. Absent for the two non-interactive states. */
  onClaim?: (slotId: string | null, tappedId: string, title: string) => void
}) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("event-slots")
  const { locale } = useLocale()
  const mine = state === "mine"
  // A done event renders `readonly`, but the viewer who worked that slot still sees it named as theirs,
  // so ownership keys off `slot.mine` while the button keys off the interactive `mine` state.
  const owned = mine || slot.mine === true
  const line = capacityLine(slot, state, owned, t)
  const description = slot.description?.trim() ?? ""
  const range = slotWindowRangeLabel(slot, locale, timeZone)
  const windowText = range ?? (mixedBoard ? t("row.any_time") : null)
  const view = slotPeopleView({ scope: peopleScope, claimed: slot.claimed, shown: people.length })
  const onDisclosurePress = useCallback(() => onToggle(slot.id), [onToggle, slot.id])
  const onPress = onClaim ? () => onClaim(mine ? null : slot.id, slot.id, slot.title) : undefined
  const button =
    showButton && onPress && (state === "open" || state === "switch" || state === "mine") ? (
      <SlotButton slot={slot} state={state} busy={busy} pending={pending} primary={primary} onPress={onPress} />
    ) : null

  const disclosureLabel = range
    ? t("row.window_count_a11y", { title: slot.title, range, count: slot.claimed })
    : t("row.expand_a11y", { title: slot.title, count: slot.claimed })

  return (
    <View style={[styles.row, divider ? styles.divider : null]}>
      <View style={styles.rowMain}>
        <Pressable
          onPress={onDisclosurePress}
          accessibilityRole="button"
          accessibilityState={{ expanded }}
          accessibilityLabel={disclosureLabel}
          accessibilityHint={t(expanded ? "row.collapse_hint" : "row.expand_hint")}
          {...focusRingProps}
          style={(pressState) => [
            styles.disclosure,
            webCursorPointer,
            webTransition,
            webHover(pressState) || pressState.pressed ? styles.disclosureActive : null,
          ]}
        >
          <Text variant="headline" style={styles.title} numberOfLines={2}>
            {slot.title}
          </Text>
          {description ? (
            <Text variant="footnote" style={styles.sub} numberOfLines={2}>
              {description}
            </Text>
          ) : null}
          <View style={styles.metaLine}>
            <Text variant="footnote" numeric style={styles.sub} numberOfLines={1}>
              {windowText ? `${windowText} · ` : null}
              <Text
                variant={owned || state === "full" ? "footnoteStrong" : "footnote"}
                color={owned || state === "full" ? th.colors.text : th.colors.text2}
              >
                {line}
              </Text>
            </Text>
            <Icon icon={expanded ? iconMap.ChevronUp : iconMap.ChevronDown} size="sm" color={th.colors.text2} />
          </View>
          {!expanded && people.length > 0 ? <SlotFacePreview slot={slot} people={people} viewerId={viewerId} /> : null}
        </Pressable>

        {button ? <View style={styles.buttonWrap}>{button}</View> : null}
      </View>

      {expanded ? (
        <View style={styles.people}>
          <SlotPeople
            people={people}
            view={view}
            loading={peopleLoading}
            errored={peopleErrored}
            viewerId={viewerId}
            hostLabel={hostLabel}
            onRetry={onRetryPeople}
            onViewAll={onViewAll}
          />
        </View>
      ) : null}
    </View>
  )
})

const useStyles = makeThemedStyles((t) => ({
  row: {
    paddingVertical: t.space["3"],
  },
  divider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: t.colors.separator,
  },
  rowMain: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: t.space["3"],
  },
  // The hover and press fill reaches 8 past the text on both sides, so the text keeps the list's edge.
  disclosure: {
    flex: 1,
    minWidth: 0,
    gap: t.space.hair,
    marginHorizontal: -t.space["2"],
    paddingHorizontal: t.space["2"],
    paddingVertical: t.space["1"],
    marginVertical: -t.space["1"],
    borderRadius: t.radius.sm,
  },
  disclosureActive: {
    backgroundColor: t.colors.fill,
  },
  title: {
    color: t.colors.text,
  },
  sub: {
    flexShrink: 1,
    color: t.colors.text2,
  },
  metaLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["1"],
    minWidth: 0,
  },
  facesRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["1"],
    marginTop: t.space["1"],
    marginLeft: -t.space.hair,
  },
  faces: {
    flexDirection: "row",
  },
  faceRing: {
    borderRadius: t.radius.pill,
    borderWidth: 2,
    borderColor: t.colors.bg,
  },
  faceOverlap: {
    marginLeft: -t.space["2"],
  },
  facesNames: {
    flexShrink: 1,
    color: t.colors.text2,
  },
  buttonWrap: {
    flexShrink: 0,
  },
  // The roster is indented one step so its rows read as this slot's people, not as more slots.
  people: {
    marginTop: t.space["2"],
    paddingLeft: t.space["4"],
  },
  peopleNote: {
    paddingVertical: t.space["2"],
    gap: t.space["1"],
  },
  peopleState: {
    color: t.colors.text2,
  },
}))
