import React, { memo, useCallback, useMemo, useRef, useState } from "react"
import { View } from "react-native"
import type { ChatGroupDTO, GroupMemberDTO, GroupRole, PersonDTO } from "@civfix/contract"
import { makeThemedStyles } from "../theme"
import { iconMap } from "../typography"
import type { IconName } from "../typography"
import {
  EmptyState,
  LoadingState,
  ModalCardSheet,
  Button,
  SectionHeader,
  useToast,
} from "../primitives"
import type { PopoverMenuItem } from "../primitives"
import { useComposerAttachments } from "../primitives/useComposerAttachments"
import { useClipboard } from "../capabilities"
import {
  useGroupInfo,
  useGroupMembers,
  useAddGroupMembers,
  useUpdateGroup,
  useRemoveGroupMember,
  useSetGroupMemberRole,
  useToggleMute,
  useAuthState,
} from "../data"
import { pathForEntry, useNavStore } from "../nav"
import { absoluteUrl } from "../primitives/share"
import { useScrollHost } from "../shell/ScrollHost"
import { useT } from "../i18n"
import { MemberPicker } from "./MemberPicker"
import { RadioOptionRow } from "../primitives/RadioOptionRow"
import { ChatInfoActionRow, ChatInfoActions, ChatInfoIdentity, ChatInfoPeopleHeader } from "./ChatInfoParts"
import { ConfirmSheet } from "../primitives/ConfirmSheet"
import { RosterRow, type RosterRowMenu } from "./RosterRow"
import { GroupIdentityFields } from "./GroupIdentityFields"
import { groupMemberActions, type GroupMemberActionKey } from "./groupMemberActions"
import { canCreateGroup, normalizeGroupDraft } from "./groupWizard"

export interface GroupInfoBodyProps {
  id: string
  onBack?: () => void
  onOpenPerson?: (navId: string) => void
}

const GroupMemberRow = memo(function GroupMemberRow({
  member,
  viewerRole,
  viewerId,
  onOpenPerson,
  onAction,
  actionPending,
}: {
  member: GroupMemberDTO
  viewerRole: GroupRole | null
  viewerId: string | null
  onOpenPerson: (navId: string) => void
  onAction: (action: GroupMemberActionKey, userId: string) => void
  actionPending: boolean
}) {
  const { t } = useT("group-info")

  const person: PersonDTO = member.user
  const isSelf = viewerId !== null && person.id === viewerId
  const actions = person.deleted ? [] : groupMemberActions(viewerRole, member.role, isSelf)

  const roleLabel =
    member.role === "owner" ? t("role_owner") : member.role === "admin" ? t("role_admin") : null

  const menu: RosterRowMenu | null =
    actions.length > 0
      ? {
          a11yLabel: t("row.manage_a11y", { name: person.name }),
          buildItems: (goToConfirm) =>
            actions.map((action): PopoverMenuItem => {
              switch (action) {
                case "make-admin":
                  return {
                    key: action,
                    label: t("make_admin"),
                    icon: "Award" as IconName,
                    disabled: actionPending,
                    onPress: () => onAction("make-admin", person.id),
                  }
                case "remove-admin":
                  return {
                    key: action,
                    label: t("remove_admin"),
                    icon: "Close" as IconName,
                    disabled: actionPending,
                    onPress: () => onAction("remove-admin", person.id),
                  }
                case "remove":
                  return {
                    key: action,
                    label: t("remove_member"),
                    icon: "Trash2" as IconName,
                    destructive: true,
                    disabled: actionPending,
                    onPress: () => goToConfirm("confirm-remove"),
                  }
              }
            }),
          confirms: {
            "confirm-remove": {
              title: t("remove_member_title", { name: person.name }),
              body: t("remove_member_body"),
              cancelLabel: t("cancel"),
              confirmLabel: t("remove_member_confirm"),
              onConfirm: () => onAction("remove", person.id),
            },
          },
        }
      : null

  return (
    <RosterRow
      person={person}
      onOpenPerson={onOpenPerson}
      openA11yLabel={t("row.view_profile_a11y", { name: person.name })}
      meta={roleLabel}
      menu={menu}
    />
  )
})

function useAddMembersSheet(id: string) {
  const addMembers = useAddGroupMembers()
  // Claimed synchronously: `isPending` lags a same-frame double activation (double click, key repeat).
  const addingRef = useRef(false)
  const [open, setOpen] = useState(false)
  const [selected, setSelected] = useState<PersonDTO[]>([])
  const [error, setError] = useState(false)
  const openSheet = useCallback(() => {
    setSelected([])
    setError(false)
    setOpen(true)
  }, [])
  const close = useCallback(() => setOpen(false), [])
  const onConfirm = useCallback(() => {
    if (addingRef.current) return
    if (selected.length === 0 || addMembers.isPending) return
    addingRef.current = true
    setError(false)
    addMembers.mutate(
      { id, memberIds: selected.map((p) => p.id) },
      {
        onSuccess: () => setOpen(false),
        onError: () => setError(true),
        onSettled: () => {
          addingRef.current = false
        },
      },
    )
  }, [selected, addMembers, id])
  return { open, openSheet, close, selected, setSelected, error, pending: addMembers.isPending, onConfirm }
}

function AddMembersSheet({
  sheet,
  excludeIds,
}: {
  sheet: ReturnType<typeof useAddMembersSheet>
  excludeIds: string[]
}) {
  const styles = useStyles()
  const { t } = useT("group-info")
  return (
    <ModalCardSheet
      visible={sheet.open}
      onClose={sheet.close}
      title={t("add_members")}
      dismissLabel={t("sheet_dismiss")}
      error={sheet.error ? t("add_error") : null}
      bodyLayout="fill"
      cardStyle={styles.addCard}
      actions={
        <>
          <Button variant="secondary" label={t("cancel")} onPress={sheet.close} />
          <Button
            label={t("add")}
            onPress={sheet.onConfirm}
            loading={sheet.pending}
            disabled={sheet.selected.length === 0 || sheet.pending}
          />
        </>
      }
    >
      <MemberPicker selected={sheet.selected} onChange={sheet.setSelected} excludeIds={excludeIds} />
    </ModalCardSheet>
  )
}

function useEditGroupSheet({ id, group, isOwner }: { id: string; group: ChatGroupDTO | undefined; isOwner: boolean }) {
  const updateGroup = useUpdateGroup()
  const savingRef = useRef(false)
  const [open, setOpen] = useState(false)
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [visibility, setVisibility] = useState<"private" | "public">("private")
  const [error, setError] = useState(false)
  const avatar = useComposerAttachments(1)
  const picked = avatar.attachments[0] ?? null

  const openSheet = useCallback(() => {
    setName(group?.name ?? "")
    setDescription(group?.description ?? "")
    setVisibility(group?.visibility ?? "private")
    setError(false)
    if (picked) avatar.removeAttachment(picked.id)
    setOpen(true)
  }, [group?.name, group?.description, group?.visibility, picked, avatar])
  const close = useCallback(() => setOpen(false), [])
  const valid = canCreateGroup(name, description)
  const onSave = useCallback(() => {
    if (savingRef.current) return
    if (!valid || avatar.uploading || updateGroup.isPending) return
    savingRef.current = true
    setError(false)
    const draft = normalizeGroupDraft(name, description)
    updateGroup.mutate(
      {
        id,
        name: draft.name,
        description: draft.description ?? "",
        ...(isOwner && visibility !== group?.visibility ? { visibility } : {}),
        ...(picked?.uploadId ? { avatarUploadId: picked.uploadId } : {}),
      },
      {
        onSuccess: () => {
          if (picked) avatar.removeAttachment(picked.id)
          setOpen(false)
        },
        onError: () => setError(true),
        onSettled: () => {
          savingRef.current = false
        },
      },
    )
  }, [valid, avatar, updateGroup, id, name, description, visibility, isOwner, group?.visibility, picked])
  return {
    open,
    openSheet,
    close,
    name,
    setName,
    description,
    setDescription,
    visibility,
    setVisibility,
    error,
    avatar,
    valid,
    pending: updateGroup.isPending,
    onSave,
  }
}

function EditGroupSheet({
  sheet,
  isOwner,
  fallbackAvatarUrl,
}: {
  sheet: ReturnType<typeof useEditGroupSheet>
  isOwner: boolean
  fallbackAvatarUrl: string | null
}) {
  const styles = useStyles()
  const { t } = useT("group-info")
  return (
    <ModalCardSheet
      visible={sheet.open}
      onClose={sheet.close}
      title={t("edit_info")}
      dismissLabel={t("sheet_dismiss")}
      error={sheet.error ? t("edit_error") : null}
      actions={
        <>
          <Button variant="secondary" label={t("cancel")} onPress={sheet.close} />
          <Button
            label={t("save")}
            onPress={sheet.onSave}
            loading={sheet.pending}
            disabled={!sheet.valid || sheet.avatar.uploading || sheet.pending}
          />
        </>
      }
    >
      <GroupIdentityFields
        variant="sheet"
        avatar={sheet.avatar}
        name={sheet.name}
        onChangeName={sheet.setName}
        description={sheet.description}
        onChangeDescription={sheet.setDescription}
        fallbackAvatarUrl={fallbackAvatarUrl}
        labels={{
          avatarA11y: t("avatar_a11y"),
          avatarClearA11y: t("avatar_clear_a11y"),
          nameLabel: t("name_label"),
          namePlaceholder: t("name_placeholder"),
          descriptionLabel: t("description_label"),
          descriptionPlaceholder: t("description_placeholder"),
        }}
      />
      {isOwner ? (
        <View style={styles.visibilityEdit} accessibilityRole="radiogroup" accessibilityLabel={t("visibility_label")}>
          <SectionHeader title={t("visibility_label")} level={3} style={styles.visibilityHeader} />
          {(["private", "public"] as const).map((v) => (
            <RadioOptionRow
              key={v}
              inset="none"
              tone="messaging"
              label={t(v === "public" ? "visibility_public" : "visibility_private")}
              sub={t(v === "public" ? "visibility_public_hint" : "visibility_private_hint")}
              selected={sheet.visibility === v}
              pending={false}
              onPress={() => sheet.setVisibility(v)}
            />
          ))}
        </View>
      ) : null}
    </ModalCardSheet>
  )
}

function useLeaveGroupSheet({
  id,
  viewerId,
  removeMember,
  onBack,
}: {
  id: string
  viewerId: string | null
  removeMember: ReturnType<typeof useRemoveGroupMember>
  onBack?: () => void
}) {
  const leavingRef = useRef(false)
  const [open, setOpen] = useState(false)
  const [error, setError] = useState(false)
  const openSheet = useCallback(() => {
    setError(false)
    setOpen(true)
  }, [])
  const close = useCallback(() => setOpen(false), [])
  const onConfirm = useCallback(() => {
    if (leavingRef.current) return
    if (!viewerId || removeMember.isPending) return
    leavingRef.current = true
    setError(false)
    removeMember.mutate(
      { id, userId: viewerId },
      {
        onSuccess: () => {
          setOpen(false)
          if (onBack) onBack()
          else useNavStore.getState().setStack([{ kind: "messages" }])
        },
        onError: () => setError(true),
        onSettled: () => {
          leavingRef.current = false
        },
      },
    )
  }, [viewerId, removeMember, id, onBack])
  return { open, openSheet, close, error, pending: removeMember.isPending, onConfirm }
}

function LeaveGroupSheet({
  sheet,
  isChannel,
  groupName,
}: {
  sheet: ReturnType<typeof useLeaveGroupSheet>
  isChannel: boolean
  groupName: string
}) {
  const { t } = useT("group-info")
  return (
    <ConfirmSheet
      visible={sheet.open}
      title={t(isChannel ? "leave_channel_title" : "leave_title", { name: groupName })}
      body={t(isChannel ? "leave_channel_body" : "leave_body")}
      confirmLabel={isChannel ? t("leave_channel") : t("leave")}
      cancelLabel={t("cancel")}
      pending={sheet.pending}
      error={sheet.error ? t("leave_error") : null}
      onCancel={sheet.close}
      onConfirm={sheet.onConfirm}
    />
  )
}

export function GroupInfoBody({ id, onBack, onOpenPerson: onOpenPersonProp }: GroupInfoBodyProps) {
  const { FlatList } = useScrollHost()
  const styles = useStyles()
  const { t } = useT("group-info")

  const info = useGroupInfo(id)
  const members = useGroupMembers(id)
  const group = info.data
  const viewerRole: GroupRole | null = group?.myRole ?? null
  const viewerId = useAuthState().user?.id ?? null
  const canManage = viewerRole === "owner" || viewerRole === "admin"
  const isChannel = group?.kind === "channel"
  const isOwner = viewerRole === "owner"
  const isPublic = group?.visibility === "public"
  const clipboard = useClipboard()
  const toast = useToast()

  const toggleMute = useToggleMute()
  const { mutate: mutateMute } = toggleMute
  const removeMember = useRemoveGroupMember()
  const setRole = useSetGroupMemberRole()
  const addSheet = useAddMembersSheet(id)
  const editSheet = useEditGroupSheet({ id, group, isOwner })
  const leaveSheet = useLeaveGroupSheet({ id, viewerId, removeMember, onBack })

  const onToggleMute = useCallback(() => {
    mutateMute({ roomKind: "group", roomId: id, muted: !(group?.muted ?? false) })
  }, [mutateMute, id, group?.muted])

  const addExcludeIds = useMemo(() => {
    const ids = (members.data?.pages ?? []).flatMap((p) => p.members.map((m) => m.user.id))
    if (viewerId && !ids.includes(viewerId)) ids.push(viewerId)
    return ids
  }, [members.data, viewerId])

  const onOpenPerson = useCallback(
    (navId: string) => {
      if (onOpenPersonProp) onOpenPersonProp(navId)
      else useNavStore.getState().push({ kind: "person", id: navId })
    },
    [onOpenPersonProp],
  )

  const onCopyLink = useCallback(() => {
    if (!clipboard) return
    void clipboard
      .setString(absoluteUrl(pathForEntry({ kind: "thread", id, roomKind: "group" })))
      .then(() => toast.show(t("link_copied"), { variant: "success" }))
      .catch(() => toast.show(t("link_copy_failed"), { variant: "error" }))
  }, [clipboard, id, toast, t])

  const onRowActionError = useCallback(() => {
    toast.show(t("action_error"), { variant: "error" })
  }, [toast, t])

  const { mutate: mutateRemove } = removeMember
  const { mutate: mutateRole } = setRole
  const onRowAction = useCallback(
    (action: GroupMemberActionKey, userId: string) => {
      if (action === "remove") mutateRemove({ id, userId }, { onError: onRowActionError })
      else
        mutateRole(
          { id, userId, role: action === "make-admin" ? "admin" : "member" },
          { onError: onRowActionError },
        )
    },
    [mutateRemove, mutateRole, id, onRowActionError],
  )
  const rowActionPending = removeMember.isPending || setRole.isPending

  const items: GroupMemberDTO[] = useMemo(
    () => (members.data?.pages ?? []).flatMap((p) => p.members),
    [members.data],
  )

  const renderItem = useCallback(
    ({ item }: { item: GroupMemberDTO }) => (
      <GroupMemberRow
        member={item}
        viewerRole={viewerRole}
        viewerId={viewerId}
        onOpenPerson={onOpenPerson}
        onAction={onRowAction}
        actionPending={rowActionPending}
      />
    ),
    [viewerRole, viewerId, onOpenPerson, onRowAction, rowActionPending],
  )

  const memberCount = group?.memberCount ?? 0

  const facts = group
    ? isChannel
      ? t(isPublic ? "facts_public_channel" : "facts_private_channel")
      : t(isPublic ? "facts_public_group" : "facts_private_group")
    : null

  const header = (
    <View>
      <ChatInfoIdentity
        imageUrl={group?.avatar?.url ?? null}
        glyph={isChannel ? "Megaphone" : "Users"}
        title={group?.name ?? ""}
        description={group?.description ?? null}
        facts={facts}
      />

      <ChatInfoActions>
        <ChatInfoActionRow
          icon={group?.muted ? "Bell" : "BellOff"}
          label={group?.muted ? t("unmute") : t("mute")}
          disabled={toggleMute.isPending || !group}
          onPress={onToggleMute}
        />
        {canManage ? <ChatInfoActionRow icon="UserPlus" label={isChannel ? t("add_subscribers") : t("add_members")} onPress={addSheet.openSheet} /> : null}
        {canManage ? <ChatInfoActionRow icon="Pencil" label={t("edit_info")} onPress={editSheet.openSheet} /> : null}
        {isChannel && isPublic && clipboard ? (
          <ChatInfoActionRow icon="Link2" label={t("copy_link")} onPress={onCopyLink} />
        ) : null}
      </ChatInfoActions>

      <ChatInfoPeopleHeader
        title={isChannel ? t("subscribers", { count: memberCount }) : t("members", { count: memberCount })}
      />
    </View>
  )

  const footer =
    viewerRole === "admin" || viewerRole === "member" ? (
      <View style={styles.footer}>
        <ChatInfoActions>
          <ChatInfoActionRow
            icon="LogOut"
            label={isChannel ? t("leave_channel") : t("leave")}
            destructive
            onPress={leaveSheet.openSheet}
          />
        </ChatInfoActions>
      </View>
    ) : null

  return (
    <>
      <FlatList
        data={items}
        keyExtractor={memberKeyExtractor}
        style={styles.list}
        contentContainerStyle={items.length === 0 ? styles.listEmpty : styles.listContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={header}
        ListFooterComponent={footer}
        onEndReachedThreshold={0.4}
        onEndReached={() => {
          if (members.hasNextPage && !members.isFetchingNextPage) void members.fetchNextPage()
        }}
        renderItem={renderItem}
        ListEmptyComponent={
          info.isLoading || members.isLoading ? (
            <LoadingState skeleton="person" rows={8} />
          ) : info.isError || members.isError ? (
            <EmptyState
              kind="error"
              variant="detail"
              icon={iconMap.CloudOff}
              title={t("error.title")}
              body={t("error.body")}
              onRetry={() => {
                void info.refetch()
                void members.refetch()
              }}
            />
          ) : null
        }
      />

      <AddMembersSheet sheet={addSheet} excludeIds={addExcludeIds} />
      <EditGroupSheet sheet={editSheet} isOwner={isOwner} fallbackAvatarUrl={group?.avatar?.url ?? null} />
      <LeaveGroupSheet sheet={leaveSheet} isChannel={isChannel} groupName={group?.name ?? ""} />
    </>
  )
}

const memberKeyExtractor = (item: GroupMemberDTO) => item.user.id

const useStyles = makeThemedStyles((t) => ({
  list: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: t.space["4"],
    paddingTop: t.space["2"],
    paddingBottom: t.space["8"],
  },
  listEmpty: {
    flexGrow: 1,
    paddingHorizontal: t.space["4"],
  },
  footer: {
    paddingTop: t.space["6"],
  },
  visibilityEdit: {
    marginTop: t.space["4"],
  },
  visibilityHeader: {
    marginBottom: 0,
  },
  addCard: {
    height: "80%",
  },
}))
