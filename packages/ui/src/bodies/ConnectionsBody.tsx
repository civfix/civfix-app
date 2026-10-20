import React, { memo, useCallback, useMemo, useState } from "react"
import { View, ActivityIndicator } from "react-native"
import type { PersonDTO } from "@civfix/contract"
import { makeThemedStyles, useTheme } from "../theme"
import { iconMap } from "../typography"
import {
  Button,
  FollowButton,
  ListBodyEmpty,
  ListSearchField,
  PersonRow,
  useListBodyStyles,
  useListEndReached,
} from "../primitives"
import { useAuthState, useFollowers, useFollowing } from "../data"
import { useNavStore } from "../nav"
import { useScrollHost } from "../shell/ScrollHost"
import { useT } from "../i18n"
import { idKeyExtractor } from "../primitives/listKeys"

const ConnectionRow = memo(function ConnectionRow({
  person,
  showFollow,
  onOpenPerson,
  divider,
}: {
  person: PersonDTO
  showFollow: boolean
  onOpenPerson: (person: PersonDTO) => void
  divider: boolean
}) {
  const { t } = useT("profile-connections")
  return (
    <PersonRow
      divider={divider}
      person={person}
      onPress={person.deleted ? undefined : () => onOpenPerson(person)}
      accessibilityLabel={t("row.open_a11y", { name: person.name })}
      trailing={
        showFollow ? (
          <FollowButton
            personId={person.id}
            isFollowing={person.isFollowing}
            nextPath={`/people/${person.handle ?? person.id}`}
            size="sm"
          />
        ) : null
      }
    />
  )
})

export interface ConnectionsBodyProps {
  id: string
  mode: "followers" | "following"
}

export function ConnectionsBody({ id, mode }: ConnectionsBodyProps) {
  const { FlatList } = useScrollHost()
  const styles = useStyles()
  const listStyles = useListBodyStyles()
  const th = useTheme()
  const { t } = useT("profile-connections")
  const followers = useFollowers(mode === "followers" ? id : undefined)
  const following = useFollowing(mode === "following" ? id : undefined)
  const query = mode === "followers" ? followers : following
  const viewerId = useAuthState().user?.id ?? null

  const pages = query.data?.pages
  const items = useMemo(() => (pages ?? []).flatMap((p) => p.items), [pages])

  const [search, setSearch] = useState("")
  const trimmed = search.trim().toLowerCase()
  const filtering = trimmed.length > 0
  const filtered = useMemo(() => {
    if (!filtering) return items
    return items.filter(
      (p) =>
        p.name.toLowerCase().includes(trimmed) ||
        (p.handle ? p.handle.toLowerCase().includes(trimmed) : false),
    )
  }, [items, filtering, trimmed])

  const onOpenPerson = useCallback((person: PersonDTO) => {
    if (person.deleted) return
    useNavStore.getState().push({ kind: "person", id: person.handle ?? person.id })
  }, [])

  const renderItem = useCallback(
    ({ item, index }: { item: PersonDTO; index: number }) => (
      <ConnectionRow
        person={item}
        showFollow={!item.deleted && item.id !== viewerId}
        onOpenPerson={onOpenPerson}
        divider={index < filtered.length - 1}
      />
    ),
    [onOpenPerson, viewerId, filtered.length],
  )

  const { hasNextPage, isFetchingNextPage, fetchNextPage } = query
  const onEndReached = useListEndReached(query, filtering)
  // useListEndReached holds still while a filter is on, so the filter reaches unloaded pages on an
  // explicit tap instead.
  const onSearchMore = useCallback(() => {
    if (!isFetchingNextPage) void fetchNextPage()
  }, [isFetchingNextPage, fetchNextPage])

  const phase = filtering ? "noMatch" : query.isLoading ? "loading" : query.isError ? "error" : "empty"

  return (
    <FlatList
      data={filtered}
      keyExtractor={idKeyExtractor}
      style={listStyles.list}
      contentContainerStyle={filtered.length === 0 ? listStyles.listEmpty : listStyles.listContent}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      onEndReached={onEndReached}
      onEndReachedThreshold={0.4}
      renderItem={renderItem}
      ListHeaderComponent={
        <ListSearchField
          value={search}
          onChangeText={setSearch}
          placeholder={t("search.placeholder")}
          a11yLabel={t("search.a11y")}
          clearA11yLabel={t("search.clear_a11y")}
          autoCapitalize="none"
          clearTarget="slop"
        />
      }
      ListEmptyComponent={
        <ListBodyEmpty
          phase={phase}
          skeleton="person"
          skeletonRows={8}
          onRetry={() => void query.refetch()}
          noMatchPlacement="inline"
          copy={{
            noMatch: {
              title: t("no_matches.title", { query: search.trim() }),
              body: t(hasNextPage ? "no_matches.body_partial" : "no_matches.body"),
              cta: { label: t("no_matches.clear"), onPress: () => setSearch("") },
            },
            error: { title: t("error.title"), body: t("error.body") },
            empty: {
              icon: iconMap.Users,
              title: t(`empty.${mode}.title`),
              body: t(`empty.${mode}.body`),
            },
          }}
        />
      }
      ListFooterComponent={
        filtering && hasNextPage ? (
          <View style={styles.searchMore}>
            <Button
              label={t("search.more")}
              variant="secondary"
              size="compact"
              loading={isFetchingNextPage}
              onPress={onSearchMore}
            />
          </View>
        ) : !filtering && filtered.length > 0 && query.isFetchingNextPage ? (
          <View style={listStyles.footer}>
            <ActivityIndicator size="small" color={th.colors.text3} />
          </View>
        ) : null
      }
    />
  )
}

const useStyles = makeThemedStyles((t) => ({
  searchMore: {
    alignItems: "center",
    paddingVertical: t.space["4"],
  },
}))
