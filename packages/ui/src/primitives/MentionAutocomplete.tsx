import { useCallback, useMemo } from "react"
import { View, Pressable, ScrollView, type StyleProp, type ViewStyle } from "react-native"
import type { UserSearchResultDTO } from "@civfix/contract"
import {
  MIN_TOUCH_TARGET,
  makeThemedStyles,
  useTheme,
  webCursorPointer,
  webTransition,
  focusRingProps,
} from "../theme"
import { Text, Icon, iconMap } from "../typography"
import { useMentionSearch } from "../data"
import { useT } from "../i18n"
import { Avatar } from "./Avatar"
import { matchesMentionPrefix, MENTION_RESULT_LIMIT } from "./mentionCandidates"

const MENTION_AVATAR = 32

export interface JurisdictionMentionCandidate {
  kind: "jurisdiction"
  id: string
  handle: string
  displayName: string
}

type UserMentionCandidate = UserSearchResultDTO & { kind?: "user" }

export type MentionCandidate = UserMentionCandidate | JurisdictionMentionCandidate

function isJurisdiction(c: MentionCandidate): c is JurisdictionMentionCandidate {
  return (c as JurisdictionMentionCandidate).kind === "jurisdiction"
}

const MENTION_TRAY_MAX_HEIGHT = 192

const TRAILING_MENTION = /(^|\s)@([^\s@]*)$/

interface ActiveMention {
  prefix: string
  at: number
}

function findActiveMention(draft: string): ActiveMention | null {
  const m = TRAILING_MENTION.exec(draft)
  if (!m) return null
  const boundary = m[1] ?? ""
  const at = m.index + boundary.length
  return { prefix: m[2] ?? "", at }
}

export interface MentionAutocompleteProps {
  draft: string
  onSelect: (candidate: MentionCandidate, nextDraft: string) => void
  candidates?: readonly UserSearchResultDTO[] | null
  extraCandidates?: readonly MentionCandidate[] | null
  style?: StyleProp<ViewStyle>
  maxHeight?: number
}

function MentionRow({
  candidate,
  onPress,
}: {
  candidate: MentionCandidate
  onPress: (candidate: MentionCandidate) => void
}) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("conversation-mentions")
  const jurisdiction = isJurisdiction(candidate)
  return (
    <Pressable
      onPress={() => onPress(candidate)}
      accessibilityRole="button"
      accessibilityLabel={t("row.a11y_mention", { handle: candidate.handle })}
      {...focusRingProps}
      style={(state) => [
        styles.row,
        webTransition,
        webCursorPointer,
        state.pressed ? styles.rowPressed : null,
      ]}
    >
      {jurisdiction ? (
        <View style={styles.govBadge}>
          <Icon icon={iconMap.Building2} size={16} color={th.colors.textMuted} />
        </View>
      ) : (
        <Avatar
          name={candidate.displayName}
          seed={candidate.id}
          photoUrl={candidate.avatarUrl ?? null}
          gradient={candidate.avatar ?? null}
          size={MENTION_AVATAR}
        />
      )}
      <View style={styles.rowText}>
        <Text variant="bodyStrong" numberOfLines={1}>
          {candidate.displayName}
        </Text>
        <Text
          variant="label"
          color={th.colors.textMuted}
          style={styles.rowHandle}
          numberOfLines={1}
        >
          @{candidate.handle}
        </Text>
      </View>
    </Pressable>
  )
}

export function MentionAutocomplete({
  draft,
  onSelect,
  candidates,
  extraCandidates,
  style,
  maxHeight = MENTION_TRAY_MAX_HEIGHT,
}: MentionAutocompleteProps) {
  const styles = useStyles()
  const active = useMemo(() => findActiveMention(draft), [draft])
  const scoped = candidates != null
  const search = useMentionSearch(scoped ? "" : (active?.prefix ?? ""))
  const results = useMemo<readonly MentionCandidate[]>(() => {
    if (!active) return []
    const matchLocal = (handle: string, name: string) =>
      matchesMentionPrefix(active.prefix, handle, name, "roster")
    const extra = (extraCandidates ?? []).filter((c) => matchLocal(c.handle, c.displayName))
    const users: readonly UserSearchResultDTO[] = (
      scoped
        ? (candidates ?? []).filter((u) => matchLocal(u.handle, u.displayName))
        : (search.data?.results ?? []).filter((u) =>
            matchesMentionPrefix(active.prefix, u.handle, u.displayName, "search"),
          )
    ).slice(0, MENTION_RESULT_LIMIT)
    return [...extra, ...users]
  }, [active, scoped, candidates, extraCandidates, search.data])

  const handlePick = useCallback(
    (candidate: MentionCandidate) => {
      if (!active) return
      const before = draft.slice(0, active.at)
      const nextDraft = `${before}@${candidate.handle} `
      onSelect(candidate, nextDraft)
    },
    [active, draft, onSelect],
  )

  if (!active || results.length === 0) return null

  return (
    <View style={[styles.tray, style]}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        style={[styles.scroll, { maxHeight }]}
      >
        {results.map((candidate) => (
          <MentionRow key={candidate.id} candidate={candidate} onPress={handlePick} />
        ))}
      </ScrollView>
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  tray: {
    borderRadius: t.radius.md,
    backgroundColor: t.colors.surface,
    overflow: "hidden",
    ...t.shadows.s3,
  },
  scroll: {
    maxHeight: MENTION_TRAY_MAX_HEIGHT,
  },
  row: {
    minHeight: MIN_TOUCH_TARGET,
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
    paddingHorizontal: t.space["3"],
    paddingVertical: t.space["2"],
  },
  rowPressed: {
    backgroundColor: t.colors.bgAlt,
  },
  govBadge: {
    width: MENTION_AVATAR,
    height: MENTION_AVATAR,
    alignItems: "center",
    justifyContent: "center",
  },
  rowText: {
    flex: 1,
    minWidth: 0,
  },
  rowHandle: {
    fontFamily: t.fontFamily.bodyRegular,
  },
}))
