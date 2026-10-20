import React, { useCallback, useRef, useState } from "react"
import { ActivityIndicator, StyleSheet, View } from "react-native"
import {
  DISPLAY_NAME_MAX_LENGTH,
  ErrorCode,
  HANDLE_MAX_LENGTH,
  HTTPS_URL_MAX_LENGTH,
  MAX_BIO_LENGTH,
  SOCIAL_PLATFORMS,
  SOCIAL_PLATFORM_LABELS,
  SOCIAL_HANDLE_PREFIX,
  errorCopyKey,
  type ErrorCodeTable,
  type UserProfileDTO,
} from "@civfix/contract"
import { makeThemedStyles, useTheme } from "../theme"
import { Text, iconMap } from "../typography"
import {
  Avatar,
  AVATAR_SIZE,
  Button,
  EmptyState,
  KeyboardPinnedFooter,
  KeyboardPinnedSurface,
  SignInPrompt,
  SkeletonGroup,
  SkeletonList,
  SkeletonRow,
  TextField,
} from "../primitives"
import {
  useApi,
  useAuthState,
  useHandleAvailabilityCheck,
  useMyProfile,
  useRequireAuth,
  useUpdatePrivacySettings,
  useUpdateProfile,
} from "../data"
import { useCamera } from "../capabilities"
import { useNavStore } from "../nav"
import { useScrollHost } from "../shell/ScrollHost"
import { useLocale, useT } from "../i18n"
import { dayLabel, todayKey } from "./relativeTime"
import { avatarErrorMessage, uploadAvatar } from "./settings/avatarUpload"
import { OrganizationChoice } from "./settings/OrganizationChoice"
import {
  draftFromSaved,
  normalizeSocialValue,
  profileFormView,
  socialLinksFrom,
  stripHandleAt,
  type HandleLine,
  type ProfileDraft,
  type SavedProfile,
} from "./settings/profileEditorModel"
import { normalizeDonationLink } from "./settings/donationLinkField"
import { useProfileDraftStore } from "./settings/profileDraftStore"

type Translate = (key: string, options?: Record<string, unknown>) => string

const SAVE_ERROR_KEYS: ErrorCodeTable<string> = {
  [ErrorCode.CONFLICT]: "handle.unavailable.taken",
  [ErrorCode.RATE_LIMITED]: "save_error.rate_limited",
  [ErrorCode.VALIDATION]: "save_error.validation",
}

/**
 * Edit profile: everything other people see about you on one page, each field labelled and filled with what is
 * saved, one Save for the lot. The handle is checked as you type and says what changing it costs (a 30-day
 * wait) before you commit to it.
 */
export function SettingsAccountBody() {
  const styles = useStyles()
  const { ScrollView } = useScrollHost()
  const { t } = useT("settings-account")
  const { isAuthenticated, isPending, user } = useAuthState()
  const requireAuth = useRequireAuth()
  const query = useMyProfile()
  const profile = query.data?.profile

  if (!isAuthenticated && !isPending) {
    return (
      <View style={styles.fill}>
        <SignInPrompt
          icon={iconMap.User}
          variant="detail"
          title={t("signedOut.title")}
          body={t("signedOut.body")}
          onSignIn={() => requireAuth(() => {}, { next: "/settings/account" })}
        />
      </View>
    )
  }

  if (isPending || query.isLoading) {
    return (
      <ScrollView style={styles.ground} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <SkeletonGroup>
          <SkeletonRow kind="person" />
          <SkeletonList rows={4} kind="settings" />
        </SkeletonGroup>
      </ScrollView>
    )
  }

  if (query.isError || !profile || !user) {
    return (
      <View style={[styles.fill, styles.ground]}>
        <EmptyState
          kind="error"
          variant="detail"
          icon={iconMap.CloudOff}
          title={t("error.title")}
          body={t("error.body")}
          onRetry={() => void query.refetch()}
        />
      </View>
    )
  }

  return (
    <ProfileEditor
      key={profile.id}
      profile={profile}
      organizationId={user.primaryOrganizationId ?? null}
      handleChangeableAt={user.handleChangeableAt ?? null}
    />
  )
}

function savedFrom(profile: UserProfileDTO, organizationId: string | null): SavedProfile {
  return {
    name: profile.name,
    handle: profile.handle,
    bio: profile.bio,
    socialLinks: profile.socialLinks,
    donationUrl: profile.donationUrl,
    organizationId,
  }
}

function ProfileEditor({
  profile,
  organizationId,
  handleChangeableAt,
}: {
  profile: UserProfileDTO
  organizationId: string | null
  handleChangeableAt: string | null
}) {
  const styles = useStyles()
  const th = useTheme()
  const { ScrollView } = useScrollHost()
  const { t } = useT("settings-account")
  const { t: tDate } = useT("common-datetime")
  const { locale } = useLocale()
  const updateProfile = useUpdateProfile()
  const updatePrivacy = useUpdatePrivacySettings()
  const api = useApi()
  const camera = useCamera()

  const saved = savedFrom(profile, organizationId)
  const [draft, setDraftState] = useState<ProfileDraft>(
    () => useProfileDraftStore.getState().drafts[profile.id] ?? draftFromSaved(saved),
  )
  const setDraft = useCallback(
    (update: (prev: ProfileDraft) => ProfileDraft) =>
      setDraftState((prev) => {
        const next = update(prev)
        useProfileDraftStore.getState().keep(profile.id, next)
        return next
      }),
    [profile.id],
  )
  const [linksOpen, setLinksOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [handleError, setHandleError] = useState<string | null>(null)
  const [avatarState, setAvatarState] = useState<"idle" | "uploading" | { error: string }>("idle")
  const avatarBusyRef = useRef(false)

  const lockMs = handleChangeableAt ? new Date(handleChangeableAt).getTime() : NaN
  const handleLocked = !Number.isNaN(lockMs) && lockMs > Date.now()
  const { availability, checkedHandle } = useHandleAvailabilityCheck(draft.handle, profile.handle)
  const view = profileFormView(
    draft,
    saved,
    {
      checkedHandle,
      data: availability.data,
      isFetching: availability.isFetching,
      isError: availability.isError,
    },
    { handleLocked, saving },
  )

  const set = useCallback(
    <K extends keyof ProfileDraft>(key: K, value: ProfileDraft[K]) => {
      setSaveError(null)
      if (key === "handle") setHandleError(null)
      setDraft((prev) => ({ ...prev, [key]: value }))
    },
    [setDraft],
  )

  const discard = () => {
    useProfileDraftStore.getState().drop(profile.id)
    setDraftState(draftFromSaved(saved))
    setSaveError(null)
    setHandleError(null)
  }

  const onChangeAvatar = useCallback(() => {
    if (avatarBusyRef.current) return
    avatarBusyRef.current = true
    void (async () => {
      try {
        const picked = await camera.pickFromLibrary()
        if (!picked || picked.kind !== "image") return
        setAvatarState("uploading")
        const avatarUploadId = await uploadAvatar(api, camera, picked)
        await updateProfile.mutateAsync({
          handle: profile.handle ?? "",
          displayName: profile.name,
          avatarUploadId,
        })
        setAvatarState("idle")
      } catch (err) {
        setAvatarState({ error: avatarErrorMessage(err, t) })
      } finally {
        avatarBusyRef.current = false
      }
    })()
  }, [api, camera, profile.handle, profile.name, t, updateProfile])

  const onSave = useCallback(async () => {
    if (!view.canSave) return
    setSaving(true)
    setSaveError(null)
    try {
      if (view.profileDirty) {
        try {
          await updateProfile.mutateAsync({
            handle: view.handleTrimmed,
            displayName: view.nameTrimmed,
            bio: view.bioTrimmed.length > 0 ? view.bioTrimmed : null,
            socialLinks: socialLinksFrom(draft.social),
            donationUrl: normalizeDonationLink(draft.donationUrl),
          })
        } catch (err) {
          const key = errorCopyKey(err, SAVE_ERROR_KEYS, "save_error.generic")
          // A handle the server refuses belongs under the handle field, like the live check's answer.
          if (view.handleChanged && (key === "handle.unavailable.taken" || key === "save_error.rate_limited")) {
            setHandleError(key === "save_error.rate_limited" ? t("handle.rate_limited") : t(key, { handle: view.handleTrimmed }))
          } else {
            setSaveError(t(key))
          }
          return
        }
      }
      if (view.organizationDirty) {
        try {
          await updatePrivacy.mutateAsync({ primaryOrganizationId: draft.organizationId })
        } catch {
          setSaveError(t("save_error.organization"))
          return
        }
      }
      useProfileDraftStore.getState().drop(profile.id)
      useNavStore.getState().back()
    } finally {
      setSaving(false)
    }
  }, [draft, profile.id, t, updatePrivacy, updateProfile, view])

  // Link fields that hold something stay open; the rest wait behind "Add a link", so four empty fields do not
  // fill half the form.
  const shownPlatforms = linksOpen
    ? SOCIAL_PLATFORMS
    : SOCIAL_PLATFORMS.filter((p) => draft.social[p].length > 0 || (profile.socialLinks?.[p] ?? "").length > 0)

  const lockedDate = handleChangeableAt
    ? dayLabel(handleChangeableAt, {
        today: tDate("day.today"),
        yesterday: tDate("day.yesterday"),
        locale,
        now: todayKey(),
      })
    : ""

  return (
    <KeyboardPinnedSurface style={[styles.fill, styles.ground]}>
      <ScrollView
        style={styles.fill}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.photoRow}>
          <View>
            <Avatar
              name={draft.name || profile.name}
              seed={profile.id}
              photoUrl={profile.avatarUrl}
              gradient={profile.avatar ?? null}
              size={AVATAR_SIZE.hero}
              decorative
            />
            {avatarState === "uploading" ? (
              <View style={styles.avatarBusy}>
                <ActivityIndicator size="small" color={th.colors.onMedia} />
              </View>
            ) : null}
          </View>
          <View style={styles.photoText}>
            <Button
              variant="secondary"
              size="compact"
              label={avatarState === "uploading" ? t("avatar.uploading") : t("avatar.change")}
              onPress={onChangeAvatar}
              disabled={avatarState === "uploading" || saving}
              accessibilityLabel={t("avatar.change_a11y")}
            />
            {typeof avatarState === "object" ? (
              <Text variant="footnote" color={th.colors.danger} accessibilityRole="alert">
                {avatarState.error}
              </Text>
            ) : (
              <Text variant="footnote">{t("avatar.saves_now")}</Text>
            )}
          </View>
        </View>

        <Field>
          <TextField
            label={t("name.label")}
            value={draft.name}
            onChangeText={(v) => set("name", v)}
            maxLength={DISPLAY_NAME_MAX_LENGTH}
            invalid={!view.nameValid}
            editable={!saving}
            autoComplete="name"
            textContentType="name"
          />
          {!view.nameValid ? <FieldLine tone="danger" text={t("name.empty")} /> : null}
        </Field>

        <Field>
          <TextField
            label={t("handle.label")}
            prefix="@"
            value={draft.handle}
            onChangeText={(v) => set("handle", stripHandleAt(v))}
            maxLength={HANDLE_MAX_LENGTH}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="off"
            spellCheck={false}
            editable={!saving && !handleLocked}
            invalid={handleError !== null || view.handleLine.kind === "invalid" || view.handleLine.kind === "unavailable"}
          />
          {handleError ? (
            <FieldLine tone="danger" text={handleError} />
          ) : (
            <HandleLineView
              line={view.handleLine}
              lockedDate={lockedDate}
              onRetry={() => void availability.refetch()}
              t={t}
            />
          )}
        </Field>

        <Field>
          <TextField
            label={t("bio.label")}
            placeholder={t("bio.placeholder")}
            value={draft.bio}
            onChangeText={(v) => set("bio", v)}
            multiline
            maxLength={MAX_BIO_LENGTH}
            editable={!saving}
          />
          <Text variant="footnote" style={styles.count}>
            {t("bio.count", { current: view.bioCount, max: MAX_BIO_LENGTH })}
          </Text>
        </Field>

        {shownPlatforms.map((platform) => (
          <Field key={platform}>
            <TextField
              label={SOCIAL_PLATFORM_LABELS[platform]}
              prefix={SOCIAL_HANDLE_PREFIX[platform]}
              placeholder={platform === "whatsapp" ? t("links.placeholder_phone") : t("links.placeholder_handle")}
              value={draft.social[platform]}
              onChangeText={(v) => set("social", { ...draft.social, [platform]: v })}
              onBlur={() => set("social", { ...draft.social, [platform]: normalizeSocialValue(platform, draft.social[platform]) })}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType={platform === "whatsapp" ? "phone-pad" : "default"}
              editable={!saving}
              invalid={view.invalidSocial.includes(platform)}
            />
            {view.invalidSocial.includes(platform) ? <FieldLine tone="danger" text={t("links.invalid")} /> : null}
          </Field>
        ))}
        {shownPlatforms.length < SOCIAL_PLATFORMS.length ? (
          <View style={styles.addLink}>
            <Button
              variant="secondary"
              size="compact"
              label={t("links.add")}
              onPress={() => setLinksOpen(true)}
              disabled={saving}
            />
          </View>
        ) : null}
        <Field>
          <TextField
            label={t("donation.label")}
            placeholder={t("donation.placeholder")}
            value={draft.donationUrl}
            onChangeText={(v) => set("donationUrl", v)}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            maxLength={HTTPS_URL_MAX_LENGTH}
            editable={!saving}
            invalid={view.donationInvalid}
          />
          <FieldLine
            tone={view.donationInvalid ? "danger" : "muted"}
            text={view.donationInvalid ? t("donation.invalid") : t("donation.hint")}
          />
        </Field>

        <OrganizationChoice
            value={draft.organizationId}
            onChange={(v) => set("organizationId", v)}
            disabled={saving}
          />
      </ScrollView>

      <KeyboardPinnedFooter style={styles.footer}>
        {saveError ? (
          <Text variant="footnote" color={th.colors.danger} accessibilityRole="alert" accessibilityLiveRegion="polite">
            {saveError}
          </Text>
        ) : null}
        <View style={styles.footerRow}>
          {view.dirty ? (
            <Button variant="secondary" label={t("discard")} onPress={discard} disabled={saving} style={styles.footerButton} />
          ) : null}
          <Button
            label={saving ? t("saving") : t("save")}
            onPress={() => void onSave()}
            loading={saving}
            disabled={!view.canSave}
            style={styles.footerButton}
          />
        </View>
      </KeyboardPinnedFooter>
    </KeyboardPinnedSurface>
  )
}

function Field({ children }: { children: React.ReactNode }) {
  const styles = useStyles()
  return <View style={styles.field}>{children}</View>
}

function FieldLine({ text, tone }: { text: string; tone: "muted" | "danger" | "success" }) {
  const th = useTheme()
  const color = tone === "danger" ? th.colors.danger : tone === "success" ? th.colors.success : undefined
  return (
    <Text variant="footnote" color={color} accessibilityLiveRegion={tone === "muted" ? undefined : "polite"}>
      {text}
    </Text>
  )
}

function HandleLineView({
  line,
  lockedDate,
  onRetry,
  t,
}: {
  line: HandleLine
  lockedDate: string
  onRetry: () => void
  t: Translate
}) {
  const styles = useStyles()
  const th = useTheme()
  switch (line.kind) {
    case "rule":
      return <FieldLine tone="muted" text={t("handle.rule")} />
    case "locked":
      return <FieldLine tone="muted" text={t("handle.locked", { date: lockedDate })} />
    case "invalid":
      return <FieldLine tone="danger" text={t("handle.invalid")} />
    case "checking":
      return (
        <View style={styles.inline}>
          <ActivityIndicator size="small" color={th.colors.text2} />
          <FieldLine tone="muted" text={t("handle.checking")} />
        </View>
      )
    case "available":
      return <FieldLine tone="success" text={t("handle.available", { handle: line.handle })} />
    case "unavailable":
      return <FieldLine tone="danger" text={t(`handle.unavailable.${line.reason}`, { handle: line.handle })} />
    case "check_failed":
      return (
        <View style={styles.inline}>
          <FieldLine tone="danger" text={t("handle.check_failed")} />
          <Button variant="tertiary" size="compact" label={t("common:try_again")} onPress={onRetry} />
        </View>
      )
  }
}

const useStyles = makeThemedStyles((t) => ({
  fill: {
    flex: 1,
  },
  // A form sits on the plain ground, like the first-run profile form: the outlined fields carry their own
  // edges, and a grouped grey ground would swallow the secondary and disabled buttons' fill.
  ground: {
    backgroundColor: t.colors.bg,
  },
  content: {
    paddingHorizontal: t.space["4"],
    paddingTop: t.space["4"],
    paddingBottom: t.space["8"],
    gap: t.space["5"],
  },
  photoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["4"],
  },
  photoText: {
    flex: 1,
    alignItems: "flex-start",
    gap: t.space["1"],
  },
  avatarBusy: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: t.radius.pill,
    backgroundColor: t.colors.scrim,
  },
  field: {
    gap: t.space["2"],
  },
  count: {
    textAlign: "right",
  },
  inline: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
  },
  addLink: {
    alignItems: "flex-start",
  },
  footerRow: {
    flexDirection: "row",
    gap: t.space["2"],
  },
  footerButton: {
    flex: 1,
  },
  footer: {
    gap: t.space["2"],
    paddingHorizontal: t.space["4"],
    paddingTop: t.space["3"],
    paddingBottom: t.space["4"],
    backgroundColor: t.colors.bg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: t.colors.separator,
  },
}))
