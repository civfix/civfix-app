import React, { memo, useCallback } from "react"
import { View } from "react-native"
import type { PersonDTO, UserSearchResultDTO } from "@civfix/contract"
import { makeThemedStyles, useLayoutMode } from "../theme"
import { Text, iconMap } from "../typography"
import {
  EmptyState,
  FollowButton,
  IconButton,
  ListRow,
  ListSearchField,
  PersonRow,
  PersonRowSkeleton,
  RowIcon,
  SectionHeader,
  SignInPrompt,
  useListBodyStyles,
} from "../primitives"
import {
  useUserSearch,
  normalizeUserSearchTerm,
  useStartDm,
  useAuthState,
  useFollowSuggestions,
  useMyHours,
  useRequireAuth,
} from "../data"
import { useNavStore } from "../nav"
import { useScrollHost } from "../shell/ScrollHost"
import { useT } from "../i18n"
import { idKeyExtractor } from "../primitives/listKeys"
import { HeaderProfileButton } from "./HeaderProfileButton"
import { HEADER_CONTROL_SIZE } from "../primitives/headerControls"
import { resolveDiscoveryGeoid } from "./leaderboardGeoid"

const SearchPersonRow = memo(function SearchPersonRow({
  person,
  onOpenPerson,
  onMessage,
  divider,
}: {
  person: UserSearchResultDTO
  onOpenPerson: (person: UserSearchResultDTO) => void
  onMessage: (person: UserSearchResultDTO) => void
  divider: boolean
}) {
  const { t } = useT("search")
  return (
    <PersonRow
      divider={divider}
      person={{ id: person.id, name: person.displayName, handle: person.handle, avatarUrl: person.avatarUrl, avatar: person.avatar }}
      onPress={() => onOpenPerson(person)}
      accessibilityLabel={t("row.view_profile_a11y", { name: person.displayName })}
      trailing={
        <IconButton
          icon={iconMap.MessageCircle}
          accessibilityLabel={t("row.message_a11y", { name: person.displayName })}
          onPress={() => onMessage(person)}
        />
      }
    />
  )
})

const SuggestedPersonRow = memo(function SuggestedPersonRow({
  person,
  onOpenPerson,
  divider,
}: {
  person: PersonDTO
  onOpenPerson: (person: PersonDTO) => void
  divider: boolean
}) {
  const { t } = useT("search")
  return (
    <PersonRow
      divider={divider}
      person={person}
      onPress={() => onOpenPerson(person)}
      accessibilityLabel={t("row.view_profile_a11y", { name: person.name })}
      trailing={
        <FollowButton
          personId={person.id}
          isFollowing={person.isFollowing}
          nextPath={`/people/${person.handle ?? person.id}`}
          size="sm"
        />
      }
    />
  )
})

function PeopleSkeleton() {
  return (
    <View>
      <PersonRowSkeleton />
      <PersonRowSkeleton />
      <PersonRowSkeleton />
    </View>
  )
}

export function SocialBody() {
  const listStyles = useListBodyStyles()
  const { t } = useT("search")
  const { FlatList } = useScrollHost()
  const rawQuery = useNavStore((s) => s.query)
  const setQuery = useNavStore((s) => s.setQuery)
  const layout = useLayoutMode()
  const atViewRoot = useNavStore((s) => s.stack.length === 0)
  const showTitle = atViewRoot
  const { start } = useStartDm()
  const { user, isAuthenticated, isPending: authPending } = useAuthState()
  const requireAuth = useRequireAuth()
  const viewerId = user?.id ?? null
  const myHours = useMyHours()
  const leaderboardGeoid = resolveDiscoveryGeoid({ myHours: myHours.data?.hours ?? null })?.geoid
  const search = useUserSearch(rawQuery)
  const results = search.data?.results ?? []
  const typed = normalizeUserSearchTerm(rawQuery)
  const hasQuery = typed.length > 0
  const searchPending = authPending || search.isLoading || search.term !== typed
  const suggestions = useFollowSuggestions()
  const suggested = suggestions.data ?? []
  const listData: Array<UserSearchResultDTO | PersonDTO> = hasQuery ? results : suggested

  const onOpenPerson = useCallback((person: { id: string; handle?: string | null }) => {
    useNavStore.getState().push({ kind: "person", id: person.handle ?? person.id })
  }, [])

  const onOpenLeaderboard = useCallback(() => {
    if (!leaderboardGeoid) return
    useNavStore.getState().push({ kind: "leaderboard", geoid: leaderboardGeoid })
  }, [leaderboardGeoid])

  const onMessage = useCallback(
    (person: UserSearchResultDTO) => {
      start(
        { id: person.id, name: person.displayName, handle: person.handle },
        `/people/${person.handle}`,
        {
          onResolved: ({ roomId, thread }) =>
            useNavStore.getState().push({
              kind: "thread",
              id: roomId,
              roomKind: "dm",
              peer: thread.peer ?? undefined,
            }),
        },
      )
    },
    [start],
  )

  const renderItem = useCallback(
    ({ item, index }: { item: UserSearchResultDTO | PersonDTO; index: number }) =>
      "displayName" in item ? (
        <SearchPersonRow
          person={item}
          onOpenPerson={onOpenPerson}
          onMessage={onMessage}
          divider={index < listData.length - 1}
        />
      ) : (
        <SuggestedPersonRow person={item} onOpenPerson={onOpenPerson} divider={index < listData.length - 1} />
      ),
    [onOpenPerson, onMessage, listData.length],
  )

  return (
    <FlatList
      data={listData}
      keyExtractor={idKeyExtractor}
      style={listStyles.list}
      contentContainerStyle={listData.length === 0 ? listStyles.listEmpty : listStyles.listContent}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      ListHeaderComponent={
        <>
          {showTitle ? <PeopleHeader compact={layout !== "expanded"} /> : null}
          {/* On every layout: at the phone view root there is no other way to search people. A visitor gets no
              field: it would only lead to the sign-in wall below. */}
          {isAuthenticated || authPending ? (
          <ListSearchField
            value={rawQuery}
            onChangeText={setQuery}
            placeholder={t("field.placeholder")}
            a11yLabel={t("field.a11y")}
            clearA11yLabel={t("field.clear_a11y")}
            autoCapitalize="none"
            clearTarget="slop"
          />
          ) : null}
          {!hasQuery && viewerId && leaderboardGeoid ? (
            <LeaderboardEntry onPress={onOpenLeaderboard} />
          ) : null}
          {!hasQuery && suggested.length > 0 ? <SuggestionsHeader /> : null}
          {hasQuery && results.length > 0 ? <SearchResultsHeader count={results.length} /> : null}
        </>
      }
      renderItem={renderItem}
      ListEmptyComponent={
        !isAuthenticated && !authPending ? (
          // A visitor gets no suggestions and cannot search, so the page says that once, with the way in.
          <SignInPrompt
            icon={iconMap.AtSign}
            variant="detail"
            title={t("empty.signed_out.title")}
            body={t("empty.signed_out.body")}
            onSignIn={() => requireAuth(() => {}, { next: "/people" })}
          />
        ) : !hasQuery ? (
          suggestions.isLoading ? (
            <PeopleSkeleton />
          ) : (
            <EmptyState icon={iconMap.AtSign} title={t("empty.prompt.title")} body={t("empty.prompt.body")} />
          )
        ) : searchPending ? (
          <PeopleSkeleton />
        ) : search.isError ? (
          <EmptyState
            kind="error"
            variant="inline"
            icon={iconMap.CloudOff}
            title={t("empty.error.title")}
            body={t("empty.error.body")}
            onRetry={() => void search.refetch()}
          />
        ) : (
          <EmptyState
            kind="filtered"
            variant="inline"
            icon={iconMap.Search}
            title={t("empty.no_results.title", { handle: typed })}
            body={t("empty.no_results.body")}
            cta={{ label: t("empty.no_results.clear"), onPress: () => setQuery("") }}
          />
        )
      }
    />
  )
}

function PeopleHeader({ compact }: { compact: boolean }) {
  const styles = useStyles()
  const { t } = useT("nav")
  return (
    <View style={styles.titleRow}>
      <Text variant="title1" accessibilityRole="header">
        {t("title.people")}
      </Text>
      {compact ? <HeaderProfileButton /> : null}
    </View>
  )
}

function SuggestionsHeader() {
  const styles = useStyles()
  const { t } = useT("search")
  return <SectionHeader title={t("suggestions.title")} style={styles.sectionHeader} />
}

function LeaderboardEntry({ onPress }: { onPress: () => void }) {
  const { t } = useT("search")
  return (
    <ListRow
      inset="none"
      leading={<RowIcon icon="Award" />}
      title={t("leaderboard.title")}
      sub={t("leaderboard.subtitle")}
      onPress={onPress}
      accessibilityLabel={t("leaderboard.a11y")}
      chevron
    />
  )
}

function SearchResultsHeader({ count }: { count: number }) {
  const styles = useStyles()
  const { t } = useT("search")
  return <SectionHeader title={t("results.count", { count })} style={styles.sectionHeader} />
}

const useStyles = makeThemedStyles((t) => ({
  emptyFill: {
    flexGrow: 1,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: HEADER_CONTROL_SIZE,
    marginTop: t.space["4"],
    marginBottom: t.space["1"],
  },
  sectionHeader: {
    marginTop: t.space["5"],
  },
}))
