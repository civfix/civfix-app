import React, { useCallback, useMemo, useState } from "react"
import { View, StyleSheet } from "react-native"
import type { PersonDTO } from "@civfix/contract"
import { makeThemedStyles, useTheme } from "../theme"
import { Text } from "../typography"
import { KeyboardPinnedFooter, KeyboardPinnedSurface, Button, SectionHeader } from "../primitives"
import { useComposerAttachments } from "../primitives/useComposerAttachments"
import { useAuthState } from "../data"
import { useNavStore } from "../nav"
import { useT } from "../i18n"
import { MemberPicker } from "./MemberPicker"
import { GroupIdentityFields } from "./GroupIdentityFields"
import { GroupWizardHeader } from "./GroupWizardHeader"
import { canCreateGroupWith, normalizeGroupDraft } from "./groupWizard"
import { useCreateGroupAndOpen } from "./useCreateGroupAndOpen"
import { personToSearchResult } from "./memberSelect"
import { usePeopleToMessage } from "./usePeopleToMessage"

/**
 * A new group on one page: its name (and an optional photo) and an optional description at the top, the people
 * below, Create at the foot. The people you message and follow are listed before anyone types, so a group of
 * three is a name and two taps.
 */
export function NewGroupBody() {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("group-create")
  const { user } = useAuthState()
  const viewerId = user?.id ?? null

  const [selected, setSelected] = useState<PersonDTO[]>([])
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")

  const avatar = useComposerAttachments(1)
  const picked = avatar.attachments[0] ?? null

  const { submit, pending, submitError } = useCreateGroupAndOpen()
  const people = usePeopleToMessage()
  const suggested = useMemo(
    () => [...people.recent, ...people.following].map(personToSearchResult),
    [people],
  )

  const excludeIds = useMemo(() => (viewerId ? [viewerId] : []), [viewerId])

  const onBack = useCallback(() => useNavStore.getState().back(), [])

  const ready = canCreateGroupWith(name, selected.length) && !avatar.uploading
  const onCreate = useCallback(() => {
    submit(ready, {
      kind: "group",
      visibility: "private",
      ...normalizeGroupDraft(name, description),
      memberIds: selected.map((p) => p.id),
      ...(picked?.uploadId ? { avatarUploadId: picked.uploadId } : {}),
    })
  }, [submit, ready, name, description, selected, picked])

  return (
    <KeyboardPinnedSurface style={styles.root}>
      <GroupWizardHeader title={t("title_new")} backLabel={t("back_a11y")} onBack={onBack} />
      <View style={styles.fill}>
        <MemberPicker
          selected={selected}
          onChange={setSelected}
          excludeIds={excludeIds}
          suggested={suggested}
          suggestedLabel={t("suggested")}
          header={
            <View style={styles.identity}>
              <GroupIdentityFields
                avatar={avatar}
                name={name}
                onChangeName={setName}
                description={description}
                onChangeDescription={setDescription}
                nameHelper={selected.length > 0 && name.trim().length === 0 ? t("name_needed") : null}
                labels={{
                  avatarA11y: t("avatar_a11y"),
                  avatarClearA11y: t("avatar_clear_a11y"),
                  nameLabel: t("name_label"),
                  namePlaceholder: t("name_placeholder"),
                  descriptionLabel: t("description_label"),
                  descriptionPlaceholder: t("description_placeholder"),
                }}
              />
              <SectionHeader
                title={t("members_label")}
                style={styles.membersLabel}
              />
            </View>
          }
        />
      </View>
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
  identity: {
    paddingTop: t.space["2"],
  },
  membersLabel: {
    marginTop: t.space["3"],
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
