import React, { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  Platform,
  Pressable,
  StyleSheet,
  View,
  type BlurEvent,
  type TextInput as RNTextInput,
} from "react-native"
import { POST_BODY_MAX } from "@civfix/contract"
import { TextInput } from "../../primitives/TextInput"
import { focusRingProps, inputFocusedStyle, makeThemedStyles, useTheme, webCursor, webHover, webInputReset, webTransition } from "../../theme"
import { Avatar, MentionAutocomplete } from "../../primitives"
import type { MentionCandidate } from "../../primitives"
import { ComposerThumbs } from "../../primitives/ComposerThumbs"
import { useComposerAttachments } from "../../primitives/useComposerAttachments"
import { Text, iconMap } from "../../typography"
import { Button } from "../../primitives/Button"
import { IconButton } from "../../primitives/IconButton"
import { useMyProfile } from "../../data"
import { useT } from "../../i18n"
import { activePostMentions, mergeMention } from "../postComposerModel"
import {
  POST_COMPOSER_MEDIA_CAP,
  carriedMediaIndex,
  mergePostComposerMedia,
  mergePostComposerThumbs,
  postComposerCanAttach,
  snapshotCarriedMedia,
} from "../postComposerMedia"
import { buildOptimisticPost, resolvePostSubmit, toPostOrganizationRef } from "../postComposerSubmit"
import {
  selectPostComposerDraft,
  selectPostComposerDraftOwner,
  usePostComposerStore,
  type PostComposerMedia,
} from "../postComposerStore"
import { AuthorAsChips } from "../AuthorAsChips"
import { usePostAsOrganization } from "../postComposer/usePostAsOrganization"
import { useSubmitPost } from "../postComposer/useSubmitPost"
import { useNavStore } from "../../nav"
import { POST_AVATAR } from "../post/postLayout"
import {
  buildInlineComposerModel,
  composerEntryFor,
  inlineComposerClosesOnBlur,
  inlineComposerFocusWithin,
  inlineComposerOwnsDraft,
  type InlineComposerFocusHost,
} from "./inlineComposerModel"

/** Room to start writing; the field grows with its text up to the cap, then scrolls. */
const INPUT_MIN = 72
const INPUT_MAX = 220

export function InlineComposer() {
  const draftOwner = usePostComposerStore(selectPostComposerDraftOwner)
  return <InlineComposerForOwner key={draftOwner ?? ""} />
}

function InlineComposerForOwner() {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("post-composer")
  const profile = useMyProfile().data?.profile
  const { create, submit: submitPost } = useSubmitPost()
  const attachments = useComposerAttachments(POST_COMPOSER_MEDIA_CAP)
  const inputRef = useRef<RNTextInput>(null)
  const cardRef = useRef<View>(null)

  const body = usePostComposerStore((state) => selectPostComposerDraft(state).body)
  const mentionedUsers = usePostComposerStore((state) => selectPostComposerDraft(state).mentionedUsers)
  const setBody = usePostComposerStore((state) => state.setBody)
  const setMentionedUsers = usePostComposerStore((state) => state.setMentionedUsers)
  const setMedia = usePostComposerStore((state) => state.setMedia)
  const setOrganizationId = usePostComposerStore((state) => state.setOrganizationId)
  const draftOrganizationId = usePostComposerStore((state) => selectPostComposerDraft(state).organizationId)
  const ownsDraft = usePostComposerStore((state) => inlineComposerOwnsDraft(selectPostComposerDraft(state)))

  const { postAsOrganizations, postAsOrganizationId, postAsOrganization } = usePostAsOrganization(
    { organizationId: draftOrganizationId },
    setOrganizationId,
  )

  const [open, setOpen] = useState(false)
  const [bodyFocused, setBodyFocused] = useState(false)
  const [carriedMedia, setCarriedMedia] = useState<PostComposerMedia[]>([])
  const [droppedMedia, setDroppedMedia] = useState(0)
  const pressingOwnControlRef = useRef(false)
  const deferredBlurRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const composerMedia = useMemo(
    () => mergePostComposerMedia(carriedMedia, attachments.attachments),
    [carriedMedia, attachments.attachments],
  )
  const composerThumbs = useMemo(
    () => mergePostComposerThumbs(carriedMedia, attachments.attachments),
    [carriedMedia, attachments.attachments],
  )

  useEffect(() => {
    if (!open) return
    setMedia(composerMedia)
  }, [open, composerMedia, setMedia])

  const canAttachMedia = postComposerCanAttach({
    hookCanAttach: attachments.canAttach,
    carried: carriedMedia.length,
    picked: attachments.attachments.length,
  })

  const mediaUploadIds = useMemo(
    () => composerMedia.flatMap((media) => (media.uploadId ? [media.uploadId] : [])),
    [composerMedia],
  )
  const activeMentions = useMemo(
    () => activePostMentions(body, mentionedUsers),
    [body, mentionedUsers],
  )
  const hasReadyMedia =
    composerMedia.length === 0 || mediaUploadIds.length === composerMedia.length
  const resolution = resolvePostSubmit(
    {
      body,
      mediaCount: composerMedia.length,
      mediaUploadIds,
      kind: "post",
      mentionedUserIds: activeMentions.map((user) => user.id),
      organizationId: postAsOrganizationId,
    },
    hasReadyMedia,
  )
  const model = buildInlineComposerModel(
    {
      open,
      hasAuthor: profile != null,
      sending: create.isPending,
      resolution: resolution.action,
    },
    t,
  )

  const openComposer = useCallback(() => {
    const draft = selectPostComposerDraft(usePostComposerStore.getState())
    if (!inlineComposerOwnsDraft(draft)) {
      useNavStore.getState().push({ kind: "composer", ...composerEntryFor(draft) })
      return
    }
    const snapshot = snapshotCarriedMedia(draft.media)
    setCarriedMedia(snapshot.carried)
    setDroppedMedia(snapshot.dropped)
    setOpen(true)
  }, [])

  const closeComposer = useCallback(() => {
    attachments.reset()
    setCarriedMedia([])
    setDroppedMedia(0)
    setBodyFocused(false)
    pressingOwnControlRef.current = false
    setOpen(false)
  }, [attachments])

  useEffect(() => {
    if (open && !ownsDraft) closeComposer()
  }, [open, ownsDraft, closeComposer])

  useEffect(
    () => () => {
      if (deferredBlurRef.current != null) clearTimeout(deferredBlurRef.current)
    },
    [],
  )

  const onFocus = useCallback(() => {
    pressingOwnControlRef.current = false
    setBodyFocused(true)
  }, [])

  const holdOwnControl = useCallback(() => {
    pressingOwnControlRef.current = true
  }, [])

  const releaseOwnControl = useCallback(() => {
    pressingOwnControlRef.current = false
  }, [])

  const onBlur = useCallback(
    (event: BlurEvent) => {
      const pressingOwnControl = pressingOwnControlRef.current
      setBodyFocused(false)
      const settle = (next: unknown) => {
        const focusWithin = inlineComposerFocusWithin({
          card: cardRef.current as unknown as InlineComposerFocusHost | null,
          next,
          pressingOwnControl,
        })
        if (inlineComposerClosesOnBlur({ body, mediaCount: composerMedia.length, focusWithin }))
          closeComposer()
      }
      if (Platform.OS !== "web") {
        settle(null)
        return
      }
      const landed = (event?.nativeEvent as { relatedTarget?: unknown } | undefined)?.relatedTarget
      if (landed != null) {
        settle(landed)
        return
      }
      if (deferredBlurRef.current != null) clearTimeout(deferredBlurRef.current)
      deferredBlurRef.current = setTimeout(() => {
        deferredBlurRef.current = null
        settle(typeof document === "undefined" ? null : document.activeElement)
      }, 0)
    },
    [body, closeComposer, composerMedia.length],
  )

  const removeMedia = useCallback(
    (id: string) => {
      const index = carriedMediaIndex(id)
      if (index != null) {
        setCarriedMedia((current) => current.filter((_, at) => at !== index))
        return
      }
      attachments.removeAttachment(id)
    },
    [attachments],
  )

  const onMention = useCallback(
    (candidate: MentionCandidate, nextDraft: string) => {
      setBody(nextDraft)
      const mentioned = mergeMention(mentionedUsers, candidate)
      if (mentioned) setMentionedUsers(mentioned)
    },
    [mentionedUsers, setBody, setMentionedUsers],
  )

  const submit = () =>
    submitPost(
      () => {
        if (!open || !ownsDraft) return null
        if (!profile || resolution.action !== "submit") return null
        return {
          input: resolution.input,
          optimistic: buildOptimisticPost({
            author: profile,
            organization: postAsOrganization ? toPostOrganizationRef(postAsOrganization) : null,
            kind: resolution.input.kind,
            body: resolution.input.body ?? null,
            now: new Date(),
            media: composerMedia,
            mentions: activeMentions,
          }),
          resetTo: { mode: "post", targetPostId: null },
        }
      },
      () => {
        attachments.reset()
        setCarriedMedia([])
        setDroppedMedia(0)
        setOpen(false)
      },
    )

  if (!profile) return null

  const avatar = (
    <Avatar
      name={profile.name}
      seed={profile.id}
      photoUrl={profile.avatarUrl}
      gradient={profile.avatar ?? null}
      size={POST_AVATAR}
    />
  )

  if (model.state === "collapsed") {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("input_a11y")}
        onPress={openComposer}
        {...focusRingProps}
        style={(state) => [
          styles.card,
          webTransition,
          webCursor(false),
          webHover(state) ? styles.cardHovered : null,
          state.pressed ? styles.pressed : null,
        ]}
      >
        {avatar}
        <View style={styles.placeholder}>
          <Text variant="body" color={th.colors.text3} numberOfLines={1}>
            {model.placeholder}
          </Text>
        </View>
      </Pressable>
    )
  }

  return (
    <View ref={cardRef} style={styles.card}>
      {avatar}
      <View style={styles.column}>
        <View style={[styles.inputSurface, bodyFocused ? styles.inputSurfaceFocused : null]}>
          <TextInput
            ref={inputRef}
            accessibilityLabel={t("input_a11y")}
            value={body}
            onChangeText={setBody}
            onFocus={onFocus}
            onBlur={onBlur}
            placeholder={model.placeholder}
            placeholderTextColor={th.colors.text3}
            multiline
            maxLength={POST_BODY_MAX}
            autoFocus
            style={[webInputReset, styles.input]}
          />
          <MentionAutocomplete draft={body} onSelect={onMention} />
          <ComposerThumbs
            attachments={composerThumbs}
            onRemove={removeMedia}
            style={styles.thumbs}
          />
        </View>
        {attachments.attachError ? (
          <Text variant="footnote" color={th.colors.danger}>
            {attachments.attachError}
          </Text>
        ) : null}
        {postAsOrganizations.length > 0 ? (
          <AuthorAsChips
            organizations={postAsOrganizations}
            value={postAsOrganizationId}
            onChange={setOrganizationId}
            label={t("post_as.label")}
            personalLabel={t("post_as.personal")}
            chipA11y={(name) => t("post_as.a11y", { name })}
            groupA11y={t("post_as.group_a11y")}
            disabled={create.isPending}
          />
        ) : null}
        {droppedMedia > 0 ? (
          <Text variant="footnote" color={th.colors.danger}>
            {t("media_dropped")}
          </Text>
        ) : null}
        {create.isError ? (
          <Text variant="footnote" color={th.colors.danger}>
            {t("submit_error")}
          </Text>
        ) : null}
        <View style={styles.actions}>
          <View onTouchStart={holdOwnControl} onTouchEnd={releaseOwnControl}>
            <IconButton
              icon={iconMap.Image}
              accessibilityLabel={t("add_media_a11y")}
              disabled={!canAttachMedia}
              color={canAttachMedia ? th.colors.action : th.colors.text3}
              onPress={() => void attachments.onAttach()}
            />
          </View>
          <IconButton icon={iconMap.Close} accessibilityLabel={t("close_a11y")} color={th.colors.text2} onPress={closeComposer} />
          <View style={styles.actionsSpacer} />
          <Button
            label={model.submitLabel}
            disabled={model.submitDisabled}
            onPress={submit}
          />
        </View>
      </View>
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  card: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: t.space["3"],
    backgroundColor: t.colors.surface,
    borderRadius: t.radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.separator,
    padding: t.space["3"],
    marginBottom: t.space["3"],
  },
  cardHovered: { borderColor: t.colors.outline },
  column: { flex: 1, minWidth: 0, gap: t.space["2"] },
  placeholder: {
    flex: 1,
    minWidth: 0,
    minHeight: POST_AVATAR,
    justifyContent: "center",
  },
  inputSurface: {
    borderRadius: t.radius.md,
    backgroundColor: t.colors.bg,
    borderWidth: 1,
    borderColor: t.colors.outline,
    paddingHorizontal: t.space["2"],
    paddingVertical: t.space["1"],
  },
  inputSurfaceFocused: inputFocusedStyle(t),
  input: {
    ...t.type.body,
    minHeight: INPUT_MIN,
    maxHeight: INPUT_MAX,
    padding: t.space["2"],
    color: t.colors.text,
    textAlignVertical: "top",
  },
  thumbs: { marginHorizontal: t.space["2"], marginBottom: t.space["1"] },
  actions: { flexDirection: "row", alignItems: "center", gap: t.space["1"] },
  actionsSpacer: { flex: 1 },
  pressed: { opacity: 0.86 },
}))
