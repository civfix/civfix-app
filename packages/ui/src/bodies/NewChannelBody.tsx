import React, { useCallback, useState } from "react"
import { View, StyleSheet } from "react-native"
import { makeThemedStyles, useTheme } from "../theme"
import { Text } from "../typography"
import { KeyboardPinnedFooter, KeyboardPinnedSurface, Button, SectionHeader } from "../primitives"
import { RadioOptionRow } from "../primitives/RadioOptionRow"
import { useComposerAttachments } from "../primitives/useComposerAttachments"
import { useNavStore } from "../nav"
import { useScrollHost } from "../shell/ScrollHost"
import { useT } from "../i18n"
import { GroupIdentityFields } from "./GroupIdentityFields"
import { GroupWizardHeader } from "./GroupWizardHeader"
import { normalizeGroupDraft } from "./groupWizard"
import { canCreateChannel, CHANNEL_DEFAULT_VISIBILITY, type ChannelVisibility } from "./channelWizard"
import { useCreateGroupAndOpen } from "./useCreateGroupAndOpen"

const VISIBILITY_OPTIONS: readonly ChannelVisibility[] = ["private", "public"]

/**
 * A new channel on one page: what it is called and about, then who can join. Subscribers are optional and
 * come later (people join a public channel themselves; an owner adds them from the channel's info), so
 * there is no people step to skip.
 */
export function NewChannelBody() {
  const styles = useStyles()
  const th = useTheme()
  const { ScrollView } = useScrollHost()
  const { t } = useT("channel-create")

  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [visibility, setVisibility] = useState<ChannelVisibility>(CHANNEL_DEFAULT_VISIBILITY)

  const avatar = useComposerAttachments(1)
  const picked = avatar.attachments[0] ?? null

  const { submit, pending, submitError } = useCreateGroupAndOpen()

  const onBack = useCallback(() => useNavStore.getState().back(), [])

  const ready = canCreateChannel(name, description) && !avatar.uploading
  const onCreate = useCallback(() => {
    submit(ready, {
      kind: "channel",
      visibility,
      ...normalizeGroupDraft(name, description),
      memberIds: [],
      ...(picked?.uploadId ? { avatarUploadId: picked.uploadId } : {}),
    })
  }, [submit, ready, name, description, visibility, picked])

  return (
    <KeyboardPinnedSurface style={styles.root}>
      <GroupWizardHeader title={t("title")} backLabel={t("back_a11y")} onBack={onBack} />
      <ScrollView
        style={styles.fill}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <GroupIdentityFields
          avatar={avatar}
          name={name}
          onChangeName={setName}
          description={description}
          onChangeDescription={setDescription}
          labels={{
            avatarA11y: t("avatar_a11y"),
            avatarClearA11y: t("avatar_clear_a11y"),
            nameLabel: t("name_label"),
            namePlaceholder: t("name_placeholder"),
            descriptionLabel: t("description_label"),
            descriptionPlaceholder: t("description_placeholder"),
          }}
        />
        <View accessibilityRole="radiogroup" accessibilityLabel={t("visibility_title")} style={styles.visibility}>
          <SectionHeader title={t("visibility_title")} style={styles.visibilityHeader} />
          {VISIBILITY_OPTIONS.map((value) => (
            <RadioOptionRow
              key={value}
              inset="none"
              tone="messaging"
              label={t(`${value}_label`)}
              sub={t(`${value}_hint`)}
              selected={visibility === value}
              pending={false}
              onPress={() => setVisibility(value)}
            />
          ))}
        </View>
      </ScrollView>
      {submitError ? (
        <Text variant="footnote" color={th.colors.danger} style={styles.errorText} accessibilityRole="alert">
          {t("create_error")}
        </Text>
      ) : null}
      <KeyboardPinnedFooter style={styles.footer}>
        <Button label={t("create")} onPress={onCreate} disabled={!ready || pending} loading={pending} />
      </KeyboardPinnedFooter>
    </KeyboardPinnedSurface>
  )
}

const useStyles = makeThemedStyles((t) => ({
  root: {
    flex: 1,
  },
  fill: {
    flex: 1,
  },
  content: {
    paddingHorizontal: t.space["4"],
    paddingTop: t.space["2"],
    paddingBottom: t.space["6"],
  },
  visibility: {
    marginTop: t.space["3"],
  },
  visibilityHeader: {
    marginBottom: 0,
  },
  errorText: {
    paddingHorizontal: t.space["4"],
    marginBottom: t.space["2"],
  },
  footer: {
    paddingHorizontal: t.space["4"],
    paddingTop: t.space["2"],
    paddingBottom: t.space["4"],
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: t.colors.separator,
  },
}))
