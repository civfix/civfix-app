import React, { memo, useCallback, useMemo, useState } from "react"
import { ActivityIndicator, StyleSheet, View } from "react-native"
import type { PersonDTO } from "@civfix/contract"
import { makeThemedStyles, useTheme } from "../theme"
import { Text, iconMap } from "../typography"
import { Button, LIST_DIVIDER_INSET, ListBodyEmpty, PersonRow, useListBodyStyles, useListEndReached, useToast } from "../primitives"
import { useListBlocks, useUnblockUser } from "../data"
import { blockedAccountsOf } from "../data/hooks/direct"
import { useScrollHost } from "../shell/ScrollHost"
import { useT } from "../i18n"
import { idKeyExtractor } from "../primitives/listKeys"

const BlockedRow = memo(function BlockedRow({
  person,
  onUnblock,
  pending,
  first,
  last,
}: {
  person: PersonDTO
  onUnblock: (id: string) => void
  pending: boolean
  first: boolean
  last: boolean
}) {
  const { t } = useT("account-blocked")
  const styles = useStyles()
  return (
    <View style={[styles.cardRow, first ? styles.cardTop : null, last ? styles.cardBottom : null]}>
      {first ? null : <View style={styles.divider} />}
      <PersonRow
      person={person}
      inset="gutter"
      divider={false}
      trailing={
        <Button
          label={pending ? t("row.unblocking") : t("row.unblock")}
          accessibilityLabel={t("row.unblockA11y", { name: person.name })}
          variant="secondary"
          size="compact"
          loading={pending}
          onPress={() => onUnblock(person.id)}
        />
      }
      />
    </View>
  )
})

export function BlockedAccountsBody() {
  const { FlatList } = useScrollHost()
  const listStyles = useListBodyStyles()
  const th = useTheme()
  const styles = useStyles()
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
    ({ item, index }: { item: PersonDTO; index: number }) => (
      <BlockedRow
        person={item}
        onUnblock={onUnblock}
        pending={pendingIds.includes(item.id)}
        first={index === 0}
        last={index === items.length - 1}
      />
    ),
    [onUnblock, pendingIds, items.length],
  )

  return (
    <FlatList
      data={items}
      keyExtractor={idKeyExtractor}
      style={[listStyles.list, styles.ground]}
      contentContainerStyle={items.length === 0 ? listStyles.listEmpty : styles.content}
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
        ) : items.length > 0 ? (
          <Text variant="footnote" style={styles.footer}>
            {t("footer")}
          </Text>
        ) : null
      }
      ListEmptyComponent={
        <ListBodyEmpty
          phase={query.isLoading ? "loading" : query.isError ? "error" : "empty"}
          skeleton="person"
          skeletonRows={SKELETON_ROWS}
          onRetry={() => void query.refetch()}
          ground="grouped"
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

const useStyles = makeThemedStyles((t) => ({
  ground: {
    backgroundColor: t.colors.bgGrouped,
  },
  content: {
    paddingHorizontal: t.space["4"],
    paddingTop: t.space["4"],
    paddingBottom: t.space["8"],
  },
  cardRow: {
    backgroundColor: t.colors.surface,
    overflow: "hidden",
  },
  cardTop: {
    borderTopLeftRadius: t.radius.md,
    borderTopRightRadius: t.radius.md,
  },
  cardBottom: {
    borderBottomLeftRadius: t.radius.md,
    borderBottomRightRadius: t.radius.md,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: t.colors.separator,
    marginLeft: LIST_DIVIDER_INSET,
  },
  footer: {
    marginTop: t.space["2"],
    marginHorizontal: t.space["4"],
  },
}))
