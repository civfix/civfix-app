import React, { useCallback, useMemo, useState } from "react"
import { ActivityIndicator, View } from "react-native"
import { DISPLAY_NAME_MAX_LENGTH, ErrorCode, HANDLE_MAX_LENGTH, errorCopyKey, type ErrorCodeTable } from "@civfix/contract"
import { makeThemedStyles, useTheme } from "../theme"
import { Text } from "../typography"
import { useT } from "../i18n"
import { Avatar } from "../primitives/Avatar"
import { Button } from "../primitives/Button"
import { TextField } from "../primitives/TextField"
import { AgeConfirmation } from "../primitives/AgeConfirmation"
import { TermsConfirmation } from "../primitives/TermsConfirmation"
import { firstRunModel, stripHandlePrefix, type FirstRunView } from "../data/firstRunModel"
import { useHandleAvailabilityCheck, useUpdateProfile } from "../data/hooks/social"
import { ErrorLine } from "./ErrorLine"

const SAVE_ERROR_KEYS: ErrorCodeTable<string> = {
  [ErrorCode.VALIDATION]: "errors.validation",
  [ErrorCode.CONFLICT]: "errors.conflict",
}

export interface FirstRunUser {
  id: string
  displayName: string
  avatarUrl?: string | null
}

export interface FirstRunForm {
  user: FirstRunUser
  name: string
  setName: (next: string) => void
  handle: string
  setHandle: (next: string) => void
  ageConfirmed: boolean
  setAgeConfirmed: (next: boolean) => void
  termsConfirmed: boolean
  setTermsConfirmed: (next: boolean) => void
  view: FirstRunView
  retryHandleCheck: () => void
  submit: () => void
  submitting: boolean
  error: string | null
}

/** One state for the shared fields and actions, so each host only decides the container. */
export function useFirstRunForm(user: FirstRunUser): FirstRunForm {
  const { t } = useT("first-run")
  const update = useUpdateProfile()
  const [name, setName] = useState(() => user.displayName.trim())
  const [handle, setHandleRaw] = useState("")
  const [ageConfirmed, setAgeConfirmed] = useState(false)
  const [termsConfirmed, setTermsConfirmed] = useState(false)
  const { availability, checkedHandle } = useHandleAvailabilityCheck(handle, null)
  const view = firstRunModel({
    first: name,
    last: "",
    handle,
    checkedHandle,
    availability,
    ageConfirmed,
    termsConfirmed,
    submitting: update.isPending,
  })
  const { refetch } = availability
  const retryHandleCheck = useCallback(() => void refetch(), [refetch])
  const setHandle = useCallback((next: string) => setHandleRaw(stripHandlePrefix(next)), [])
  const { mutate } = update
  const { canSubmit, trimmedHandle, displayName } = view
  const submit = useCallback(() => {
    if (!canSubmit) return
    mutate({ handle: trimmedHandle, displayName })
  }, [canSubmit, mutate, trimmedHandle, displayName])
  const error = update.isError ? t(errorCopyKey(update.error, SAVE_ERROR_KEYS, "errors.fallback")) : null

  return {
    user,
    name,
    setName,
    handle,
    setHandle,
    ageConfirmed,
    setAgeConfirmed,
    termsConfirmed,
    setTermsConfirmed,
    view,
    retryHandleCheck,
    submit,
    submitting: update.isPending,
    error,
  }
}

/**
 * The profile a new account still needs before it can post: the name and handle everyone else sees, and
 * the age and terms consent. The preview at the top is the live result of the two fields, which is the
 * clearest way to say what they are for.
 */
export function FirstRunFields({ form }: { form: FirstRunForm }) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("first-run")
  const { view, user } = form
  const previewName = view.displayName || t("preview.name_placeholder")
  // The preview only shows a handle the person can actually have.
  const handleShown = view.available && view.trimmedHandle
  const previewHandle = handleShown ? `@${view.trimmedHandle}` : t("preview.handle_placeholder")
  return (
    <View style={styles.stack}>
      <View style={styles.preview} accessible accessibilityLabel={t("preview.a11y", { name: previewName, handle: previewHandle })}>
        <Avatar name={view.displayName || view.previewName} seed={user.id} photoUrl={user.avatarUrl ?? undefined} size={48} />
        <View style={styles.previewCopy}>
          <Text variant="headline" numberOfLines={1}>
            {previewName}
          </Text>
          <Text variant="footnote" color={handleShown ? th.colors.text2 : th.colors.text3} numberOfLines={1}>
            {previewHandle}
          </Text>
        </View>
      </View>
      <Text variant="footnote" color={th.colors.text2}>
        {t("preview.caption")}
      </Text>
      <TextField
        label={t("name.label")}
        placeholder={t("name.placeholder")}
        value={form.name}
        onChangeText={form.setName}
        maxLength={DISPLAY_NAME_MAX_LENGTH}
        autoComplete="name"
        textContentType="name"
      />
      <View style={styles.field}>
        <TextField
          label={t("handle.label")}
          prefix="@"
          value={form.handle}
          invalid={Boolean(view.trimmedHandle) && (!view.handleValid || view.taken)}
          onChangeText={form.setHandle}
          maxLength={HANDLE_MAX_LENGTH}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="off"
          spellCheck={false}
        />
        <HandleHint view={view} handle={view.trimmedHandle} onRetry={form.retryHandleCheck} />
      </View>
      <View style={styles.consent}>
        <AgeConfirmation confirmed={form.ageConfirmed} onConfirmedChange={form.setAgeConfirmed} />
        <TermsConfirmation confirmed={form.termsConfirmed} onConfirmedChange={form.setTermsConfirmed} />
      </View>
      {form.error ? <ErrorLine message={form.error} /> : null}
    </View>
  )
}

export function FirstRunActions({ form, onSignOut }: { form: FirstRunForm; onSignOut: () => void }) {
  const styles = useStyles()
  const { t } = useT("first-run")
  return (
    <View style={styles.actions}>
      <Button
        label={form.submitting ? t("saving") : t("finish")}
        loading={form.submitting}
        disabled={!form.view.canSubmit}
        onPress={form.submit}
      />
      <Button label={t("sign_out")} variant="tertiary" size="compact" disabled={form.submitting} onPress={onSignOut} />
    </View>
  )
}

function HandleHint({ view, handle, onRetry }: { view: FirstRunView; handle: string; onRetry: () => void }) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("first-run")
  const { content, color } = useMemo(() => {
    if (handle && !view.handleValid) return { content: t("handle.invalid"), color: th.colors.danger }
    if (view.checking) return { content: t("handle.checking"), color: th.colors.text2 }
    if (view.available) return { content: t("handle.available", { handle }), color: th.colors.success }
    if (view.taken) return { content: t("handle.taken", { handle }), color: th.colors.danger }
    if (view.checkFailed) return { content: t("handle.check_failed"), color: th.colors.danger }
    return { content: t("handle.rule"), color: th.colors.text2 }
  }, [handle, view, t, th])
  return (
    <View style={styles.hint} accessibilityLiveRegion="polite">
      {view.checking ? <ActivityIndicator size="small" color={th.colors.text2} /> : null}
      <Text variant="footnote" color={color} style={styles.hintText}>
        {content}
      </Text>
      {view.checkFailed && !view.checking ? (
        <Button label={t("handle.retry")} variant="tertiary" size="compact" onPress={onRetry} />
      ) : null}
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  stack: {
    gap: t.space["4"],
  },
  preview: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
    marginBottom: -t.space["2"],
  },
  previewCopy: {
    flex: 1,
    minWidth: 0,
  },
  field: {
    gap: t.space["2"],
  },
  hint: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
    minHeight: t.space["5"],
  },
  hintText: {
    flexShrink: 1,
  },
  consent: {
    gap: t.space["1"],
  },
  actions: {
    gap: t.space["2"],
    alignItems: "stretch",
  },
}))
