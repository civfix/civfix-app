import React, { useMemo } from "react"
import { View } from "react-native"
import type { CleanupDTO, PersonDTO, ReportPinDTO } from "@civfix/contract"
import { Text, iconMap } from "../../typography"
import { Button, EmptyState, FollowButton, PersonRow, SectionHeader } from "../../primitives"
import {
  useAuthState,
  useFollowSuggestions,
  useNearbyCleanups,
  useNearbyReportPins,
  useUserLocation,
} from "../../data"
import { useNavStore } from "../../nav"
import { useT } from "../../i18n"
import { HeaderProfileButton } from "../HeaderProfileButton"
import { EventHitRow, ReportHitRow } from "./SearchResults"
import { SEARCH_EVENT_POOL_LIMIT } from "./searchResultsModel"
import { assembleSearchSuggestions } from "../searchSuggestModel"
import { useListTimeTick } from "../useListTimeAgo"
import { useSearchStyles } from "./searchStyles"

function SuggestedPersonRow({ person, divider }: { person: PersonDTO; divider: boolean }) {
  const { t } = useT("home-sidebar")
  return (
    <PersonRow
      person={person}
      divider={divider}
      onPress={() => useNavStore.getState().push({ kind: "person", id: person.handle ?? person.id })}
      accessibilityLabel={t("person.view_profile_a11y", { name: person.name })}
      trailing={
        <FollowButton
          personId={person.id}
          isFollowing={person.isFollowing}
          nextPath={`/people/${person.handle ?? person.id}`}
          size="sm"
        />
      }
    />
  )
}

function DiscoverySection({
  title,
  seeAll,
  first,
  children,
}: {
  title: string
  seeAll?: { label: string; a11y: string; onPress: () => void }
  first: boolean
  children: React.ReactNode
}) {
  const styles = useSearchStyles()
  return (
    <View style={first ? null : styles.laterSection}>
      <SectionHeader
        title={title}
        style={styles.discoveryHeader}
        trailing={
          seeAll ? (
            <Button
              label={seeAll.label}
              accessibilityLabel={seeAll.a11y}
              variant="tertiary"
              edge="end"
              size="compact"
              onPress={seeAll.onPress}
            />
          ) : null
        }
      />
      {children}
    </View>
  )
}

/**
 * The resting search page lists what is near the viewer, in the order people search for it: problems on
 * their street, then what is happening nearby, then people worth following. Each is a short preview in the
 * same rows the results use, so a tap does what it does everywhere else.
 */
export function Discovery({ expanded }: { expanded: boolean }) {
  const styles = useSearchStyles()
  const { t } = useT("home-sidebar")
  const selectView = useNavStore((state) => state.selectView)

  const { isAuthenticated } = useAuthState()
  const location = useUserLocation().data ?? null
  const cleanupsQuery = useNearbyCleanups(SEARCH_EVENT_POOL_LIMIT, location)
  const pinsQuery = useNearbyReportPins(location)
  const suggestionsQuery = useFollowSuggestions()
  const tick = useListTimeTick()
  const now = useMemo(() => new Date(tick), [tick])
  const sections = useMemo(
    () =>
      assembleSearchSuggestions<CleanupDTO, PersonDTO, ReportPinDTO>({
        cleanups: cleanupsQuery.data ?? [],
        pins: pinsQuery.data ?? [],
        people: suggestionsQuery.data ?? [],
        location,
        signedIn: isAuthenticated,
        now,
      }),
    [cleanupsQuery.data, pinsQuery.data, suggestionsQuery.data, location, isAuthenticated, now],
  )

  const order = [
    sections.reports.length > 0 ? "reports" : null,
    sections.events.length > 0 ? "events" : null,
    sections.people.length > 0 ? "people" : null,
  ].filter((id): id is "reports" | "events" | "people" => id !== null)
  const isFirst = (id: (typeof order)[number]) => order[0] === id
  const settled = !cleanupsQuery.isPending && !(location && pinsQuery.isPending) && !(isAuthenticated && suggestionsQuery.isPending)

  return (
    <>
      {expanded ? null : (
        <View style={styles.titleRow}>
          <Text variant="title1" accessibilityRole="header" style={styles.title}>
            {t("search_page.title")}
          </Text>
          <HeaderProfileButton />
        </View>
      )}

      {sections.reports.length > 0 ? (
        <DiscoverySection
          title={t("search_page.reports_near")}
          first={isFirst("reports")}
          seeAll={{
            label: t("search_page.see_on_map"),
            a11y: t("search_page.see_on_map_a11y"),
            onPress: () => selectView("map"),
          }}
        >
          {sections.reports.map((report, index) => (
            <ReportHitRow
              key={report.id}
              report={report}
              viewer={location}
              divider={index < sections.reports.length - 1}
            />
          ))}
        </DiscoverySection>
      ) : null}

      {sections.events.length > 0 ? (
        <DiscoverySection
          title={t("search_page.events_near")}
          first={isFirst("events")}
          seeAll={{
            label: t("search_page.see_all"),
            a11y: t("search_page.see_all_events_a11y"),
            onPress: () => selectView("events"),
          }}
        >
          {sections.events.map((cleanup, index) => (
            <EventHitRow key={cleanup.id} cleanup={cleanup} divider={index < sections.events.length - 1} />
          ))}
        </DiscoverySection>
      ) : null}

      {order.length === 0 && settled ? (
        <EmptyState variant="inline" icon={iconMap.Search} title={t("search_page.empty_title")} body={t("search_page.empty_body")} />
      ) : null}

      {sections.people.length > 0 ? (
        <DiscoverySection
          title={t("search_page.suggested_people")}
          first={isFirst("people")}
          seeAll={{
            label: t("search_page.see_all"),
            a11y: t("search_page.see_all_people_a11y"),
            onPress: () => useNavStore.getState().push({ kind: "people" }),
          }}
        >
          {sections.people.map((person, index) => (
            <SuggestedPersonRow key={person.id} person={person} divider={index < sections.people.length - 1} />
          ))}
        </DiscoverySection>
      ) : null}
    </>
  )
}
