import React from "react"
import { Pressable, StyleSheet, View } from "react-native"
import type { OrganizationRefDTO } from "@civfix/contract"
import { DELETED_USER_LABEL } from "@civfix/contract"
import { focusRingProps, makeThemedStyles, useTheme, webCursor, webHover, webTransition } from "../theme"
import { Text } from "../typography"
import { Avatar } from "./Avatar"
import { CheckboxBox, type SelectionTone } from "./CheckboxBox"
import { LIST_LEADING } from "./ListRow"
import { OrgAffiliationBadge } from "./OrgAffiliationBadge"
import { VerifiedBadge } from "./VerifiedBadge"

/** Avatar sizes by role, so a person is drawn at the same size wherever the same job is done. */
export const AVATAR_SIZE = {
  /** Inside a line of text: a slot roster, a byline embed. */
  inline: 24,
  /** A compact list where the name is the only line. */
  compact: 32,
  /** Every person list row. */
  row: LIST_LEADING,
  /** The profile header. */
  hero: 64,
} as const

export interface PersonRowPerson {
  id: string
  name: string
  handle?: string | null
  avatarUrl?: string | null
  avatar?: readonly [string, string] | null
  official?: boolean
  organization?: OrganizationRefDTO | null
  deleted?: boolean
}

export interface PersonRowProps {
  person: PersonRowPerson
  /** What the name line says when it is not the person's name ("You" on a ranked list); the avatar keeps the name. */
  nameLabel?: string
  /**
   * A fact the list exists to show, read after the handle ("Joined Oct 3", "Co-host"). The handle stays
   * first because it is what tells two people with one name apart.
   */
  meta?: string | null
  /** Sits right after the name: a role chip on a roster. */
  nameSuffix?: React.ReactNode
  /** Before the avatar: a rank on the leaderboard. */
  leading?: React.ReactNode
  /**
   * At most one control, chosen by the list's job: Follow where people are discovered, the one action a
   * list exists for (Unblock, Check in), a value on a ranked list, a menu on a roster you manage, a check in
   * a picker. Never a chevron: the avatar already says the row opens a person.
   */
  trailing?: React.ReactNode
  onPress?: () => void
  /** A picker row: the whole row toggles, and the trailing slot is the shared checkbox. */
  selectable?: boolean
  selected?: boolean
  /** The picker check's colour: `messaging` when the row picks a chat's members. */
  selectTone?: SelectionTone
  accessibilityLabel?: string
  accessibilityHint?: string
  /** A hairline under the row; off for the last row of a group or a row inside a sheet's own list. */
  divider?: boolean
  /** Rows in a list that owns no gutter (a sheet body, a full-bleed FlatList) bring their own 16pt. */
  inset?: "none" | "gutter"
  testID?: string
}

/**
 * The one person row. Every list of people draws a person with this anatomy: a 40pt avatar, the name in
 * `headline` with its verified and organization marks, then `@handle` (plus one list-specific fact) as a
 * `footnote`, and at most one trailing control. The control is a sibling of the pressable, never inside it,
 * so a Follow tap cannot also open the profile and web never nests a button in a button.
 */
export const PersonRow = React.memo(function PersonRow({
  person,
  nameLabel,
  meta,
  nameSuffix,
  leading,
  trailing,
  onPress,
  selectable = false,
  selected = false,
  selectTone = "action",
  accessibilityLabel,
  accessibilityHint,
  divider = true,
  inset = "none",
  testID,
}: PersonRowProps) {
  const styles = useStyles()
  const th = useTheme()
  const frame = [styles.row, inset === "gutter" ? styles.gutter : null, divider ? styles.divider : null]

  if (person.deleted) {
    return (
      <View style={frame} testID={testID}>
        {leading}
        <Avatar name={DELETED_USER_LABEL} seed={person.id} size={AVATAR_SIZE.row} decorative />
        <View style={styles.copy}>
          <Text variant="headline" color={th.colors.text2} numberOfLines={1}>
            {DELETED_USER_LABEL}
          </Text>
        </View>
      </View>
    )
  }

  const subParts = [person.handle ? `@${person.handle}` : null, meta?.trim() || null].filter(
    (part): part is string => !!part,
  )

  const body = (
    <>
      {leading}
      <Avatar
        name={person.name}
        seed={person.id}
        photoUrl={person.avatarUrl ?? null}
        gradient={person.avatar ?? null}
        size={AVATAR_SIZE.row}
        decorative
      />
      <View style={styles.copy}>
        <View style={styles.nameLine}>
          <Text variant="headline" numberOfLines={1} style={styles.name}>
            {nameLabel ?? person.name}
          </Text>
          {person.official ? <VerifiedBadge size="sm" /> : null}
          {person.organization ? (
            <OrgAffiliationBadge organization={person.organization} size="sm" interactive={false} />
          ) : null}
          {nameSuffix}
        </View>
        {subParts.length > 0 ? (
          <Text variant="footnote" numberOfLines={1} style={styles.sub}>
            {subParts.join(" · ")}
          </Text>
        ) : null}
      </View>
      {selectable ? <CheckboxBox checked={selected} tone={selectTone} /> : null}
    </>
  )

  return (
    <View style={frame} testID={testID}>
      {onPress ? (
        <Pressable
          onPress={onPress}
          accessibilityRole={selectable ? "checkbox" : "button"}
          accessibilityState={selectable ? { checked: selected } : undefined}
          accessibilityLabel={accessibilityLabel ?? nameLabel ?? person.name}
          accessibilityHint={accessibilityHint}
          {...focusRingProps}
          style={(state) => [
            styles.main,
            webTransition,
            webCursor(false),
            webHover(state) || state.pressed ? styles.active : null,
          ]}
        >
          {body}
        </Pressable>
      ) : (
        <View style={styles.main} accessible accessibilityLabel={accessibilityLabel ?? person.name}>
          {body}
        </View>
      )}
      {trailing ? <View style={styles.trailing}>{trailing}</View> : null}
    </View>
  )
})

export function PersonRowSkeleton({ divider = true }: { divider?: boolean }) {
  const styles = useStyles()
  return (
    <View style={[styles.row, divider ? styles.divider : null]}>
      <View style={styles.skeletonAvatar} />
      <View style={styles.copy}>
        <View style={[styles.skeletonLine, styles.skeletonName]} />
        <View style={[styles.skeletonLine, styles.skeletonHandle]} />
      </View>
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
    minHeight: 64,
  },
  // Margin, not padding, so the hairline under the row starts at the text edge like every list divider.
  gutter: {
    marginHorizontal: t.space["4"],
  },
  divider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: t.colors.separator,
  },
  main: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
    alignSelf: "stretch",
    paddingVertical: t.space["3"],
    // The press fill reaches 8pt past the text edge so it reads as the row, while the avatar stays on the gutter.
    paddingHorizontal: t.space["2"],
    marginHorizontal: -t.space["2"],
    borderRadius: t.radius.sm,
  },
  active: {
    backgroundColor: t.colors.fill,
  },
  copy: {
    flex: 1,
    minWidth: 0,
    gap: t.space.hair,
  },
  nameLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["1"],
    minWidth: 0,
  },
  name: {
    flexShrink: 1,
    color: t.colors.text,
  },
  sub: {
    color: t.colors.text2,
  },
  trailing: {
    flexShrink: 0,
  },
  skeletonAvatar: {
    width: AVATAR_SIZE.row,
    height: AVATAR_SIZE.row,
    borderRadius: t.radius.pill,
    backgroundColor: t.colors.fill,
  },
  skeletonLine: {
    height: t.space["3"],
    borderRadius: t.radius.xs,
    backgroundColor: t.colors.fill,
  },
  skeletonName: { width: "45%" },
  skeletonHandle: { width: "30%", marginTop: t.space["1"] },
}))
