import React, { useCallback, useMemo, useState } from "react"
import { View } from "react-native"
import type { PersonDTO } from "@civfix/contract"
import { makeThemedStyles } from "../theme"
import { iconMap } from "../typography"
import {
  EmptyState,
  ListRow,
  ListSearchField,
  LoadingState,
  PersonRow,
  RowIcon,
  SectionHeader,
  useToast,
} from "../primitives"
import { useAuthState, useStartDm, useUserSearch, normalizeUserSearchTerm } from "../data"
import { useNavStore } from "../nav"
import { openNewChannel, openNewGroup } from "../nav/verbs"
import { useScrollHost } from "../shell/ScrollHost"
import { useT } from "../i18n"
import { usePeopleToMessage } from "./usePeopleToMessage"

type Row =
  | { kind: "action"; key: "group" | "channel" }
  | { kind: "section"; key: string; title: string }
  | { kind: "person"; key: string; person: PersonDTO; last: boolean }
  | { kind: "state"; key: "state" }

/**
 * Who to write to. One page holds the three ways to start a conversation: tap a person to open (or
 * create) the direct message, or start a group or a channel. People you message and people you follow are
 * listed before you type, so a recent conversation partner is one tap from the inbox's compose button.
 */
export function NewMessageBody() {
  const styles = useStyles()
  const { FlatList } = useScrollHost()
  const { t } = useT("messages-list")
  const toast = useToast()
  const { user } = useAuthState()
  const viewerId = user?.id ?? null
  const [query, setQuery] = useState("")
  const typed = normalizeUserSearchTerm(query)
  const searching = typed.length > 0
  const search = useUserSearch(query)
  const suggestions = usePeopleToMessage()
  const { start, isPending } = useStartDm()

  const results = useMemo<PersonDTO[]>(
    () =>
      (search.data?.results ?? [])
        .filter((r) => r.id !== viewerId)
        .map((r) => ({
          id: r.id,
          name: r.displayName,
          handle: r.handle,
          avatarUrl: r.avatarUrl ?? null,
          avatar: r.avatar ?? null,
          followers: 0,
          following: 0,
          isFollowing: false,
        })),
    [search.data, viewerId],
  )

  const openDm = useCallback(
    (person: PersonDTO) => {
      if (isPending) return
      start({ id: person.id, name: person.name, handle: person.handle }, "/messages", {
        onResolved: ({ roomId, thread }) => {
          const nav = useNavStore.getState()
          const below = nav.stack.length > 0 && nav.stack[nav.stack.length - 1]?.kind === "new-msg" ? nav.stack.slice(0, -1) : nav.stack
          nav.setStack([...below, { kind: "thread", id: roomId, roomKind: "dm", peer: thread.peer ?? person }])
        },
        onError: () => toast.show(t("new_message.open_error"), { variant: "error" }),
      })
    },
    [isPending, start, toast, t],
  )

  const searchPending = searching && (search.isLoading || search.term !== typed)
  const rows = useMemo<Row[]>(() => {
    if (searching) {
      if (searchPending || search.isError || results.length === 0) return [{ kind: "state", key: "state" }]
      return results.map((person, i) => ({ kind: "person", key: person.id, person, last: i === results.length - 1 }))
    }
    const out: Row[] = [
      { kind: "action", key: "group" },
      { kind: "action", key: "channel" },
    ]
    const section = (key: string, title: string, people: PersonDTO[]) => {
      if (people.length === 0) return
      out.push({ kind: "section", key, title })
      people.forEach((person, i) => out.push({ kind: "person", key: `${key}:${person.id}`, person, last: i === people.length - 1 }))
    }
    section("recent", t("new_message.recent"), suggestions.recent)
    section("following", t("new_message.following"), suggestions.following)
    return out
  }, [searching, searchPending, search.isError, results, suggestions, t])

  const renderItem = useCallback(
    ({ item }: { item: Row }) => {
      if (item.kind === "action") {
        const group = item.key === "group"
        return (
          <ListRow
            inset="none"
            leading={<RowIcon icon={group ? "Users" : "Megaphone"} />}
            title={group ? t("new_menu.group") : t("new_menu.channel")}
            sub={group ? t("new_message.group_sub") : t("new_message.channel_sub")}
            onPress={group ? openNewGroup : openNewChannel}
          />
        )
      }
      if (item.kind === "section") return <SectionHeader title={item.title} style={styles.section} />
      if (item.kind === "person") {
        return (
          <PersonRow
            person={item.person}
            divider={!item.last}
            onPress={() => openDm(item.person)}
            accessibilityHint={t("new_message.person_hint")}
          />
        )
      }
      if (searchPending) return <LoadingState skeleton="person" rows={3} />
      if (search.isError) {
        return (
          <EmptyState
            kind="error"
            variant="inline"
            icon={iconMap.CloudOff}
            title={t("new_message.search_error_title")}
            body={t("new_message.search_error_body")}
            onRetry={() => void search.refetch()}
          />
        )
      }
      return (
        <EmptyState
          kind="filtered"
          variant="inline"
          icon={iconMap.Search}
          title={t("new_message.no_results_title", { handle: typed })}
          body={t("new_message.no_results_body")}
          cta={{ label: t("new_message.clear"), onPress: () => setQuery("") }}
        />
      )
    },
    [t, styles.section, openDm, searchPending, search, typed],
  )

  return (
    <FlatList
      data={rows}
      keyExtractor={(row: Row) => row.key}
      style={styles.list}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      ListHeaderComponent={
        <View style={styles.searchWrap}>
          <ListSearchField
            value={query}
            onChangeText={setQuery}
            placeholder={t("new_message.search_placeholder")}
            a11yLabel={t("new_message.search_placeholder")}
            clearA11yLabel={t("search.clear_a11y")}
            autoCapitalize="none"
            clearTarget="slop"
          />
        </View>
      }
      renderItem={renderItem}
    />
  )
}

const useStyles = makeThemedStyles((t) => ({
  list: {
    flex: 1,
  },
  content: {
    paddingHorizontal: t.space["4"],
    paddingBottom: t.space["8"],
  },
  searchWrap: {
    paddingBottom: t.space["1"],
  },
  section: {
    marginTop: t.space["6"],
  },
}))
