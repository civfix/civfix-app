import React from "react"
import { View, Pressable, Image } from "react-native"
import { makeThemedStyles, useTheme, focusRingProps, headingLevel } from "../theme"
import { Text, Icon, iconMap } from "../typography"
import type { IconName } from "../typography"

export interface ChatInfoHeroProps {
  imageUrl: string | null
  glyph: IconName
  title: string
  badge?: React.ReactNode
  subtitle: string | null
  subtitleLines?: number
  memberLine: string
  footer?: React.ReactNode
}

export function ChatInfoHero({
  imageUrl,
  glyph,
  title,
  badge,
  subtitle,
  subtitleLines,
  memberLine,
  footer,
}: ChatInfoHeroProps) {
  const styles = useStyles()
  const th = useTheme()
  return (
    <View style={styles.hero}>
      <View style={[styles.heroAvatar, imageUrl ? styles.heroAvatarFramed : null]}>
        {imageUrl ? (
          <Image source={{ uri: imageUrl }} style={styles.heroAvatarImage} resizeMode="cover" />
        ) : (
          <Icon icon={iconMap[glyph]} size="lg" color={th.colors.onAction} />
        )}
      </View>
      <Text variant="title2"
        style={styles.heroName}
        numberOfLines={2}
        accessibilityRole="header"
        {...headingLevel(2)}
      >
        {title}
      </Text>
      {badge}
      {subtitle ? (
        <Text variant="footnote" style={styles.heroSubtitle} numberOfLines={subtitleLines}>
          {subtitle}
        </Text>
      ) : null}
      <Text variant="captionStrong" style={styles.heroMembers}>{memberLine}</Text>
      {footer}
    </View>
  )
}

export function ChatInfoActionRow({
  icon,
  label,
  a11y,
  destructive,
  disabled,
  onPress,
}: {
  icon: IconName
  label: string
  a11y?: string
  destructive?: boolean
  disabled?: boolean
  onPress: () => void
}) {
  const styles = useStyles()
  const th = useTheme()
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={a11y ?? label}
      {...focusRingProps}
      style={({ pressed }) => [
        styles.actionRow,
        pressed ? styles.rowPressed : null,
        disabled ? styles.actionDisabled : null,
      ]}
    >
      <Icon
        icon={iconMap[icon]}
        size="md"
        color={destructive ? th.colors.danger : th.colors.text}
      />
      <Text variant="headline" style={[styles.actionLabel, destructive ? styles.actionLabelDestructive : null]}>
        {label}
      </Text>
    </Pressable>
  )
}

const useStyles = makeThemedStyles((t) => ({
  hero: {
    alignItems: "center",
    paddingTop: t.space["2"],
    paddingBottom: t.space["4"],
    gap: t.space["2"],
  },
  heroAvatar: {
    width: 84,
    height: 84,
    borderRadius: t.radius.pill,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: t.colors.action,
  },
  heroAvatarFramed: t.imageFrame,
  heroAvatarImage: {
    width: "100%",
    height: "100%",
  },
  heroName: {
    color: t.colors.text,
    textAlign: "center",
  },
  heroSubtitle: {
    color: t.colors.text2,
    textAlign: "center",
  },
  heroMembers: {
    color: t.colors.text3,
  },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
    paddingVertical: t.space["3"],
  },
  actionDisabled: {
    opacity: 0.5,
  },
  actionLabel: {
    color: t.colors.text,
  },
  actionLabelDestructive: {
    color: t.colors.danger,
  },
  rowPressed: {
    opacity: 0.7,
  },
}))
