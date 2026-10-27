import React, { useMemo } from "react"
import { Pressable, ScrollView as RNScrollView, View } from "react-native"
import type { CleanupDTO, LeaderboardEntryDTO, PersonDTO, ReportPinDTO } from "@civfix/contract"
import { focusRingProps, webTransition } from "../../theme"
import { Text, iconMap } from "../../typography"
import { Avatar, EmptyState, FollowButton } from "../../primitives"
import {
  useAuthState,
  useFollowSuggestions,
  useJurisdictionLeaderboard,
  useMyHours,
  useNearbyCleanups,
  useNearbyReportPins,
  useResolveJurisdiction,
  useUserLocation,
} from "../../data"
import { useNavStore } from "../../nav"
import { useT } from "../../i18n"
import { HeaderProfileButton } from "../HeaderProfileButton"
import { EventHitRow, ReportHitRow } from "./SearchResults"
import { SEARCH_EVENT_POOL_LIMIT } from "./searchResultsModel"
import { resolveDiscoveryGeoid } from "../leaderboardGeoid"
import { LEADERBOARD_REQUEST_LIMIT, assembleSearchSuggestions } from "../searchSuggestModel"
import { useListCardStyles } from "../listCard"
import { useRowHover } from "../rowHover"
import { useListTimeTick } from "../useListTimeAgo"
import { DiscoveryLeaderboard } from "./DiscoveryLeaderboard"
import { SearchSectionHeader } from "./SearchSectionHeader"
import { useSearchStyles } from "./searchStyles"

const SUGGESTED_AVATAR = 56

function SuggestedPersonCard({ person, expanded }: { person: PersonDTO; expanded: boolean }) {
  const styles = useSearchStyles()
  const card = useListCardStyles()
  const { t } = useT("home-sidebar")
  const { hovered, hoverProps } = useRowHover()
  return (
    <View
      {...hoverProps}
      style={[
        card.card,
        styles.personCard,
        expanded ? styles.personCardExpanded : null,
        webTransition,
        hovered ? card.active : null,
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("person.view_profile_a11y", { name: person.name })}
        onPress={() => useNavStore.getState().push({ kind: "person", id: person.handle ?? person.id })}
        {...focusRingProps}
        style={(state) => [styles.personTap, webTransition, state.pressed ? styles.pressed : null]}
      >
        <Avatar
          name={person.name}
          seed={person.id}
          photoUrl={person.avatarUrl ?? null}
          gradient={person.avatar ?? null}
          size={SUGGESTED_AVATAR}
        />
        <Text variant="headline" style={styles.personName} numberOfLines={1}>
          {person.name}
        </Text>
        <Text variant="footnote" style={styles.personHandle} numberOfLines={1}>
          {person.handle ? `@${person.handle}` : " "}
        </Text>
      </Pressable>
      <FollowButton
        personId={person.id}
        isFollowing={person.isFollowing}
        nextPath={`/people/${person.handle ?? person.id}`}
        size="sm"
      />
    </View>
  )
}

/**
 * The resting search page, in main's order: people to follow as a rail of cards, events in the area with
 * their RSVP pills, the volunteer leaderboard, then reports nearby. Each event and report is the same card
 * the results and every other list use, so a tap does what it does everywhere else.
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
  const jurisdictionQuery = useResolveJurisdiction(location)
  const myHours = useMyHours()
  const geo = useMemo(
    () =>
      resolveDiscoveryGeoid({
        resolved: jurisdictionQuery.data ?? null,
        myHours: myHours.data?.hours ?? null,
      }),
    [jurisdictionQuery.data, myHours.data],
  )
  const leaderboardQuery = useJurisdictionLeaderboard(geo?.geoid, { limit: LEADERBOARD_REQUEST_LIMIT })
  const leaderboardPage = leaderboardQuery.data?.pages[0]
  const showLeaderboard = !!geo && leaderboardQuery.isSuccess
  const tick = useListTimeTick()
  const now = useMemo(() => new Date(tick), [tick])
  const sections = useMemo(
    () =>
      assembleSearchSuggestions<CleanupDTO, PersonDTO, ReportPinDTO, LeaderboardEntryDTO>({
        cleanups: cleanupsQuery.data ?? [],
        pins: pinsQuery.data ?? [],
        people: suggestionsQuery.data ?? [],
        leaderboard: leaderboardPage?.entries ?? [],
        leaderboardGeoid: geo?.geoid ?? null,
        location,
        signedIn: isAuthenticated,
        now,
      }),
    [cleanupsQuery.data, pinsQuery.data, suggestionsQuery.data, leaderboardPage, geo, location, isAuthenticated, now],
  )

  const hasPeople = sections.people.length > 0
  const hasEvents = sections.events.length > 0
  const hasReports = sections.reports.length > 0
  const settled =
    !cleanupsQuery.isPending && !(location && pinsQuery.isPending) && !(isAuthenticated && suggestionsQuery.isPending)
  const nothing = !hasPeople && !hasEvents && !hasReports && !showLeaderboard && settled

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

      {hasPeople ? (
        <>
          <SearchSectionHeader
            title={t("search_page.suggested_people")}
            link={{
              label: t("search_page.see_all"),
              a11y: t("search_page.see_all_people_a11y"),
              onPress: () => useNavStore.getState().push({ kind: "people" }),
            }}
          />
          <RNScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.personRail}
            contentContainerStyle={styles.personRailContent}
          >
            {sections.people.map((person) => (
              <SuggestedPersonCard key={person.id} person={person} expanded={expanded} />
            ))}
          </RNScrollView>
        </>
      ) : null}

      {hasEvents ? (
        <>
          <SearchSectionHeader
            title={t("search_page.events_near")}
            style={hasPeople ? styles.laterSection : null}
            link={{
              label: t("search_page.see_all"),
              a11y: t("search_page.see_all_events_a11y"),
              onPress: () => selectView("events"),
            }}
          />
          {sections.events.map((cleanup, index) => (
            <EventHitRow key={cleanup.id} cleanup={cleanup} divider={index < sections.events.length - 1} />
          ))}
        </>
      ) : null}

      {showLeaderboard && geo ? (
        <DiscoveryLeaderboard
          geoid={geo.geoid}
          name={geo.name ?? leaderboardPage?.jurisdictionName ?? null}
          entries={sections.leaderboard}
          precededBySection={hasPeople || hasEvents}
          participantCount={leaderboardPage?.participantCount ?? null}
          viewerRank={leaderboardPage?.viewerRank ?? null}
          viewerHours={leaderboardPage?.viewerHours ?? null}
        />
      ) : null}

      {hasReports ? (
        <>
          <SearchSectionHeader
            title={t("search_page.reports_near")}
            style={hasPeople || hasEvents || showLeaderboard ? styles.laterSection : null}
            link={{
              label: t("search_page.see_on_map"),
              a11y: t("search_page.see_on_map_a11y"),
              onPress: () => selectView("map"),
            }}
          />
          {sections.reports.map((report, index) => (
            <ReportHitRow
              key={report.id}
              report={report}
              viewer={location}
              divider={index < sections.reports.length - 1}
            />
          ))}
        </>
      ) : null}

      {nothing ? (
        <EmptyState
          variant="inline"
          icon={iconMap.Search}
          title={t("search_page.empty_title")}
          body={t("search_page.empty_body")}
        />
      ) : null}
    </>
  )
}
