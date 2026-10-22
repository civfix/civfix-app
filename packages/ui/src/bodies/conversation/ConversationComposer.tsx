import React from "react"
import { View, Pressable } from "react-native"
import { TextInput } from "../../primitives/TextInput"
import type { StyleProp, ViewStyle } from "react-native"
import { MESSAGE_BODY_MAX } from "@civfix/contract"
import { focusRingProps, useTheme, webInputReset } from "../../theme"
import { Text, Icon, iconMap } from "../../typography"
import { Button, ComposerModeBar, MentionAutocomplete, ComposerAttachSheet, PollCreateSheet, usePopoverAnchor } from "../../primitives"
import type { AnchorRect, PollCreateInput } from "../../primitives"
import { ComposerThumbs } from "../../primitives/ComposerThumbs"
import { useT } from "../../i18n"
import { resolveComposerSubmit } from "./composerSubmit"
import type { MentionSource } from "../mentionSource"
import type { ComposerModeState } from "./useComposerMode"
import { useComposerStyles } from "./composerStyles"

export function ConversationComposer({
  composer,
  disabled,
  placeholder,
  mentionSource,
  canCreatePoll,
  onCreatePoll,
  pollCreatePending,
  pollCreateError,
  notice,
  style,
}: {
  composer: ComposerModeState
  disabled: boolean
  placeholder: string
  mentionSource: MentionSource
  canCreatePoll: boolean
  onCreatePoll: (input: PollCreateInput) => Promise<boolean>
  pollCreatePending: boolean
  pollCreateError: string | null
  notice?: string
  style?: StyleProp<ViewStyle>
}) {
  const styles = useComposerStyles()
  const th = useTheme()
  const { t } = useT("conversation")
  const { draft, composerMode, editPending, submitMode, att, grow } = composer
  const [attachOpen, setAttachOpen] = React.useState(false)
  const [attachAnchor, setAttachAnchor] = React.useState<AnchorRect | null>(null)
  const { ref: plusRef, measure: measurePlus } = usePopoverAnchor((rect) => {
    setAttachAnchor(rect)
    setAttachOpen(true)
  })
  const [pollCreateOpen, setPollCreateOpen] = React.useState(false)
  const [inputFocused, setInputFocused] = React.useState(false)
  const submitPreview = resolveComposerSubmit(
    submitMode,
    draft,
    att.attachments.length > 0 && att.allUploaded,
  )
  const canSend =
    !disabled &&
    submitPreview.action !== "noop" &&
    (composerMode?.kind === "edit" ? !editPending : !att.uploading)
  const attachDisabled = disabled || composerMode?.kind === "edit"

  return (
    <View style={[styles.composer, style]}>
      {!disabled ? (
        <MentionAutocomplete
          draft={draft}
          onSelect={composer.onPickMention}
          candidates={mentionSource.candidates}
          extraCandidates={mentionSource.extraCandidates}
          style={styles.mentionTray}
        />
      ) : null}

      {!disabled && composerMode?.kind !== "edit" ? (
        <ComposerThumbs
          attachments={att.attachments}
          onRemove={att.removeAttachment}
          style={styles.composerThumbs}
        />
      ) : null}
      {att.attachError && !disabled ? (
        <View style={styles.composerAttachError} accessibilityRole="alert">
          <Icon icon={iconMap.AlertCircle} size="sm" color={th.colors.danger} />
          <Text variant="caption" color={th.colors.danger} style={styles.composerAttachErrorText}>
            {att.attachError}
          </Text>
        </View>
      ) : null}

      {composerMode ? (
        <ComposerModeStrip composerMode={composerMode} onCancel={composer.cancelComposerMode} />
      ) : null}

      {notice ? (
        <View style={styles.composerNotice}>
          <Icon icon={iconMap.Info} size="sm" color={th.colors.text3} />
          <Text variant="caption" color={th.colors.text3} numberOfLines={2}>
            {notice}
          </Text>
        </View>
      ) : null}

      {/* A room that has not loaded cannot take a message, and the field says so by stepping back. */}
      <View style={[styles.composerField, disabled ? styles.composerFieldDisabled : null]} aria-disabled={disabled}>
        <Pressable
          ref={plusRef}
          onPress={measurePlus}
          disabled={attachDisabled}
          accessibilityRole="button"
          accessibilityLabel={t("composer.attach")}
          accessibilityState={{ disabled: attachDisabled }}
          hitSlop={6}
          {...focusRingProps}
          style={({ pressed }) => [
            styles.iconBtn,
            pressed ? styles.pressed : null,
            attachDisabled && !disabled ? styles.iconBtnDisabled : null,
          ]}
        >
          <Icon icon={iconMap.Plus} size="md" color={th.colors.text2} />
        </Pressable>
        <TextInput
          ref={grow.ref}
          value={draft}
          onChangeText={composer.onChangeDraft}
          placeholder={placeholder}
          placeholderTextColor={th.colors.text3}
          style={[
            webInputReset,
            styles.input,
            inputFocused ? styles.inputFocused : null,
            { height: grow.height },
          ]}
          onFocus={() => setInputFocused(true)}
          onBlur={() => setInputFocused(false)}
          onContentSizeChange={grow.onContentSizeChange}
          multiline
          textAlignVertical="center"
          editable={!disabled && !editPending}
          maxLength={MESSAGE_BODY_MAX}
          {...(composer.onComposerKeyPress ? { onKeyPress: composer.onComposerKeyPress } : {})}
          accessibilityLabel={t("composer.input")}
        />
        <Pressable
          onPress={composer.onSend}
          disabled={!canSend}
          accessibilityRole="button"
          accessibilityLabel={composerMode?.kind === "edit" ? t("composer.edit_title") : t("composer.send")}
          accessibilityState={{ disabled: !canSend }}
          {...focusRingProps}
          style={({ pressed }) => [
            styles.sendBtn,
            canSend ? styles.sendBtnActive : styles.sendBtnIdle,
            pressed && canSend ? styles.sendBtnPressed : null,
          ]}
        >
          <Icon
            icon={composerMode?.kind === "edit" ? iconMap.Check : iconMap.ArrowUp}
            size="md"
            color={canSend ? th.colors.onAction : th.colors.text3}
          />
        </Pressable>
      </View>

      <ComposerAttachSheet
        visible={attachOpen}
        onClose={() => setAttachOpen(false)}
        anchor={attachAnchor}
        canCreatePoll={canCreatePoll}
        onPhoto={() => void att.onAttach()}
        onCamera={() => void att.onCapture()}
        onPoll={() => setPollCreateOpen(true)}
      />
      <PollCreateSheet
        visible={pollCreateOpen}
        pending={pollCreatePending}
        error={pollCreateError}
        onCreate={(input) => {
          void onCreatePoll(input).then((ok) => {
            if (ok) setPollCreateOpen(false)
          })
        }}
        onClose={() => setPollCreateOpen(false)}
      />
    </View>
  )
}

function ComposerModeStrip({
  composerMode,
  onCancel,
}: {
  composerMode: NonNullable<ComposerModeState["composerMode"]>
  onCancel: () => void
}) {
  const { t } = useT("conversation")
  const target = composerMode.message
  const excerptBody = (target.body ?? "").replace(/\s+/g, " ").trim()
  if (composerMode.kind === "edit") {
    return (
      <ComposerModeBar mode="edit" appearance="line" title={t("composer.editing")} excerpt={excerptBody} onCancel={onCancel} />
    )
  }
  return (
    <ComposerModeBar
      mode="reply"
      appearance="line"
      title={t("composer.reply_title", { name: target.from?.name ?? t("bubble.reply_unknown_author") })}
      excerpt={excerptBody || t("bubble.reply_media")}
      onCancel={onCancel}
    />
  )
}

/**
 * What a channel shows in place of the composer: for a subscriber, who can post and the mute switch on one
 * line; before joining, the one action that matters.
 */
export function ChannelPillBar({
  mode,
  muted,
  onToggleMute,
  mutePending,
  onJoin,
  joinPending,
  style,
}: {
  mode: "mute-pill" | "join-pill"
  muted: boolean
  onToggleMute: () => void
  mutePending: boolean
  onJoin: () => void
  joinPending: boolean
  style?: StyleProp<ViewStyle>
}) {
  const styles = useComposerStyles()
  const th = useTheme()
  const { t } = useT("conversation")
  if (mode === "join-pill") {
    return (
      <View style={[styles.channelBar, style]}>
        <Text variant="footnote" color={th.colors.text2} style={styles.channelCaption}>
          {t("channel.join_prompt")}
        </Text>
        <Button label={t("channel.join")} size="compact" variant="secondary" success onPress={onJoin} loading={joinPending} disabled={joinPending} />
      </View>
    )
  }
  return (
    <View style={[styles.channelBar, style]}>
      <Text variant="footnote" color={th.colors.text2} style={styles.channelCaption}>
        {t("channel.read_only")}
      </Text>
      <Button
        variant="secondary"
        size="compact"
        icon={iconMap[muted ? "Bell" : "BellOff"]}
        label={muted ? t("channel.unmute") : t("channel.mute")}
        onPress={onToggleMute}
        disabled={mutePending}
      />
    </View>
  )
}
