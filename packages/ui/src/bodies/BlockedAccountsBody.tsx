import React, { memo, useCallback, useMemo, useState } from "react"
import { ActivityIndicator, View, Pressable, StyleSheet } from "react-native"
import type { PersonDTO } from "@civfix/contract"
import { makeThemedStyles, useTheme, focusRingProps, hitSlopToTarget } from "../theme"
import { Text, iconMap } from "../typography"
import { Avatar, ListBodyEmpty, useListBodyStyles, useListEndReached, useToast } from "../primitives"
import { useListBlocks, useUnblockUser } from "../data"
import { blockedAccountsOf } from "../data/hooks/direct"
import { useScrollHost } from "../shell/ScrollHost"
import { useT } from "../i18n"
import { idKeyExtractor } from "../primitives/listKeys"

const BlockedRow = memo(function BlockedRow({
  person,
  onUnblock,
  pending,
}: {
  person: PersonDTO
  onUnblock: (id: string) => void
  pending: boolean
}) {
  const styles = useStyles()
  const { t } = useT("account-blocked")
  return (
    <View style={styles.row}>
      <View style={styles.rowMeta}>
        <Avatar
          name={person.name}
          seed={person.id}
          photoUrl={person.avatarUrl}
          gradient={person.avatar ?? null}
          size={46}
        />
        <View style={styles.meta}>
          <Text variant="headline" style={styles.name} numberOfLines={1}>
            {person.name}
          </Text>
          {person.handle ? (
            <Text variant="captionStrong" style={styles.handle} numberOfLines={1}>
              @{person.handle}
            </Text>
          ) : null}
        </View>
      </View>
      <Pressable
        onPress={() => onUnblock(person.id)}
        disabled={pending}
        accessibilityRole="button"
        accessibilityLabel={t("row.unblockA11y", { name: person.name })}
        accessibilityState={{ disabled: pending, busy: pending }}
        hitSlop={UNBLOCK_HIT_SLOP}
        {...focusRingProps}
        style={({ pressed }) => [styles.unblock, pressed ? styles.unblockPressed : null]}
      >
        <Text variant="footnoteStrong" style={styles.unblockText}>
          {pending ? t("row.unblocking") : t("row.unblock")}
        </Text>
      </Pressable>
    </View>
  )
})

export function BlockedAccountsBody() {
  const { FlatList } = useScrollHost()
  const listStyles = useListBodyStyles()
  const th = useTheme()
  const { t } = useT("account-blocked")
  const toast = useToast()
  const query = useListBlocks()
  const unblock = useUnblockUser()
  const items = useMemo(() => blockedAccountsOf(query.data), [query.data])
  const onEndReached = useListEndReached(query)

  const [pendingIds, setPendingIds] = useState<readonly string[]>([])

  const mutateAsync = unblock.mutateAsync
  const onUnblock = useCallback(
    (id: string) => {
      setPendingIds((prev) => (prev.includes(id) ? prev : [...prev, id]))
      void mutateAsync(id)
        .catch(() => toast.show(t("row.unblockError"), { variant: "error" }))
        .finally(() => setPendingIds((prev) => prev.filter((pendingId) => pendingId !== id)))
    },
    [mutateAsync, toast, t],
  )

  const renderItem = useCallback(
    ({ item }: { item: PersonDTO }) => (
      <BlockedRow person={item} onUnblock={onUnblock} pending={pendingIds.includes(item.id)} />
    ),
    [onUnblock, pendingIds],
  )

  return (
    <FlatList
      data={items}
      keyExtractor={idKeyExtractor}
      style={listStyles.list}
      contentContainerStyle={items.length === 0 ? listStyles.listEmpty : listStyles.listContentInset}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      renderItem={renderItem}
      onEndReached={onEndReached}
      onEndReachedThreshold={0.4}
      ListFooterComponent={
        query.isFetchingNextPage ? (
          <View style={listStyles.footerCentered}>
            <ActivityIndicator size="small" color={th.colors.text3} />
          </View>
        ) : null
      }
      ListEmptyComponent={
        <ListBodyEmpty
          phase={query.isLoading ? "loading" : query.isError ? "error" : "empty"}
          skeleton="person"
          skeletonRows={SKELETON_ROWS}
          onRetry={() => void query.refetch()}
          copy={{
            error: { title: t("error.title"), body: t("error.body") },
            empty: { icon: iconMap.Ban, title: t("empty.title"), body: t("empty.body") },
          }}
        />
      }
    />
  )
}

const SKELETON_ROWS = 6
const UNBLOCK_HEIGHT = 34
const UNBLOCK_HIT_SLOP = hitSlopToTarget(UNBLOCK_HEIGHT)

const useStyles = makeThemedStyles((t) => ({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
    paddingVertical: t.space["3"],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: t.colors.separator,
  },
  rowMeta: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
  },
  meta: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    color: t.colors.text,
  },
  handle: {
    color: t.colors.text3,
    marginTop: t.space.hair,
  },
  unblock: {
    flexShrink: 0,
    paddingHorizontal: t.space["3"],
    height: UNBLOCK_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: t.radius.pill,
    backgroundColor: t.colors.surface,
    borderWidth: 1.5,
    borderColor: t.colors.outline,
  },
  unblockPressed: {
    opacity: 0.85,
  },
  unblockText: {
    color: t.colors.text,
  },
}))
