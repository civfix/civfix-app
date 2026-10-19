import React from "react"
import { StyleSheet, View } from "react-native"
import type { StyleProp, TextStyle } from "react-native"
import { makeThemedStyles, useTheme } from "../theme"
import { Button } from "../primitives/Button"
import { Icon, iconMap, Text, TextLink } from "../typography"

export interface FeedNoticeLink {
  before: string
  label: string
  after: string
  onPress: () => void
}

export interface FeedNoticeProps {
  icon: keyof typeof iconMap
  title: string
  body?: string
  link?: FeedNoticeLink
  actionLabel?: string
  onAction?: () => void
  plain?: boolean
}

function NoticeCopy({
  body,
  link,
  linkStyle,
}: {
  body?: string
  link?: FeedNoticeLink
  linkStyle?: StyleProp<TextStyle>
}) {
  if (!link) return <>{body}</>
  return (
    <>
      {link.before}
      <TextLink onPress={link.onPress} style={linkStyle}>
        {link.label}
      </TextLink>
      {link.after}
    </>
  )
}

export function FeedNotice({
  icon,
  title,
  body,
  link,
  actionLabel,
  onAction,
  plain = false,
}: FeedNoticeProps) {
  const styles = useStyles()
  const t = useTheme()
  const action =
    actionLabel && onAction ? (
      <Button
        label={actionLabel}
        variant="secondary"
        size="compact"
        onPress={onAction}
        style={plain ? styles.plainAction : styles.noticeAction}
      />
    ) : null
  if (plain) {
    return (
      <View style={styles.plainNotice}>
        <Text variant="title3" style={styles.centered}>
          {title}
        </Text>
        <Text variant="footnote" style={[styles.centered, styles.plainBody]}>
          <NoticeCopy body={body} link={link} />
        </Text>
        {action}
      </View>
    )
  }
  return (
    <View style={styles.notice}>
      <Icon icon={iconMap[icon]} size="md" color={t.colors.text2} />
      <View style={styles.noticeCopy}>
        <Text variant="headline">{title}</Text>
        <Text variant="footnote">
          <NoticeCopy body={body} link={link} linkStyle={styles.noticeLinkSize} />
        </Text>
        {action}
      </View>
    </View>
  )
}

// A notice in the feed is one container with a bare glyph, the copy and at most one secondary action;
// the plain form is the same copy contract as EmptyState for a body that needs an inline link.
const useStyles = makeThemedStyles((t) => ({
  notice: {
    flexDirection: "row",
    gap: t.space["3"],
    borderRadius: t.radius.lg,
    backgroundColor: t.colors.surface,
    padding: t.space["4"],
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.separator,
  },
  noticeCopy: { flex: 1, gap: t.space["1"] },
  noticeLinkSize: { ...t.type.footnote },
  plainNotice: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: t.space["8"],
    paddingVertical: t.space["10"],
    gap: t.space["1"],
  },
  centered: { textAlign: "center" },
  plainBody: { maxWidth: 300 },
  plainAction: { alignSelf: "center", marginTop: t.space["3"] },
  noticeAction: { alignSelf: "flex-start", marginTop: t.space["2"] },
}))
