import React, { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { View, Pressable } from "react-native"
import type { ReportCategory } from "@civfix/contract"
import { MAX_REPORT_ADDR_LENGTH } from "@civfix/contract"
import { type LatLng } from "@civfix/contract/geocode"
import { makeThemedStyles, useTheme, useLayoutMode, focusRingProps, webCursor, webHover, webTransition } from "../../theme"
import { Text, Icon, iconMap } from "../../typography"
import { Button, IconButton, SectionHeader, TextField, LIST_LEADING } from "../../primitives"
import { LocationPicker, reportPinTarget } from "../../map"
import {
  useReverseLabel,
  reverseLabelText,
  useResolveAddress,
  resolvedAddressValue,
  useResolveJurisdiction,
} from "../../data"
import { useDraftReportStore } from "../../report/draftStore"
import { routeCardState } from "../../report/routeCard"
import { useT } from "../../i18n"
import { AddressSearch, type AddressPick } from "../AddressSearch"
import { reportAddressPrefill } from "../reportAddressField"
import { useApproxCenter } from "./useApproxCenter"

/** Where the report goes once it is sent, said once as the location's second line. */
function useRouteLine(point: LatLng | null): { text: string | null; retry: (() => void) | null } {
  const { t } = useT("report-wizard")
  const jurisdiction = useResolveJurisdiction(point)
  const route = routeCardState(point !== null, jurisdiction)
  switch (route.kind) {
    case "no_point":
      return { text: null, retry: null }
    case "routable":
      return { text: t("review.route_routable", { name: route.name }), retry: null }
    case "new_area":
      return { text: t("review.route_new_area", { cityState: route.cityState }), retry: null }
    case "uncovered":
      return { text: t("review.route_uncovered"), retry: null }
    case "unavailable":
      return { text: t("review.route_unavailable"), retry: () => void jurisdiction.refetch() }
    default:
      return { text: t("review.route_resolving"), retry: null }
  }
}

function useAddressPrefill(point: LatLng | null) {
  const { t } = useT("report-wizard")
  const addr = useDraftReportStore((s) => s.draft.addr)
  const addrEdited = useDraftReportStore((s) => s.draft.addrEdited)
  const setPrefilledAddress = useDraftReportStore((s) => s.setPrefilledAddress)
  const resolution = resolvedAddressValue(useResolveAddress(point))
  const near = useCallback((line: string) => t("review.where_near", { address: line }), [t])
  const prefillRef = useRef(setPrefilledAddress)
  prefillRef.current = setPrefilledAddress
  useEffect(() => {
    const next = reportAddressPrefill({ hasPoint: point !== null, resolution, currentAddr: addr, addrEdited, near })
    if (next !== null) prefillRef.current(next)
  }, [point, resolution, addr, addrEdited, near])
}

/**
 * The report's place: one row that says where the pin is and where the report goes from there. A phone
 * opens the full map to place the pin; a wide screen places it on the live map beside the form. Either way
 * the pin can always be placed by hand, so a refused location permission never blocks a report.
 */
export function LocationSection({ onOpenPicker }: { onOpenPicker: () => void }) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("report-wizard")
  const compact = useLayoutMode() === "compact"
  const lat = useDraftReportStore((s) => s.draft.lat)
  const lng = useDraftReportStore((s) => s.draft.lng)
  const addr = useDraftReportStore((s) => s.draft.addr)
  const category = useDraftReportStore((s) => s.draft.category) as ReportCategory | null
  const setLocation = useDraftReportStore((s) => s.setLocation)
  const clearLocation = useDraftReportStore((s) => s.clearLocation)
  const setAddress = useDraftReportStore((s) => s.setAddress)
  const point = useMemo(() => (lat != null && lng != null ? { lat, lng } : null), [lat, lng])
  const [editing, setEditing] = useState(false)
  const [query, setQuery] = useState("")

  useAddressPrefill(point)
  const reverse = useReverseLabel(point)
  const route = useRouteLine(point)
  const pin = useMemo(() => reportPinTarget(category), [category])
  const center = useApproxCenter(true, !compact)

  const place = point ? addr?.trim() || reverseLabelText(reverse.data, point) : null
  const title = place ?? (compact ? t("compose.location_set") : t("compose.location_hint_expanded"))
  const sub = point ? route.text : compact ? t("compose.location_set_sub") : null

  const body = (
    <>
      <View style={styles.lead}>
        <Icon icon={iconMap.MapPin} size="md" color={point ? th.colors.text : th.colors.text2} />
      </View>
      <View style={styles.text}>
        {point || compact ? (
          <Text variant="headline" numberOfLines={2}>
            {title}
          </Text>
        ) : (
          <Text variant="body" color={th.colors.text2}>
            {title}
          </Text>
        )}
        {sub ? <Text variant="footnote">{sub}</Text> : null}
      </View>
    </>
  )

  return (
    <View>
      <SectionHeader title={t("compose.location_label")} />
      {compact ? (
        <Pressable
          onPress={onOpenPicker}
          accessibilityRole="button"
          accessibilityLabel={place ? `${place}. ${t("compose.location_open_a11y")}` : t("compose.location_open_a11y")}
          {...focusRingProps}
          style={(state) => [styles.row, webTransition, webCursor(), webHover(state) || state.pressed ? styles.rowActive : null]}
        >
          {body}
          <Icon icon={iconMap.ChevronRight} size="sm" color={th.colors.text3} />
        </Pressable>
      ) : (
        <View style={styles.expanded}>
          <AddressSearch
            value={query}
            onChangeText={setQuery}
            onPick={(pick: AddressPick) => setLocation(pick.lat, pick.lng, "manual")}
          />
          <View style={styles.row}>
            {body}
            {point ? (
              <IconButton icon={iconMap.Close} accessibilityLabel={t("compose.location_clear")} onPress={clearLocation} />
            ) : null}
          </View>
          <LocationPicker
            value={point}
            onChange={(pickLat, pickLng) => setLocation(pickLat, pickLng, "manual")}
            onClear={clearLocation}
            initialCenter={center.center ?? undefined}
            centerSettled={center.settled}
            mode="main-map"
            headless
            pin={pin}
          />
        </View>
      )}
      {route.retry ? (
        <View style={styles.editRow}>
          <Button label={t("submit.try_again")} variant="tertiary" size="compact" onPress={route.retry} />
        </View>
      ) : null}
      {point ? (
        editing ? (
          <TextField
            label={t("compose.address_label")}
            value={addr ?? ""}
            onChangeText={setAddress}
            maxLength={MAX_REPORT_ADDR_LENGTH}
            autoFocus
          />
        ) : (
          <View style={styles.editRow}>
            <Button label={t("compose.address_edit")} variant="tertiary" size="compact" onPress={() => setEditing(true)} />
          </View>
        )
      ) : null}
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
    minHeight: 64,
    paddingVertical: t.space["2"],
    marginHorizontal: -t.space["2"],
    paddingHorizontal: t.space["2"],
    borderRadius: t.radius.sm,
  },
  rowActive: {
    backgroundColor: t.colors.fill,
  },
  lead: {
    width: LIST_LEADING,
    height: LIST_LEADING,
    alignItems: "center",
    justifyContent: "center",
  },
  text: {
    flex: 1,
    minWidth: 0,
    gap: t.space.hair,
  },
  expanded: {
    gap: t.space["2"],
  },
  editRow: {
    alignItems: "flex-start",
    marginLeft: LIST_LEADING + t.space["3"] - t.space["4"],
  },
}))
