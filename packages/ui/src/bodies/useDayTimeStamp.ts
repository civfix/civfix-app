import { useCallback } from "react"
import { useLocale, useT } from "../i18n"
import { clockTime, dayLabel, todayKey } from "./relativeTime"

/**
 * The one absolute time stamp ("Yesterday, 8:34 PM", "Sat, Oct 18, 8:34 PM"): the transcript's time
 * breaks, the message menu's caption, a pinned message and a bubble's screen-reader label all say it the
 * same way.
 */
export function useDayTimeStamp(): (iso: string) => string {
  const { t } = useT("conversation")
  const { t: tDate } = useT("common-datetime")
  const { locale } = useLocale()
  const now = todayKey()
  return useCallback(
    (iso: string) =>
      t("list.day_time", {
        day: dayLabel(iso, {
          today: tDate("day.today"),
          yesterday: tDate("day.yesterday"),
          locale,
          now,
        }),
        time: clockTime(iso, locale),
      }),
    [t, tDate, locale, now],
  )
}
