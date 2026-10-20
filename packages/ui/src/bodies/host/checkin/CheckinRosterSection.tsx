import React from "react"
import { View } from "react-native"
import type { EventRegistrationDTO } from "@civfix/contract"
import { makeThemedStyles } from "../../../theme"
import { Text } from "../../../typography"
import { useT } from "../../../i18n"
import { SectionHeader } from "../../../primitives"
import { RosterSearchField } from "../RosterPagedList"

export interface CheckinRosterSectionProps {
  search: string
  onSearchChange: (value: string) => void
  searchFocused: boolean
  onSearchFocusChange: (focused: boolean) => void
  roster: { isLoading: boolean; isError: boolean }
  waiting: readonly EventRegistrationDTO[]
  /** Everyone signed up, checked in or not: zero means nobody to wait for, not everybody arrived. */
  registered: number
}

/** The roster's head. Its rows are the check-in screen's own list rows, so it renders none itself. */
export function CheckinRosterSection({
  search,
  onSearchChange,
  searchFocused,
  onSearchFocusChange,
  roster,
  waiting,
  registered,
}: CheckinRosterSectionProps) {
  const styles = useStyles()
  const { t } = useT("host-checkin")
  const { t: tRoster } = useT("host-common")
  // With nobody signed up the count line above already says so; an empty "Not checked in (0)" adds nothing.
  if (registered === 0 && !roster.isLoading && !roster.isError) return null
  return (
    <View style={styles.roster}>
      <SectionHeader title={t("roster.title_count", { count: waiting.length })} />
      {registered > 0 ? (
        <RosterSearchField
          value={search}
          onChangeText={onSearchChange}
          placeholder={t("roster.search")}
          accessibilityLabel={t("roster.search")}
          focused={searchFocused}
          onFocusChange={onSearchFocusChange}
        />
      ) : null}
      {registered === 0 ? null : roster.isLoading ? (
        <Text variant="footnote" style={styles.muted}>{tRoster("roster.loading")}</Text>
      ) : roster.isError ? (
        <Text variant="captionStrong" style={styles.error} accessibilityRole="alert">
          {tRoster("roster.error")}
        </Text>
      ) : waiting.length === 0 ? (
        <Text variant="footnote" style={styles.muted}>
          {search.trim().length > 0 ? t("roster.no_match", { query: search.trim() }) : t("roster.empty_title")}
        </Text>
      ) : null}
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  roster: {
    gap: t.space["2"],
  },
  muted: {
    color: t.colors.text2,
  },
  error: {
    color: t.colors.danger,
  },
}))
