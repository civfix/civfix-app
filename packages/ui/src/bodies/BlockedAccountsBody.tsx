import React, { memo, useCallback, useMemo, useState } from "react"
import { ActivityIndicator, View } from "react-native"
import type { PersonDTO } from "@civfix/contract"
import { useTheme } from "../theme"
import { iconMap } from "../typography"
import { Button, ListBodyEmpty, PersonRow, useListBodyStyles, useListEndReached, useToast } from "../primitives"
import { useListBlocks, useUnblockUser } from "../data"
import { blockedAccountsOf } from "../data/hooks/direct"
import { useScrollHost } from "../shell/ScrollHost"
import { useT } from "../i18n"
import { idKeyExtractor } from "../primitives/listKeys"

const BlockedRow = memo(function BlockedRow({
  person,
  onUnblock,
  pending,
  divider,
}: {
  person: PersonDTO
  onUnblock: (id: string) => void
  pending: boolean
  divider: boolean
}) {
  const { t } = useT("account-blocked")
  return (
    <PersonRow
      person={person}
      divider={divider}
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
    ({ item, index }: { item: PersonDTO; index: number }) => (
      <BlockedRow
        person={item}
        onUnblock={onUnblock}
        pending={pendingIds.includes(item.id)}
        divider={index < items.length - 1}
      />
    ),
    [onUnblock, pendingIds, items.length],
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
