import React, { useEffect, useMemo, useRef, useState } from "react"
import { View } from "react-native"
import { resolveAvatarGradient, type UserProfileDTO, type CleanupDTO } from "@civfix/contract"
import { makeThemedStyles, radius, headingLevel } from "../theme"
import { Text } from "../typography"
import {
  AVATAR_SIZE,
  Avatar,
  DonateBlock,
  SocialLinksRow,
  SkeletonBlock,
  SkeletonGroup,
  SkeletonList,
  SkeletonText,
  VerifiedBadge,
} from "../primitives"
import { useNavStore } from "../nav"
import { AffiliationRow } from "./AffiliationRow"
import { ProfileStatsRow } from "./ProfileStatsRow"
import {
  PROFILE_DEFAULT_TAB,
  buildProfileTabsModel,
  type ProfileTabId,
} from "./profileTabsModel"
import { ProfileBio } from "./profile/ProfileBio"
import { ProfileEventsSection } from "./profile/ProfileEventsSection"
import { useProfilePastEvents } from "../data"
import { ProfilePostsSection, type ProfilePosts } from "./profile/ProfilePostsSection"
import { ProfileReportsSection, type ProfileReports } from "./profile/ProfileReportsSection"
import { ProfileTabBar } from "./profile/ProfileTabBar"
import { splitProfileEvents } from "./profile/profileEventSplit"

export type { ProfilePosts } from "./profile/ProfilePostsSection"
export type { ProfileReports } from "./profile/ProfileReportsSection"

export interface ProfileViewProps {
  profile: UserProfileDTO
  onOpenEvent?: (event: CleanupDTO) => void
  onOpenConnections?: (which: "followers" | "following") => void
  dashboardSlot?: React.ReactNode
  posts?: ProfilePosts
  onOpenSaved?: () => void
  reports?: ProfileReports
  hours?: React.ReactNode
}

export function ProfileView({
  profile,
  onOpenEvent,
  onOpenConnections,
  dashboardSlot,
  posts,
  onOpenSaved,
  reports,
  hours,
}: ProfileViewProps) {
  const styles = useStyles()
  const [requestedTab, setRequestedTab] = useState<ProfileTabId>(
    () => useNavStore.getState().active?.profileTab ?? PROFILE_DEFAULT_TAB,
  )
  const navProfileTab = useNavStore((s) =>
    s.active?.kind === "profile" ? s.active.profileTab : undefined,
  )
  const consumedNavTabRef = useRef<ProfileTabId | undefined>(navProfileTab)
  useEffect(() => {
    if (!navProfileTab || navProfileTab === consumedNavTabRef.current) return
    consumedNavTabRef.current = navProfileTab
    setRequestedTab(navProfileTab)
  }, [navProfileTab])
  const affiliation = profile.organization ?? null
  const bio = profile.bio?.trim() ?? ""

  const pastEvents = useProfilePastEvents(profile)
  const eventSplit = useMemo(
    () => splitProfileEvents(pastEvents.events, profile.upcomingEvents, profile.id),
    [pastEvents.events, profile.upcomingEvents, profile.id],
  )

  const tabsModel = buildProfileTabsModel(requestedTab, {
    posts: posts != null,
    events: true,
    hours: hours != null,
    reports: reports != null,
  })
  const renderTab = (id: ProfileTabId): React.ReactNode => {
    switch (id) {
      case "posts":
        return posts ? <ProfilePostsSection posts={posts} onOpenSaved={onOpenSaved} /> : null
      case "events":
        return (
          <ProfileEventsSection
            split={eventSplit}
            viewer="owner"
            onOpenEvent={onOpenEvent}
            more={pastEvents}
          />
        )
      case "hours":
        return hours ?? null
      case "reports":
        return reports ? (
          <ProfileReportsSection reports={reports} totalCount={profile.stats.reports} />
        ) : null
      default:
        return null
    }
  }

  return (
    <View>
      <View style={styles.hero}>
        <Avatar
          name={profile.name}
          seed={profile.id}
          photoUrl={profile.avatarUrl}
          gradient={resolveAvatarGradient(profile.avatar, profile.id)}
          size={AVATAR_SIZE.hero}
          decorative
        />
        <View style={styles.heroWho}>
          <View style={styles.heroNameRow}>
            <Text
              variant="title2"
              style={styles.heroName}
              numberOfLines={2}
              accessibilityRole="header"
              {...headingLevel(2)}
            >
              {profile.name}
            </Text>
            {profile.official ? <VerifiedBadge size="md" /> : null}
          </View>
          {profile.handle ? (
            <Text variant="footnote" style={styles.heroSub} numberOfLines={1}>
              @{profile.handle}
            </Text>
          ) : null}
        </View>
      </View>

      {bio ? <ProfileBio bio={bio} style={styles.bio} textStyle={styles.bioText} /> : null}

      {affiliation ? <AffiliationRow organization={affiliation} style={styles.affiliation} /> : null}

      <SocialLinksRow links={profile.socialLinks} style={styles.socialRow} />

      <ProfileStatsRow
        followers={profile.followers}
        following={profile.following}
        stats={profile.stats}
        onOpenConnections={onOpenConnections}
      />

      <View style={styles.donate}>
        <DonateBlock url={profile.donationUrl} ownerName={profile.name} />
      </View>

      {dashboardSlot ? <View style={styles.dashboardSlot}>{dashboardSlot}</View> : null}

      <ProfileTabBar model={tabsModel} onSelect={setRequestedTab} />
      {renderTab(tabsModel.active)}
    </View>
  )
}

export function ProfileViewSkeleton() {
  const styles = useStyles()
  return (
    <SkeletonGroup>
      <View style={styles.hero}>
        <SkeletonBlock width={AVATAR_SIZE.hero} height={AVATAR_SIZE.hero} radius={AVATAR_SIZE.hero / 2} />
        <View style={styles.heroWho}>
          <SkeletonText width="62%" height={20} />
          <SkeletonText width="38%" height={12} style={styles.skeletonHeroSub} />
        </View>
      </View>
      <View style={styles.skeletonBio}>
        <SkeletonText width="96%" height={12} />
        <SkeletonText width="72%" height={12} />
      </View>
      <View style={styles.skeletonStats}>
        <SkeletonBlock width="30%" height={44} radius={radius.md} />
        <SkeletonBlock width="30%" height={44} radius={radius.md} />
        <SkeletonBlock width="30%" height={44} radius={radius.md} />
      </View>
      <SkeletonBlock width="100%" height={42} radius={radius.pill} style={styles.skeletonTabs} />
      <SkeletonList rows={3} kind="text" />
    </SkeletonGroup>
  )
}

const useStyles = makeThemedStyles((t) => ({
  skeletonHeroSub: { marginTop: t.space["1"] },
  skeletonBio: { gap: t.space["2"], marginTop: t.space["3"] },
  skeletonStats: {
    flexDirection: "row",
    gap: t.space["2"],
    marginTop: t.space["4"],
  },
  skeletonTabs: {
    marginTop: t.space["5"],
    marginBottom: t.space["4"],
  },
  hero: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["4"],
    paddingTop: t.space["2"],
  },
  heroWho: {
    flex: 1,
    minWidth: 0,
    gap: t.space.hair,
  },
  heroName: {
    color: t.colors.text,
    flexShrink: 1,
    minWidth: 0,
  },
  heroSub: {
    color: t.colors.text3,
  },
  heroNameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
  },
  bio: {
    marginTop: t.space["3"],
  },
  bioText: {
    ...t.type.footnote,
    color: t.colors.text2,
  },
  affiliation: {
    marginTop: t.space["3"],
  },
  donate: {
    marginTop: t.space["4"],
  },
  socialRow: {
    marginTop: t.space["4"],
  },
  dashboardSlot: {
    marginTop: t.space["4"],
  },
}))
