import React, { memo, useCallback, useMemo, useState } from "react"
import { View, Pressable, StyleSheet } from "react-native"
import { TextInput } from "../primitives/TextInput"
import type { PersonDTO, UserSearchResultDTO } from "@civfix/contract"
import { makeThemedStyles, useTheme, webInputReset, focusRingProps, inputFocusedStyle } from "../theme"
import { Text, Icon, iconMap } from "../typography"
import { Avatar, EmptyState, LoadingState } from "../primitives"
import { useUserSearch, normalizeUserSearchTerm } from "../data"
import { useScrollHost } from "../shell/ScrollHost"
import { useT } from "../i18n"
import { idKeyExtractor } from "../primitives/listKeys"
import { toggleMember, removeMember, filterExcluded, searchResultToPerson } from "./memberSelect"

export interface MemberPickerProps {
  selected: PersonDTO[]
  onChange: (selected: PersonDTO[]) => void
  excludeIds?: readonly string[]
  emptyPromptBody?: string
  suggested?: readonly UserSearchResultDTO[]
  suggestedLabel?: string
  /** `page` pads the list to the screen gutter; `none` when a sheet around it already does. */
  inset?: "page" | "none"
}

const NO_SUGGESTIONS: readonly UserSearchResultDTO[] = []

const SelectedChip = memo(function SelectedChip({
  person,
  onRemove,
}: {
  person: PersonDTO
  onRemove: (id: string) => void
}) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("group-create")
  return (
    <Pressable
      onPress={() => onRemove(person.id)}
      accessibilityRole="button"
      accessibilityLabel={t("chip.remove_a11y", { name: person.name })}
      {...focusRingProps}
      style={({ pressed }) => [styles.chip, pressed ? styles.chipPressed : null]}
    >
      <Avatar
        name={person.name}
        seed={person.id}
        photoUrl={person.avatarUrl}
        gradient={person.avatar ?? null}
        size={24}
      />
      <Text variant="captionStrong" style={styles.chipName} numberOfLines={1}>
        {person.name}
      </Text>
      <Icon icon={iconMap.Close} size="sm" color={th.colors.text2} />
    </Pressable>
  )
})

const ResultRow = memo(function ResultRow({
  person,
  selected,
  onToggle,
}: {
  person: UserSearchResultDTO
  selected: boolean
  onToggle: (person: UserSearchResultDTO) => void
}) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("group-create")
  return (
    <Pressable
      onPress={() => onToggle(person)}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={t("row.toggle_a11y", { name: person.displayName })}
      {...focusRingProps}
      style={({ pressed }) => [styles.row, pressed ? styles.rowPressed : null]}
    >
      <Avatar
        name={person.displayName}
        seed={person.id}
        photoUrl={person.avatarUrl}
        gradient={person.avatar ?? null}
        size={46}
      />
      <View style={styles.meta}>
        <Text variant="headline" style={styles.name} numberOfLines={1}>
          {person.displayName}
        </Text>
        {person.handle.length > 0 ? (
          <Text variant="caption" style={styles.handle} numberOfLines={1}>
            @{person.handle}
          </Text>
        ) : null}
      </View>
      <View style={[styles.check, selected ? styles.checkOn : null]}>
        {selected ? <Icon icon={iconMap.Check} size="sm" color={th.colors.onAction} /> : null}
      </View>
    </Pressable>
  )
})

export function MemberPicker({
  selected,
  onChange,
  excludeIds,
  emptyPromptBody,
  suggested,
  suggestedLabel,
  inset = "page",
}: MemberPickerProps) {
  const styles = useStyles()
  const th = useTheme()
  const { FlatList } = useScrollHost()
  const { t } = useT("group-create")
  const { t: tCommon } = useT("common")
  const [query, setQuery] = useState("")
  const [focused, setFocused] = useState(false)
  const search = useUserSearch(query)
  const searchResults = search.data?.results
  const typed = normalizeUserSearchTerm(query)
  const hasQuery = typed.length > 0
  const searchPending = search.isLoading || search.term !== typed
  // Memoized so a keystroke that has not changed the results hands the list the same `data`.
  const suggestions = useMemo(() => filterExcluded(suggested ?? NO_SUGGESTIONS, excludeIds), [suggested, excludeIds])
  const showSuggestions = !hasQuery && suggestions.length > 0
  const rows = useMemo(
    () => (showSuggestions ? suggestions : filterExcluded(searchResults ?? NO_SUGGESTIONS, excludeIds)),
    [showSuggestions, suggestions, searchResults, excludeIds],
  )
  const selectedIds = useMemo(() => new Set(selected.map((p) => p.id)), [selected])

  const onToggle = useCallback(
    (person: UserSearchResultDTO) => {
      onChange(toggleMember(selected, searchResultToPerson(person), excludeIds))
    },
    [selected, onChange, excludeIds],
  )

  const onRemove = useCallback(
    (id: string) => onChange(removeMember(selected, id)),
    [selected, onChange],
  )

  const renderItem = useCallback(
    ({ item }: { item: UserSearchResultDTO }) => (
      <ResultRow
        person={item}
        selected={selectedIds.has(item.id)}
        onToggle={onToggle}
      />
    ),
    [selectedIds, onToggle],
  )

  return (
    <FlatList
      data={rows}
      keyExtractor={idKeyExtractor}
      style={styles.list}
      contentContainerStyle={[
        rows.length === 0 ? styles.listEmpty : styles.listContent,
        inset === "none" ? styles.listFlush : null,
      ]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      ListHeaderComponent={
        <View>
          {selected.length > 0 ? (
            <View style={styles.chips}>
              {selected.map((p) => (
                <SelectedChip key={p.id} person={p} onRemove={onRemove} />
              ))}
            </View>
          ) : null}
          <View style={[styles.searchWrap, focused ? styles.searchWrapFocused : null]}>
            <Icon icon={iconMap.Search} size="sm" color={th.colors.text3} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={t("search_placeholder")}
              placeholderTextColor={th.colors.text3}
              autoCapitalize="none"
              autoCorrect={false}
              accessibilityLabel={t("search_placeholder")}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              style={[styles.searchInput, webInputReset]}
            />
          </View>
          {showSuggestions && suggestedLabel ? (
            <Text variant="footnoteStrong" style={styles.sectionLabel} numberOfLines={1}>
              {suggestedLabel}
            </Text>
          ) : null}
        </View>
      }
      renderItem={renderItem}
      ListEmptyComponent={
        !hasQuery ? (
          <EmptyState
            variant="detail"
            icon={iconMap.AtSign}
            title={t("empty.prompt.title")}
            body={emptyPromptBody ?? t("empty.prompt.body")}
          />
        ) : searchPending ? (
          <View
            accessible
            accessibilityRole="progressbar"
            accessibilityLabel={tCommon("loading")}
            accessibilityState={{ busy: true }}
          >
            <LoadingState skeleton="person" rows={3} />
          </View>
        ) : search.isError ? (
          <EmptyState
            kind="error"
            variant="detail"
            icon={iconMap.CloudOff}
            title={t("empty.error.title")}
            body={t("empty.error.body")}
            onRetry={() => void search.refetch()}
          />
        ) : (
          <EmptyState
            variant="detail"
            icon={iconMap.Search}
            title={t("empty.no_results.title")}
            body={t("empty.no_results.body", { handle: typed })}
          />
        )
      }
    />
  )
}

const useStyles = makeThemedStyles((t) => ({
  list: {
    flex: 1,
  },
  sectionLabel: {
    color: t.colors.text3,
    paddingBottom: t.space["1"],
  },
  listContent: {
    paddingHorizontal: t.space["4"],
    paddingBottom: t.space["6"],
  },
  listEmpty: {
    flexGrow: 1,
    paddingHorizontal: t.space["4"],
  },
  listFlush: {
    paddingHorizontal: 0,
    paddingBottom: t.space["2"],
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: t.space["2"],
    paddingBottom: t.space["2"],
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["1"],
    paddingLeft: t.space["1"],
    paddingRight: t.space["2"],
    paddingVertical: t.space["1"],
    borderRadius: t.radius.pill,
    backgroundColor: t.colors.fill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.separator,
    maxWidth: 180,
  },
  chipPressed: {
    opacity: 0.7,
  },
  chipName: {
    flexShrink: 1,
    color: t.colors.text,
  },
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
    paddingHorizontal: t.space["3"],
    borderRadius: t.radius.lg,
    backgroundColor: t.colors.fill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.separator,
    marginBottom: t.space["2"],
  },
  searchWrapFocused: inputFocusedStyle(t),
  searchInput: {
    flex: 1,
    minWidth: 0,
    paddingVertical: t.space["2"],
    ...t.type.body,
    color: t.colors.text,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
    paddingVertical: t.space["2"],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: t.colors.separator,
  },
  rowPressed: {
    backgroundColor: t.colors.fill,
  },
  meta: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    color: t.colors.text,
  },
  handle: {
    color: t.colors.text2,
    marginTop: t.space.hair,
  },
  check: {
    width: 22,
    height: 22,
    borderRadius: t.radius.pill,
    borderWidth: 1.5,
    borderColor: t.colors.separator,
    alignItems: "center",
    justifyContent: "center",
  },
  checkOn: {
    backgroundColor: t.colors.action,
    borderColor: t.colors.action,
  },
}))
