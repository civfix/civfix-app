import React from "react"
import { View, Image, StyleSheet } from "react-native"
import { makeThemedStyles, useTheme, headingLevel } from "../theme"
import { Text, Icon, iconMap } from "../typography"
import type { IconName } from "../typography"
import { AVATAR_SIZE, ListRow, RowIcon, SectionHeader } from "../primitives"

/**
 * One info screen for every room. From the top: what the room is (a group's own identity, or the event or
 * report it belongs to drawn as that entity's canonical row), the room's actions as plain rows, then the
 * people in it under a heading that carries the count, and the one destructive action last. A DM's info is
 * the other person's profile, which reads in the same order (who, actions, people).
 */
export interface ChatInfoIdentityProps {
  imageUrl: string | null
  glyph: IconName
  title: string
  description?: string | null
  /** One line of facts under the description ("Private group"). */
  facts?: string | null
}

/** A group's or channel's identity: its photo or mark at the profile size, name, description, facts. */
export function ChatInfoIdentity({ imageUrl, glyph, title, description, facts }: ChatInfoIdentityProps) {
  const styles = useStyles()
  const th = useTheme()
  return (
    <View style={styles.identityBlock}>
      <View style={styles.identity}>
        {imageUrl ? (
          <Image source={{ uri: imageUrl }} style={styles.mark} resizeMode="cover" accessibilityIgnoresInvertColors />
        ) : (
          <View style={styles.mark} aria-hidden importantForAccessibility="no">
            <Icon icon={iconMap[glyph]} size="lg" color={th.colors.text2} />
          </View>
        )}
        <View style={styles.identityText}>
          <Text variant="title2" numberOfLines={2} accessibilityRole="header" {...headingLevel(2)}>
            {title}
          </Text>
          {facts ? (
            <Text variant="footnote" color={th.colors.text2}>
              {facts}
            </Text>
          ) : null}
        </View>
      </View>
      {description ? (
        <Text variant="body" style={styles.description}>
          {description}
        </Text>
      ) : null}
    </View>
  )
}

export function ChatInfoActionRow({
  icon,
  label,
  a11y,
  disabled,
  destructive = false,
  onPress,
}: {
  icon: IconName
  label: string
  a11y?: string
  disabled?: boolean
  /** Leave and the like: the label and glyph in the danger ink; the row opens a confirm, never acts at once. */
  destructive?: boolean
  onPress: () => void
}) {
  return (
    <ListRow
      inset="none"
      leading={<RowIcon icon={icon} tone={destructive ? "danger" : "neutral"} />}
      title={label}
      titleLines={1}
      destructive={destructive}
      accessibilityLabel={a11y ?? label}
      disabled={disabled}
      onPress={onPress}
    />
  )
}

/** The action rows as one group with rules above and below, so the people list starts on its own. */
export function ChatInfoActions({ children }: { children: React.ReactNode }) {
  const styles = useStyles()
  return <View style={styles.actions}>{children}</View>
}

export function ChatInfoPeopleHeader({ title }: { title: string }) {
  const styles = useStyles()
  return <SectionHeader title={title} style={styles.peopleHeader} />
}

const useStyles = makeThemedStyles((t) => ({
  identityBlock: {
    paddingTop: t.space["2"],
    paddingBottom: t.space["4"],
    gap: t.space["3"],
  },
  identity: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["4"],
  },
  description: {
    color: t.colors.text,
  },
  mark: {
    width: AVATAR_SIZE.hero,
    height: AVATAR_SIZE.hero,
    borderRadius: t.radius.pill,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: t.colors.fill,
  },
  identityText: {
    flex: 1,
    minWidth: 0,
    gap: t.space["1"],
  },
  actions: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: t.colors.separator,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: t.colors.separator,
    marginBottom: t.space["6"],
  },
  peopleHeader: {
    marginBottom: 0,
  },
}))
