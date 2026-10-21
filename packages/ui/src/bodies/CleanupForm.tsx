import React, { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { ActivityIndicator, View, Image, Pressable, StyleSheet } from "react-native"
import {
  EVENT_KIND_VALUES,
  MAX_EVENT_ADDRESS_LENGTH,
  MAX_EVENT_DESCRIPTION,
  MAX_EVENT_TITLE,
  MIN_EVENT_DURATION_MINUTES,
  type EventKind,
  type EventSlotDTO,
  type OrganizationRefDTO,
  appErrorCode,
} from "@civfix/contract"
import type { LatLng } from "@civfix/contract/geocode"
import {
  makeThemedStyles,
  useTheme,
  useLayoutMode,
  webCursorPointer,
  webTransition,
  webHover,
  focusRingProps,
} from "../theme"
import { Text, Icon, iconMap } from "../typography"
import { AVATAR_SIZE, Avatar, BringInput, Button, ChoiceField, TextField, Toggle } from "../primitives"
import {
  actableOrganizations,
  useAuthState,
  useMyOrganizations,
  useResolveAddress,
  useReverseLabel,
  resolvedAddressValue,
  reverseLabelText,
} from "../data"
import {
  eventAddressEdit,
  eventAddressPinMoved,
  eventAddressPrefill,
  eventAddressStatus,
  isEventAddressComplete,
  type EventAddressValue,
} from "./eventAddressField"
import { useApi } from "../data/context"
import { uploadMedia } from "../data/uploadMedia"
import { useCamera } from "../capabilities"
import { eventCoverErrorKey } from "./eventCoverModel"
import { LocationPicker, PortraitMapPickStep, eventPinTarget } from "../map"
import { useT } from "../i18n"
import { AddressSearch, type AddressPick } from "./AddressSearch"
import { authorAsSelection, type AuthorAsOption } from "./AuthorAsChips"
import { FEED_CAPTION_MAX } from "./feedShare"
import { scheduleFieldErrors } from "./calendarModel"
import { OrgLogo } from "./host/OrgLogo"
import { InlineDateTimePicker } from "./InlineDateTimePicker"
import { ReportLinkPicker } from "./ReportLinkPicker"
import { linkBlockState } from "./linkReportsModel"
import { TimezoneField } from "./TimezoneField"
import { SlotEditor } from "./SlotEditor"
import {
  cleanupFormWindow,
  dateChangePatch,
  startTimeChangePatch,
  timezoneChangePatch,
  type CleanupFormValue,
} from "./cleanupFormModel"

const COVER_RATIO = 16 / 9

const PERSONAL_HOST = "personal"

/** Rows lead with a 32pt mark, so the rule between them starts where the names do. */
const HOST_DIVIDER_INSET = 16 + AVATAR_SIZE.compact + 12

/**
 * The form's parts in the order they render: what it is, when, where (with the reports it covers), the
 * sign-up slots, the optional details, then the feed post. A host can publish after the first three.
 */
export type CleanupFormSection = "basics" | "when" | "where" | "slots" | "details" | "share"

const ALL_CLEANUP_FORM_SECTIONS: readonly CleanupFormSection[] = [
  "basics",
  "when",
  "where",
  "slots",
  "details",
  "share",
]

/** The first three parts are all a minimal event needs; the rest is optional or already filled in. */
export const ESSENTIAL_CLEANUP_FORM_SECTIONS: readonly CleanupFormSection[] = ["basics", "when", "where"]
export const EXTRA_CLEANUP_FORM_SECTIONS: readonly CleanupFormSection[] = ["slots", "details", "share"]


function KindField({
  value,
  onChange,
}: {
  value: EventKind
  onChange: (kind: EventKind) => void
}) {
  const { t } = useT("event-form")
  const options = useMemo(
    () =>
      EVENT_KIND_VALUES.map((kind) => ({
        key: kind,
        label: t(`enums:eventKind.${kind}`),
        ...(kind === "cleanup" ? { sub: t("field.eventType_cleanup") } : {}),
      })),
    [t],
  )
  return <ChoiceField label={t("field.eventType")} options={options} value={value} onChange={onChange} />
}

function HostField({
  organizations,
  value,
  onChange,
}: {
  organizations: AuthorAsOption[]
  value: string | null
  onChange: (organizationId: string | null) => void
}) {
  const { t } = useT("event-create")
  const { user } = useAuthState()
  const options = useMemo(
    () => [
      {
        key: PERSONAL_HOST,
        label: user?.displayName ?? t("host_as.personal"),
        leading: (
          <Avatar
            name={user?.displayName ?? ""}
            seed={user?.id ?? PERSONAL_HOST}
            photoUrl={user?.avatarUrl ?? null}
            size={AVATAR_SIZE.compact}
            decorative
          />
        ),
      },
      ...organizations.map((org) => ({
        key: org.id,
        label: org.name,
        leading: (
          <OrgLogo name={org.name} logoUrl={org.logoUrl ?? null} size={AVATAR_SIZE.compact} />
        ),
      })),
    ],
    [organizations, t, user?.avatarUrl, user?.displayName, user?.id],
  )
  if (organizations.length === 0) return null
  return (
    <ChoiceField
      label={t("host_as.label")}
      options={options}
      value={value ?? PERSONAL_HOST}
      onChange={(key) => onChange(key === PERSONAL_HOST ? null : key)}
      dividerInset={HOST_DIVIDER_INSET}
      helper={t("host_as.helper")}
    />
  )
}

/** One titled part of the form: the title, an optional line of why, then its fields. */
function FormSection({
  title,
  helper,
  showTitle,
  children,
}: {
  title: string
  helper?: string
  showTitle: boolean
  children: React.ReactNode
}) {
  const styles = useStyles()
  return (
    <View style={styles.section}>
      {showTitle ? (
        <View style={styles.sectionHead}>
          <Text variant="title3" accessibilityRole="header">
            {title}
          </Text>
          {helper ? (
            <Text variant="footnote" style={styles.sectionHelper}>
              {helper}
            </Text>
          ) : null}
        </View>
      ) : null}
      {children}
    </View>
  )
}

function MeetLocationCompact({
  value,
  onConfirmPoint,
  initialCenter,
  centerSettled,
}: {
  value: CleanupFormValue
  onConfirmPoint: (lat: number, lng: number) => void
  initialCenter: LatLng | null
  centerSettled: boolean | undefined
}) {
  const styles = useStyles()
  const th = useTheme()
  const { t: tMap } = useT("map-ui")
  const { t } = useT("event-form")
  const [picking, setPicking] = useState(false)
  const pin = useMemo(() => eventPinTarget(value.eventKind), [value.eventKind])
  const label = useReverseLabel(value.coords)
  // The street address people will meet at reads first; the reverse-geocoded area is only the fallback.
  const display = value.coords ? value.address?.trim() || reverseLabelText(label.data, value.coords) : null

  return (
    <View>
      <Pressable
        onPress={() => setPicking(true)}
        accessibilityRole="button"
        accessibilityLabel={tMap("pickStep.openA11y")}
        {...focusRingProps}
        style={(state) => [
          styles.compactLocBtn,
          webCursorPointer,
          webTransition,
          webHover(state) ? styles.compactLocBtnHovered : null,
          state.pressed ? styles.pressed : null,
        ]}
      >
        <Icon icon={iconMap.MapPin} size="sm" color={value.coords ? th.colors.text : th.colors.text3} />
        <Text
          variant="body"
          style={[styles.compactLocValue, display ? null : styles.compactLocPlaceholder]}
          numberOfLines={1}
        >
          {display ?? t("field.meetPointPlaceholder")}
        </Text>
        <Text variant="footnoteStrong" style={styles.compactLocAction}>
          {value.coords ? t("field.meetPointMove") : t("field.meetPointPick")}
        </Text>
      </Pressable>

      <PortraitMapPickStep
        visible={picking}
        value={value.coords}
        initialCenter={initialCenter}
        centerSettled={centerSettled}
        onConfirm={(lat, lng) => {
          onConfirmPoint(lat, lng)
          setPicking(false)
        }}
        onCancel={() => setPicking(false)}
        pin={pin}
      />
    </View>
  )
}

function MeetAddressField({
  value,
  onPatch,
}: {
  value: CleanupFormValue
  onPatch: (next: EventAddressValue) => void
}) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("event-form")
  const resolution = useResolveAddress(value.coords)
  const near = useCallback((line: string) => t("address.near", { address: line }), [t])

  const current = useMemo<EventAddressValue>(
    () => ({
      address: value.address,
      addressSource: value.addressSource,
      addressPointKey: value.addressPointKey,
    }),
    [value.address, value.addressSource, value.addressPointKey],
  )

  const commit = useRef(onPatch)
  commit.current = onPatch
  const settled = resolvedAddressValue(resolution)
  useEffect(() => {
    const next = eventAddressPrefill({
      coords: value.coords,
      resolution: settled,
      current,
      near,
    })
    if (next) commit.current(next)
  }, [value.coords, settled, current, near])

  const status = eventAddressStatus({
    hasCoords: value.coords !== null,
    isResolving: resolution.isPending,
    resolveFailed: resolution.isError,
    addressSource: value.addressSource,
  })
  const pinMoved = eventAddressPinMoved({ coords: value.coords, current })
  const missing = value.coords !== null && status !== "resolving" && !isEventAddressComplete(value.address)
  const cityHint = resolution.data?.cityStateLabel?.trim() ?? ""

  const line =
    value.coords === null
      ? { tone: "muted" as const, text: t("address.pinFirst") }
      : status === "resolving"
        ? { tone: "muted" as const, text: t("address.resolving") }
        : status === "manual" && value.address.trim().length === 0
          ? {
              tone: "danger" as const,
              text:
                cityHint.length > 0
                  ? t("address.manualRequiredNear", { cityState: cityHint })
                  : t("address.manualRequired"),
            }
          : missing
            ? { tone: "danger" as const, text: t("address.tooShort") }
            : pinMoved
              ? { tone: "muted" as const, text: t("address.pinMoved") }
              : { tone: "muted" as const, text: t("address.confirmHint") }

  return (
    <View style={styles.addressBlock}>
      <TextField
        label={t("address.label")}
        placeholder={status === "manual" ? t("address.placeholderManual") : t("address.placeholder")}
        value={value.address}
        onChangeText={(text) =>
          commit.current(eventAddressEdit({ text, coords: value.coords, current }))
        }
        maxLength={MAX_EVENT_ADDRESS_LENGTH}
        editable={value.coords !== null}
        invalid={line.tone === "danger"}
      />
      <View style={styles.addressNote}>
        {status === "resolving" ? <ActivityIndicator size="small" color={th.colors.text2} /> : null}
        <Text
          variant="footnote"
          style={line.tone === "danger" ? styles.addressError : styles.addressHint}
          accessibilityLiveRegion={line.tone === "danger" ? "polite" : undefined}
        >
          {line.text}
        </Text>
      </View>
    </View>
  )
}

type FormPatch = (partial: Partial<CleanupFormValue>) => void

/**
 * The cover picker's upload. It writes through `mergeIntoCurrent` (a merge into the host's CURRENT value),
 * never `patchRendered`: the upload lands after an await, and a spread of the value captured before it
 * would drop everything typed meanwhile.
 */
function useCoverUpload({
  mergeIntoCurrent,
  patchRendered,
}: {
  mergeIntoCurrent: FormPatch
  patchRendered: FormPatch
}) {
  const api = useApi()
  const camera = useCamera()
  const [coverUploading, setCoverUploading] = useState(false)
  const [coverErrorKey, setCoverErrorKey] = useState<string | null>(null)

  const onPickCover = useCallback(() => {
    if (coverUploading) return
    void (async () => {
      setCoverUploading(true)
      setCoverErrorKey(null)
      try {
        const picked = await camera.pickFromLibrary()
        if (!picked) return
        if (picked.kind !== "image") {
          setCoverErrorKey("cover.error_not_image")
          return
        }
        const uploaded = await uploadMedia({ api, camera, media: picked })
        mergeIntoCurrent({ coverMediaId: uploaded.mediaId, coverPreviewUrl: picked.uri })
      } catch (err) {
        setCoverErrorKey(eventCoverErrorKey(appErrorCode(err)))
      } finally {
        setCoverUploading(false)
      }
    })()
  }, [api, camera, coverUploading, mergeIntoCurrent])

  const onRemoveCover = useCallback(() => {
    setCoverErrorKey(null)
    patchRendered({ coverMediaId: null, coverPreviewUrl: null })
  }, [patchRendered])

  return { coverUploading, coverErrorKey, onPickCover, onRemoveCover }
}

type CoverUpload = ReturnType<typeof useCoverUpload>

/**
 * The organizations the viewer can host as, plus the event's current one when editing. Runs on every step,
 * not only where the chips render, so a selection the viewer lost is cleared from the draft they submit.
 */
function useHostOrganizations(
  value: CleanupFormValue,
  onChange: (next: CleanupFormValue) => void,
  currentOrganization: OrganizationRefDTO | null | undefined,
) {
  const myOrgs = useMyOrganizations()
  const hostOrganizations = useMemo<AuthorAsOption[]>(() => {
    const rows: AuthorAsOption[] = (actableOrganizations(myOrgs.data) ?? []).map((org) => ({
      id: org.id,
      name: org.name,
      logoUrl: org.logoUrl ?? null,
    }))
    if (currentOrganization && !rows.some((row) => row.id === currentOrganization.id)) {
      rows.unshift({
        id: currentOrganization.id,
        name: currentOrganization.name,
        logoUrl: currentOrganization.logoUrl ?? null,
      })
    }
    return rows
  }, [myOrgs.data, currentOrganization])
  const hostOrganizationId = authorAsSelection(
    value.organizationId,
    myOrgs.isSuccess ? hostOrganizations : undefined,
  )
  const latestForm = useRef(value)
  latestForm.current = value
  const commitForm = useRef(onChange)
  commitForm.current = onChange
  useEffect(() => {
    if (value.organizationId === null || hostOrganizationId !== null) return
    commitForm.current({ ...latestForm.current, organizationId: null })
  }, [value.organizationId, hostOrganizationId])

  return { hostOrganizations, hostOrganizationId }
}

function CoverField({ value, cover }: { value: CleanupFormValue; cover: CoverUpload }) {
  const styles = useStyles()
  const { t } = useT("event-form")
  const { coverUploading, coverErrorKey, onPickCover, onRemoveCover } = cover
  return (
    <View style={styles.fieldBlock}>
      <Text variant="footnoteStrong" style={styles.fieldLabel}>{t("cover.label")}</Text>
      {value.coverPreviewUrl ? (
        <View style={styles.coverFrame}>
          <Image
            source={{ uri: value.coverPreviewUrl }}
            style={styles.coverImage}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
          />
        </View>
      ) : null}
      <View style={styles.coverActions}>
        <Button
          variant="secondary"
          size="compact"
          label={
            coverUploading
              ? t("cover.uploading")
              : value.coverPreviewUrl
                ? t("cover.replace")
                : t("cover.add")
          }
          onPress={onPickCover}
          disabled={coverUploading}
        />
        {value.coverPreviewUrl ? (
          <Button
            variant="tertiary"
            size="compact"
            label={t("cover.remove")}
            onPress={onRemoveCover}
            disabled={coverUploading}
          />
        ) : null}
      </View>
      {coverErrorKey ? (
        <Text variant="footnote" style={styles.coverError}>{t(coverErrorKey)}</Text>
      ) : (
        <Text variant="footnote" style={styles.fieldHelp}>{t("cover.hint")}</Text>
      )}
    </View>
  )
}

function BasicsSection({
  value,
  patch,
  hostOrganizations,
  hostOrganizationId,
}: {
  value: CleanupFormValue
  patch: FormPatch
  hostOrganizations: AuthorAsOption[]
  hostOrganizationId: string | null
}) {
  const { t } = useT("event-form")
  const onChangeKind = useCallback((eventKind: EventKind) => patch({ eventKind }), [patch])

  return (
    <>
      <TextField
        label={t("field.title")}
        placeholder={t("field.titlePlaceholder")}
        value={value.title}
        onChangeText={(title) => patch({ title })}
        maxLength={MAX_EVENT_TITLE}
      />

      <KindField value={value.eventKind} onChange={onChangeKind} />

      <HostField
        organizations={hostOrganizations}
        value={hostOrganizationId}
        onChange={(organizationId) => patch({ organizationId })}
      />
    </>
  )
}

function DetailsSection({
  value,
  patch,
  cover,
}: {
  value: CleanupFormValue
  patch: FormPatch
  cover: CoverUpload
}) {
  const styles = useStyles()
  const { t } = useT("event-form")
  return (
    <>
      <TextField
        label={t("field.description")}
        helper={t("field.descriptionHelp")}
        value={value.description}
        onChangeText={(description) => patch({ description })}
        multiline
        maxLength={MAX_EVENT_DESCRIPTION}
      />

      <View style={styles.fieldBlock}>
        <Text variant="footnoteStrong" style={styles.fieldLabel}>{t("field.whatToBring")}</Text>
        <BringInput value={value.bring} onChange={(bring) => patch({ bring })} />
      </View>

      <CoverField value={value} cover={cover} />
    </>
  )
}

function MeetLocationField({
  value,
  patch,
  initialCenter,
  centerSettled,
}: {
  value: CleanupFormValue
  patch: FormPatch
  initialCenter: LatLng | null | undefined
  centerSettled: boolean | undefined
}) {
  const styles = useStyles()
  const { t } = useT("event-form")
  const layoutMode = useLayoutMode()
  const pickMode = layoutMode === "expanded" ? "main-map" : "standalone"
  const compact = layoutMode === "compact"
  const pin = useMemo(() => eventPinTarget(value.eventKind), [value.eventKind])

  const onPickPlace = useCallback(
    (place: AddressPick) => patch({ coords: { lat: place.lat, lng: place.lng } }),
    [patch],
  )

  const onDropPin = useCallback(
    (lat: number, lng: number) => patch({ coords: { lat, lng } }),
    [patch],
  )

  return (
    <>
      <View style={styles.fieldBlock}>
        <Text variant="footnoteStrong" style={styles.fieldLabel}>{t("field.meetLocation")}</Text>
        {compact ? (
          <MeetLocationCompact
            value={value}
            onConfirmPoint={onDropPin}
            initialCenter={initialCenter ?? null}
            centerSettled={centerSettled}
          />
        ) : (
          <>
            <AddressSearch value={value.addrQuery} onChangeText={(addrQuery) => patch({ addrQuery })} onPick={onPickPlace} />
            <LocationPicker value={value.coords} onChange={onDropPin} onClear={() => patch({ coords: null })} initialCenter={initialCenter ?? undefined} centerSettled={centerSettled} mode={pickMode} pin={pin} />
          </>
        )}
      </View>
      <MeetAddressField value={value} onPatch={patch} />
      <TextField
        label={t("field.landmark")}
        placeholder={t("field.spotPlaceholder")}
        value={value.spot}
        onChangeText={(spot) => patch({ spot })}
        maxLength={MAX_EVENT_ADDRESS_LENGTH}
      />
    </>
  )
}

function WhenSection({
  value,
  patch,
  scheduleUnchanged,
}: {
  value: CleanupFormValue
  patch: FormPatch
  scheduleUnchanged: boolean
}) {
  const { t } = useT("event-form")

  const onChangeDate = useCallback((date: Date) => patch(dateChangePatch(value, date)), [patch, value])

  const onChangeStartTime = useCallback(
    (time: Date) => patch(startTimeChangePatch(value, time)),
    [patch, value],
  )

  const onChangeTimezone = useCallback(
    (timezone: string) => patch(timezoneChangePatch(value, timezone)),
    [patch, value],
  )

  const scheduleErrors = useMemo(() => {
    const found = scheduleFieldErrors(value, value.timezone)
    const stale = (key: string | undefined) =>
      key === undefined || (scheduleUnchanged && (key === "date_past" || key === "time_past"))
    const vars = { minutes: MIN_EVENT_DURATION_MINUTES }
    return {
      date: stale(found.date) ? null : t(`error.${found.date}`, vars),
      time: stale(found.time) ? null : t(`error.${found.time}`, vars),
      endTime: found.endTime ? t(`error.${found.endTime}`, vars) : null,
    }
  }, [scheduleUnchanged, t, value])

  return (
    <>
      <InlineDateTimePicker
        date={value.date}
        time={value.time}
        endTime={value.endTime}
        timeZone={value.timezone}
        errors={scheduleErrors}
        onDateChange={onChangeDate}
        onTimeChange={onChangeStartTime}
        onEndTimeChange={(endTime) => patch({ endTime })}
      />
      <TimezoneField value={value.timezone} onChange={onChangeTimezone} />
    </>
  )
}

function ShareSection({
  value,
  patch,
  busy,
}: {
  value: CleanupFormValue
  patch: FormPatch
  busy: boolean
}) {
  const { t } = useT("event-form")
  return (
    <>
      <Toggle
        label={t("share.label")}
        helper={t("share.helper")}
        value={value.shareToFeed}
        onValueChange={(shareToFeed) => {
          if (!busy) patch({ shareToFeed })
        }}
      />
      {value.shareToFeed ? (
        <TextField
          label={t("share.caption_label")}
          placeholder={t("share.caption_placeholder")}
          value={value.feedCaption}
          onChangeText={(feedCaption) => patch({ feedCaption })}
          multiline
          maxLength={FEED_CAPTION_MAX}
          editable={!busy}
        />
      ) : null}
    </>
  )
}

export function CleanupForm({
  value,
  onChange,
  onPatch,
  initialCenter,
  centerSettled,
  existingSlots,
  eventEndUnsaved = false,
  scheduleUnchanged = false,
  sections = ALL_CLEANUP_FORM_SECTIONS,
  showFeedShare = false,
  feedShareBusy = false,
  currentOrganization,
  showSectionTitles = true,
}: {
  value: CleanupFormValue
  onChange: (next: CleanupFormValue) => void
  /** Merges into the host's CURRENT value; for writes that land after an await. */
  onPatch: (partial: Partial<CleanupFormValue>) => void
  initialCenter?: LatLng | null
  /** The host's centre resolution finished with no point, so the pickers offer address search instead of waiting. */
  centerSettled?: boolean
  existingSlots?: readonly EventSlotDTO[]
  eventEndUnsaved?: boolean
  scheduleUnchanged?: boolean
  currentOrganization?: OrganizationRefDTO | null
  sections?: readonly CleanupFormSection[]
  showFeedShare?: boolean
  feedShareBusy?: boolean
  /** Off when the host already names the one part it shows (a step title), so it is not said twice. */
  showSectionTitles?: boolean
}) {
  const styles = useStyles()
  const { t } = useT("event-form")
  const patch = useCallback(
    (partial: Partial<CleanupFormValue>) => onChange({ ...value, ...partial }),
    [onChange, value],
  )
  const cover = useCoverUpload({ mergeIntoCurrent: onPatch, patchRendered: patch })
  const { hostOrganizations, hostOrganizationId } = useHostOrganizations(
    value,
    onChange,
    currentOrganization,
  )

  const shows = (section: CleanupFormSection) => sections.includes(section)
  const linkState = linkBlockState({
    isCleanup: value.eventKind === "cleanup",
    hasCoords: value.coords !== null,
    linkedCount: value.linkedReportIds.length,
  })

  return (
    <View style={styles.form}>
      {shows("basics") ? (
        <FormSection title={t("section.event")} showTitle={false}>
          <BasicsSection
            value={value}
            patch={patch}
            hostOrganizations={hostOrganizations}
            hostOrganizationId={hostOrganizationId}
          />
        </FormSection>
      ) : null}

      {shows("when") ? (
        <FormSection title={t("section.when")} showTitle={showSectionTitles}>
          <WhenSection value={value} patch={patch} scheduleUnchanged={scheduleUnchanged} />
        </FormSection>
      ) : null}

      {shows("where") ? (
        <FormSection title={t("section.where")} showTitle={showSectionTitles}>
          <MeetLocationField
            value={value}
            patch={patch}
            initialCenter={initialCenter}
            centerSettled={centerSettled}
          />
        </FormSection>
      ) : null}

      {shows("where") && linkState !== "hidden" ? (
        <FormSection
          title={t("linkedReports.label")}
          helper={t("linkedReports.help")}
          showTitle={showSectionTitles}
        >
          <ReportLinkPicker
            value={value.linkedReportIds}
            onChange={(linkedReportIds) => patch({ linkedReportIds })}
            center={value.coords}
            state={linkState}
          />
        </FormSection>
      ) : null}

      {shows("slots") ? (
        <FormSection title={t("field.slots")} helper={t("field.slotsHelp")} showTitle={showSectionTitles}>
          <SlotEditor
            value={value.slots}
            onChange={(slots) => patch({ slots })}
            window={cleanupFormWindow(value)}
            timeZone={value.timezone}
            eventEndUnsaved={eventEndUnsaved}
            {...(existingSlots ? { existing: existingSlots } : {})}
          />
        </FormSection>
      ) : null}

      {shows("details") ? (
        <FormSection title={t("section.details")} helper={t("section.details_help")} showTitle={showSectionTitles}>
          <DetailsSection value={value} patch={patch} cover={cover} />
        </FormSection>
      ) : null}

      {shows("share") && showFeedShare ? (
        <FormSection title={t("section.share")} showTitle={showSectionTitles}>
          <ShareSection value={value} patch={patch} busy={feedShareBusy} />
        </FormSection>
      ) : null}
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  form: {
    gap: t.space["8"],
  },
  section: {
    gap: t.space["4"],
  },
  sectionHead: {
    gap: t.space["1"],
  },
  sectionHelper: {
    color: t.colors.text2,
  },
  fieldBlock: {
    gap: t.space["2"],
  },
  fieldLabel: {
    color: t.colors.text2,
  },
  fieldHelp: {
    color: t.colors.text2,
  },
  coverFrame: {
    aspectRatio: COVER_RATIO,
    borderRadius: t.radius.lg,
    overflow: "hidden",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.separator,
    backgroundColor: t.colors.fill,
  },
  coverImage: {
    width: "100%",
    height: "100%",
  },
  coverActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
  },
  coverError: {
    color: t.colors.danger,
  },

  addressBlock: {
    gap: t.space["2"],
  },
  addressNote: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
  },
  addressHint: {
    flexShrink: 1,
    color: t.colors.text2,
  },
  addressError: {
    flexShrink: 1,
    color: t.colors.danger,
  },

  // The phone's meeting point opens the full-screen map pick; it is drawn as the form's field box.
  compactLocBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
    minHeight: 48,
    paddingHorizontal: t.space["4"],
    borderRadius: t.radius.md,
    borderWidth: 1,
    borderColor: t.colors.outline,
    backgroundColor: t.colors.surface,
  },
  compactLocBtnHovered: {
    backgroundColor: t.colors.fill,
  },
  compactLocValue: {
    flex: 1,
    minWidth: 0,
    color: t.colors.text,
  },
  compactLocPlaceholder: {
    color: t.colors.text3,
  },
  compactLocAction: {
    color: t.colors.text,
  },

  pressed: {
    opacity: 0.85,
  },
}))
