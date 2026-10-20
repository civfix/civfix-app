import React, { useCallback, useEffect, useMemo, useRef, useState } from "react"
import type { ContentReportReason } from "@civfix/contract"
import { PopoverMenu, type AnchorRect, type PopoverMenuItem } from "../primitives/PopoverMenu"
import { ConfirmSheet } from "../primitives/ConfirmSheet"
import { ReportContentSheet } from "../primitives/ReportContentSheet"
import { useToast } from "../primitives/Toast"
import { useNavStore } from "../nav/useNavStore"
import { absoluteUrl } from "../primitives/share"
import { useAuthState, useMyProfile, useReportContent, useRequireAuth } from "../data"
import { useDeletePost, useRepost, useSavePost } from "../data/hooks/posts"
import { useClipboard } from "../capabilities"
import { useT } from "../i18n"
import type { PostMenuSubject } from "./postCardModel"

export interface PostOverflowMenuProps {
  visible: boolean
  subject: PostMenuSubject
  onClose: () => void
  onOpenPerson: (personId: string) => void
  anchorRect?: AnchorRect | null
  onOpenOriginal?: () => void
  onDeleted?: () => void
}


export function PostOverflowMenu(props: PostOverflowMenuProps) {
  const [reportOpen, setReportOpen] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [busy, setBusy] = useState(false)
  const [retained, setRetained] = useState(false)
  const active = props.visible || reportOpen || busy || confirmingDelete
  const activeRef = useRef(active)
  activeRef.current = active

  useEffect(() => {
    if (active) setRetained(true)
  }, [active])
  const onSurfaceClosed = useCallback(() => {
    if (!activeRef.current) setRetained(false)
  }, [])

  if (!active && !retained) return null
  return (
    <PostOverflowMenuContent
      {...props}
      reportOpen={reportOpen}
      onReportOpenChange={setReportOpen}
      confirmingDelete={confirmingDelete}
      onConfirmingDeleteChange={setConfirmingDelete}
      onBusyChange={setBusy}
      onSurfaceClosed={onSurfaceClosed}
    />
  )
}

interface PostOverflowMenuContentProps extends PostOverflowMenuProps {
  reportOpen: boolean
  onReportOpenChange: (open: boolean) => void
  confirmingDelete: boolean
  onConfirmingDeleteChange: (confirming: boolean) => void
  onBusyChange: (busy: boolean) => void
  onSurfaceClosed: () => void
}

function PostOverflowMenuContent({
  visible,
  subject,
  onClose,
  onOpenPerson,
  anchorRect,
  onOpenOriginal,
  onDeleted,
  reportOpen,
  onReportOpenChange,
  confirmingDelete,
  onConfirmingDeleteChange,
  onBusyChange,
  onSurfaceClosed,
}: PostOverflowMenuContentProps) {
  const { t } = useT("home-feed")
  const { isAuthenticated } = useAuthState()
  const requireAuth = useRequireAuth()
  const viewerId = useMyProfile().data?.profile?.id
  const del = useDeletePost()
  const toast = useToast()
  const clipboard = useClipboard()
  const reportContent = useReportContent()

  const subjectId = subject.id
  const subjectPath = `/post/${subjectId}`
  const repost = subject.repost
  const isOwn = isAuthenticated && viewerId != null && viewerId === subject.authorId
  const canDelete = isOwn && repost === null
  const isOwnRepost = isAuthenticated && viewerId != null && repost !== null && viewerId === repost.authorId
  const undoRepost = useRepost(subjectId)
  const save = useSavePost(subject.save.id)
  const saved = subject.save.saved
  const saveMutate = save.mutateAsync
  const push = useNavStore((state) => state.push)
  // Saving changes nothing on the row, so the result is said once, with the way to the list it went to.
  // Read from the promise: the menu can unmount before the request settles (at once under Reduce Motion),
  // and TanStack drops per-call callbacks with their observer.
  const toggleSave = useCallback(
    () =>
      requireAuth(
        () => {
          saveMutate(saved).then(
            () =>
              toast.show(
                saved ? t("post_card.menu.unsaved") : t("post_card.menu.saved"),
                saved
                  ? { variant: "success" }
                  : {
                      variant: "success",
                      action: { label: t("post_card.menu.view_saved"), onPress: () => push({ kind: "saves" }) },
                    },
              ),
            () => toast.show(t("post_card.menu.save_failed"), { variant: "error" }),
          )
        },
        { next: subjectPath },
      ),
    [requireAuth, saveMutate, saved, subjectPath, toast, t, push],
  )

  const submitReport = useCallback(
    (reason: ContentReportReason, details?: string) => {
      reportContent.mutate(
        { subjectType: "post", subjectId, reason, ...(details ? { details } : {}) },
        {
          onSuccess: () => {
            onReportOpenChange(false)
            toast.show(t("post_card.menu.reported"), { variant: "success" })
          },
        },
      )
    },
    [onReportOpenChange, subjectId, reportContent, t, toast],
  )

  const startReport = useCallback(
    () => requireAuth(() => onReportOpenChange(true), { next: subjectPath }),
    [requireAuth, onReportOpenChange, subjectPath],
  )

  const copyLink = useCallback(() => {
    if (!clipboard) return
    clipboard
      .setString(absoluteUrl(subjectPath))
      .then(() => toast.show(t("post_card.menu.link_copied"), { variant: "success" }))
      .catch(() => toast.show(t("post_card.menu.link_copy_failed"), { variant: "error" }))
  }, [clipboard, subjectPath, t, toast])

  const undoRepostMutate = undoRepost.mutateAsync
  const runUndoRepost = useCallback(() => {
    undoRepostMutate(true).catch(() => toast.show(t("post_card.menu.undo_repost_failed"), { variant: "error" }))
  }, [t, toast, undoRepostMutate])

  // The delete's optimistic update removes the row this menu belongs to, and TanStack drops per-call
  // mutate callbacks once their observer unmounts, so the outcome is read from the promise instead.
  const deletePost = del.mutateAsync
  const runDelete = useCallback(() => {
    onBusyChange(true)
    deletePost(subjectId)
      .then(
        () => onDeleted?.(),
        () => toast.show(t("post_card.menu.delete_failed"), { variant: "error" }),
      )
      .finally(() => onBusyChange(false))
  }, [deletePost, onBusyChange, onDeleted, subjectId, t, toast])

  const closeConfirmDelete = useCallback(
    () => onConfirmingDeleteChange(false),
    [onConfirmingDeleteChange],
  )

  const confirmDelete = useCallback(() => {
    onConfirmingDeleteChange(false)
    runDelete()
  }, [onConfirmingDeleteChange, runDelete])

  const authorId = subject.authorId
  const items: PopoverMenuItem[] = useMemo(
    () => [
      ...(onOpenOriginal
        ? [
            {
              key: "original",
              label: t("post_card.menu.go_to_original"),
              icon: "Repeat2" as const,
              onPress: onOpenOriginal,
            },
          ]
        : []),
      {
        key: "save",
        label: saved ? t("post_card.menu.unsave") : t("post_card.menu.save"),
        icon: "Bookmark" as const,
        disabled: save.isPending,
        onPress: toggleSave,
      },
      {
        key: "copy",
        label: t("post_card.menu.copy_link"),
        icon: "Copy" as const,
        disabled: !clipboard,
        onPress: copyLink,
      },
      ...(isOwnRepost
        ? [
            {
              key: "undo-repost",
              label: t("post_card.menu.undo_repost"),
              icon: "Repeat2" as const,
              disabled: undoRepost.isPending,
              onPress: runUndoRepost,
            },
          ]
        : []),
      ...(canDelete
        ? [
            {
              key: "delete",
              label: t("post_card.menu.delete"),
              icon: "Trash2" as const,
              destructive: true,
              disabled: del.isPending,
              onPress: () => onConfirmingDeleteChange(true),
            },
          ]
        : [
            ...(authorId
              ? [
                  {
                    key: "profile",
                    label: t("post_card.menu.view_profile"),
                    icon: "User" as const,
                    onPress: () => onOpenPerson(authorId),
                  },
                ]
              : []),
            {
              key: "report",
              label: t("post_card.menu.report"),
              icon: "Flag" as const,
              onPress: startReport,
            },
          ]),
    ],
    [
      authorId,
      canDelete,
      clipboard,
      copyLink,
      del.isPending,
      isOwnRepost,
      onConfirmingDeleteChange,
      onOpenOriginal,
      onOpenPerson,
      runUndoRepost,
      save.isPending,
      saved,
      startReport,
      t,
      toggleSave,
      undoRepost.isPending,
    ],
  )

  return (
    <>
      <PopoverMenu
        visible={visible && !confirmingDelete}
        onClose={onClose}
        onClosed={onSurfaceClosed}
        anchorRect={anchorRect}
        items={items}
      />
      <ConfirmSheet
        visible={confirmingDelete}
        title={t("post_card.menu.delete_title")}
        body={t("post_card.menu.delete_body")}
        cancelLabel={t("post_card.menu.cancel")}
        confirmLabel={t("post_card.menu.delete_confirm")}
        onCancel={closeConfirmDelete}
        onConfirm={confirmDelete}
        onClosed={onSurfaceClosed}
      />
      <ReportContentSheet
        visible={reportOpen}
        subjectLabel={t("post_card.menu.report_subject")}
        pending={reportContent.isPending}
        error={reportContent.isError ? t("post_card.menu.report_failed") : null}
        onSubmit={submitReport}
        onClose={() => onReportOpenChange(false)}
        onClosed={onSurfaceClosed}
      />
    </>
  )
}
