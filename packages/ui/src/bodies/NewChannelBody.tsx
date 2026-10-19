import React, { useCallback, useMemo, useState } from "react"
import { View, Pressable, StyleSheet } from "react-native"
import type { PersonDTO } from "@civfix/contract"
import { makeThemedStyles, useTheme, focusRingProps } from "../theme"
import { Text, Icon, iconMap } from "../typography"
import type { IconName } from "../typography"
import { KeyboardPinnedFooter, KeyboardPinnedSurface, Button } from "../primitives"
import { useComposerAttachments } from "../primitives/useComposerAttachments"
import { useAuthState } from "../data"
import { useNavStore } from "../nav"
import { useScrollHost } from "../shell/ScrollHost"
import { useT } from "../i18n"
import { MemberPicker } from "./MemberPicker"
import { GroupIdentityFields } from "./GroupIdentityFields"
import { GroupWizardHeader, useGroupWizardHeaderStyles } from "./GroupWizardHeader"
import { normalizeGroupDraft } from "./groupWizard"
import { shouldOfferChannelSkip } from "./channelSkip"
import {
  canProceedFromChannelIdentity,
  canCreateChannel,
  CHANNEL_DEFAULT_VISIBILITY,
  type ChannelWizardStep,
  type ChannelVisibility,
} from "./channelWizard"
import { useCreateGroupAndOpen } from "./useCreateGroupAndOpen"

const VISIBILITY_OPTIONS: ReadonlyArray<{ value: ChannelVisibility; icon: IconName }> = [
  { value: "private", icon: "Lock" },
  { value: "public", icon: "Globe" },
]

export function NewChannelBody() {
  const styles = useStyles()
  const headerStyles = useGroupWizardHeaderStyles()
  const th = useTheme()
  const { ScrollView } = useScrollHost()
  const { t } = useT("channel-create")
  const { user } = useAuthState()
  const viewerId = user?.id ?? null

  const [step, setStep] = useState<ChannelWizardStep>("identity")
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [visibility, setVisibility] = useState<ChannelVisibility>(CHANNEL_DEFAULT_VISIBILITY)
  const [selected, setSelected] = useState<PersonDTO[]>([])

  const avatar = useComposerAttachments(1)
  const picked = avatar.attachments[0] ?? null

  const { submit, pending, submitError } = useCreateGroupAndOpen()

  const excludeIds = useMemo(() => (viewerId ? [viewerId] : []), [viewerId])

  const onBack = useCallback(() => {
    if (step === "members") setStep("visibility")
    else if (step === "visibility") setStep("identity")
    else useNavStore.getState().back()
  }, [step])

  const onNextIdentity = useCallback(() => {
    if (canProceedFromChannelIdentity(name, description) && !avatar.uploading) setStep("visibility")
  }, [name, description, avatar.uploading])

  const onCreate = useCallback(() => {
    submit(canCreateChannel(name, description) && !avatar.uploading, {
      kind: "channel",
      visibility,
      ...normalizeGroupDraft(name, description),
      memberIds: selected.map((p) => p.id),
      ...(picked?.uploadId ? { avatarUploadId: picked.uploadId } : {}),
    })
  }, [submit, name, description, visibility, avatar.uploading, selected, picked])

  const identityNextDisabled = !canProceedFromChannelIdentity(name, description) || avatar.uploading
  const createDisabled = !canCreateChannel(name, description) || avatar.uploading || pending

  const headerTitle =
    step === "identity"
      ? t("title")
      : step === "visibility"
        ? t("visibility_title")
        : t("add_members")

  return (
    <KeyboardPinnedSurface style={styles.root}>
      <GroupWizardHeader
        title={headerTitle}
        backLabel={t("back_a11y")}
        onBack={onBack}
        trailing={
          shouldOfferChannelSkip(step, selected.length) ? (
            <Pressable
              onPress={onCreate}
              disabled={createDisabled}
              accessibilityRole="button"
              accessibilityLabel={t("skip")}
              hitSlop={8}
              {...focusRingProps}
              style={({ pressed }) => [styles.skipBtn, pressed ? headerStyles.backPressed : null]}
            >
              <Text variant="headline" style={[styles.skipText, createDisabled ? styles.skipDisabled : null]}>{t("skip")}</Text>
            </Pressable>
          ) : null
        }
      />

      {step === "identity" ? (
        <>
          <ScrollView
            style={styles.fill}
            contentContainerStyle={styles.identityContent}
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
          </ScrollView>
          <KeyboardPinnedFooter style={styles.footer}>
            <Button label={t("next")} onPress={onNextIdentity} disabled={identityNextDisabled} />
          </KeyboardPinnedFooter>
        </>
      ) : step === "visibility" ? (
        <>
          <ScrollView
            style={styles.fill}
            contentContainerStyle={styles.identityContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View accessibilityRole="radiogroup" accessibilityLabel={t("visibility_title")}>
              {VISIBILITY_OPTIONS.map((opt) => {
                const active = visibility === opt.value
                return (
                  <Pressable
                    key={opt.value}
                    onPress={() => setVisibility(opt.value)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: active }}
                    accessibilityLabel={t(`${opt.value}_label`)}
                    {...focusRingProps}
                    style={({ pressed }) => [
                      styles.radioRow,
                      active ? styles.radioRowActive : null,
                      pressed ? styles.radioPressed : null,
                    ]}
                  >
                    <Icon
                      icon={iconMap[opt.icon]}
                      size="md"
                      color={active ? th.colors.action : th.colors.text2}
                    />
                    <View style={styles.radioText}>
                      <Text variant="headline" style={styles.radioLabel}>{t(`${opt.value}_label`)}</Text>
                      <Text variant="caption" style={styles.radioHint}>{t(`${opt.value}_hint`)}</Text>
                    </View>
                    <View style={[styles.radioDot, active ? styles.radioDotActive : null]}>
                      {active ? <View style={styles.radioDotInner} /> : null}
                    </View>
                  </Pressable>
                )
              })}
            </View>
          </ScrollView>
          <KeyboardPinnedFooter style={styles.footer}>
            <Button label={t("next")} onPress={() => setStep("members")} />
          </KeyboardPinnedFooter>
        </>
      ) : (
        <>
          <View style={styles.fill}>
            <MemberPicker
              selected={selected}
              onChange={setSelected}
              excludeIds={excludeIds}
              emptyPromptBody={t("subscriber_prompt")}
            />
          </View>
          {submitError ? (
            <Text variant="captionStrong" style={[styles.errorText, styles.submitError]} accessibilityRole="alert">
              {t("create_error")}
            </Text>
          ) : null}
          <KeyboardPinnedFooter style={styles.footer}>
            <Button
              label={t("create")}
              onPress={onCreate}
              disabled={createDisabled}
              loading={pending}
            />
          </KeyboardPinnedFooter>
        </>
      )}
    </KeyboardPinnedSurface>
  )
}

const useStyles = makeThemedStyles((t) => ({
  root: {
    flex: 1,
  },
  skipBtn: {
    paddingHorizontal: t.space["2"],
    height: 36,
    justifyContent: "center",
    marginRight: -t.space["2"],
  },
  skipText: {
    color: t.colors.action,
  },
  skipDisabled: {
    opacity: 0.4,
  },
  fill: {
    flex: 1,
  },
  identityContent: {
    paddingHorizontal: t.space["4"],
    paddingBottom: t.space["6"],
  },
  radioRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
    padding: t.space["3"],
    marginTop: t.space["3"],
    borderRadius: t.radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.separator,
    backgroundColor: t.colors.fill,
  },
  radioRowActive: {
    borderColor: t.colors.action,
    backgroundColor: t.colors.fill,
  },
  radioPressed: {
    opacity: 0.85,
  },
  radioText: {
    flex: 1,
    minWidth: 0,
  },
  radioLabel: {
    color: t.colors.text,
  },
  radioHint: {
    color: t.colors.text2,
    marginTop: t.space.hair,
  },
  radioDot: {
    width: 20,
    height: 20,
    borderRadius: t.radius.sm,
    borderWidth: 2,
    borderColor: t.colors.separator,
    alignItems: "center",
    justifyContent: "center",
  },
  radioDotActive: {
    borderColor: t.colors.action,
  },
  radioDotInner: {
    width: 10,
    height: 10,
    borderRadius: t.radius.pill,
    backgroundColor: t.colors.action,
  },
  errorText: {
    color: t.colors.danger,
    textAlign: "center",
    marginBottom: t.space["2"],
  },
  submitError: {
    paddingHorizontal: t.space["4"],
  },
  footer: {
    paddingHorizontal: t.space["4"],
    paddingTop: t.space["2"],
    paddingBottom: t.space["4"],
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: t.colors.separator,
  },
}))
