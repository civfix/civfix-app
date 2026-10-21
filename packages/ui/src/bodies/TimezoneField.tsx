import React, { useEffect, useMemo, useState } from "react"
import { View, StyleSheet } from "react-native"
import { COMMON_TIMEZONES, supportedTimeZones } from "@civfix/contract/datetime"
import { makeThemedStyles, focusRingProps, webCursorPointer } from "../theme"
import { Text } from "../typography"
import { TextField } from "../primitives"
import { RadioOptionRow } from "../primitives/RadioOptionRow"
import { useLocale, useT, useViewerTimeZone } from "../i18n"
import { makeZoneDisplayNameCache, warmZoneDisplayNames } from "./calendarModel"

const MAX_TIMEZONE_ROWS = 8

const displayNames = makeZoneDisplayNameCache()

let everyZone: readonly string[] | null = null

function allTimeZones(): readonly string[] {
  everyZone ??= supportedTimeZones()
  return everyZone
}

function normalize(value: string): string {
  return value.toLowerCase().replace(/_/g, " ")
}

function matchingTimeZones(
  zones: readonly string[],
  query: string,
  locale: string,
  limit = MAX_TIMEZONE_ROWS,
): string[] {
  const needle = normalize(query.trim())
  if (needle === "") return zones.slice(0, limit)
  const out: string[] = []
  for (const zone of zones) {
    if (normalize(zone).includes(needle)) {
      out.push(zone)
      if (out.length === limit) return out
    }
  }
  const byId = new Set(out)
  for (const zone of zones) {
    if (byId.has(zone)) continue
    if (normalize(displayNames.get(zone, locale)).includes(needle)) {
      out.push(zone)
      if (out.length === limit) break
    }
  }
  return out
}

export interface TimezoneFieldProps {
  value: string
  onChange?: (timezone: string) => void
}

export function TimezoneField({ value, onChange }: TimezoneFieldProps) {
  const styles = useStyles()
  const { t } = useT("event-form")
  const { locale } = useLocale()
  const deviceZone = useViewerTimeZone()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")

  const zoneLabel = displayNames.get(value, locale)
  const deviceLabel = displayNames.get(deviceZone, locale)

  useEffect(() => {
    if (!open) return
    return warmZoneDisplayNames(displayNames, allTimeZones(), locale)
  }, [open, locale])

  const rows = useMemo(
    () => matchingTimeZones(query.trim() === "" ? COMMON_TIMEZONES : allTimeZones(), query, locale),
    [locale, query],
  )

  const pick = (timeZone: string) => {
    onChange?.(timeZone)
    setQuery("")
    setOpen(false)
  }

  // The device's own zone leads the list (it is the likeliest pick), then the selected one, then the rest.
  const lead = [deviceZone, value].filter((zone, i, all): zone is string => !!zone && all.indexOf(zone) === i)
  const choices =
    query.trim() === "" ? [...lead, ...rows.filter((zone) => !lead.includes(zone))] : rows

  return (
    <View style={styles.wrap}>
      <Text variant="footnote" style={styles.caption}>
        {t("timezone.caption", { zone: zoneLabel })}
        {value !== deviceZone ? ` ${t("timezone.device_hint", { deviceZone: deviceLabel })}` : ""}
        {onChange ? " " : ""}
        {onChange ? (
          <Text
            variant="footnote"
            onPress={() => setOpen((prev) => !prev)}
            accessibilityRole="button"
            accessibilityState={{ expanded: open }}
            {...focusRingProps}
            style={[styles.changeLink, webCursorPointer]}
          >
            {t("timezone.change")}
          </Text>
        ) : null}
      </Text>

      {open && onChange ? (
        <View style={styles.panel}>
          <TextField
            value={query}
            onChangeText={setQuery}
            placeholder={t("timezone.search_placeholder")}
            accessibilityLabel={t("timezone.search_placeholder")}
            autoCapitalize="none"
            autoCorrect={false}
          />

          {choices.length > 0 ? (
            <View style={styles.box} accessibilityRole="radiogroup">
              {choices.map((zone, index) => (
                <React.Fragment key={zone}>
                  {index > 0 ? <View style={styles.divider} /> : null}
                  <RadioOptionRow
                    label={
                      zone === deviceZone && value !== deviceZone
                        ? t("timezone.use_device", { deviceZone: deviceLabel })
                        : displayNames.get(zone, locale)
                    }
                    sub={zone.replace(/_/g, " ")}
                    selected={value === zone}
                    pending={false}
                    onPress={() => pick(zone)}
                  />
                </React.Fragment>
              ))}
            </View>
          ) : (
            <Text variant="footnote" style={styles.caption}>{t("timezone.no_match", { query: query.trim() })}</Text>
          )}
        </View>
      ) : null}
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  wrap: {
    gap: t.space["3"],
  },
  caption: {
    color: t.colors.text2,
  },
  changeLink: {
    color: t.colors.text,
    fontFamily: t.fontFamily.bodySemiBold,
    textDecorationLine: "underline",
  },
  panel: {
    gap: t.space["3"],
  },
  box: {
    borderWidth: 1,
    borderColor: t.colors.outline,
    borderRadius: t.radius.md,
    overflow: "hidden",
    backgroundColor: t.colors.surface,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: t.colors.separator,
    marginLeft: t.space["4"],
  },
}))
