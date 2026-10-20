import React, { useEffect, useMemo, useRef, useState } from "react"
import { View } from "react-native"
import type { UserProfileDTO, CleanupDTO } from "@civfix/contract"
import { makeThemedStyles, radius, MIN_TOUCH_TARGET } from "../theme"
import { Button, SkeletonBlock, SkeletonGroup, SkeletonList } from "../primitives"
import { useT } from "../i18n"
import { useNavStore } from "../nav"
import {
  PROFILE_DEFAULT_TAB,
  buildProfileTabsModel,
  type ProfileTabId,
} from "./profileTabsModel"
import { ProfileEventsSection } from "./profile/ProfileEventsSection"
import { useProfilePastEvents } from "../data"
import { ProfileHeader, ProfileHeaderSkeleton } from "./profile/ProfileHeader"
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
  /** Things waiting on you (invitations): above the tabs, because they need an answer. */
  beforeTabs?: React.ReactNode
  /** The first row of the Events tab on your own profile (the event dashboard). */
  eventsLead?: React.ReactNode
  posts?: ProfilePosts
  onOpenSaved?: () => void
  reports?: ProfileReports
  hours?: React.ReactNode
  /** Your own profile: the header's one action, where Follow and Message sit on someone else's. */
  onEditProfile?: () => void
}

export function ProfileView({
  profile,
  onOpenEvent,
  onOpenConnections,
  beforeTabs,
  eventsLead,
  posts,
  onOpenSaved,
  reports,
  hours,
  onEditProfile,
}: ProfileViewProps) {
  const { t } = useT("profile-view")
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
            lead={eventsLead}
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
      <ProfileHeader
        profile={profile}
        onOpenConnections={onOpenConnections}
        onOpenReports={reports ? () => setRequestedTab("reports") : undefined}
        actions={
          onEditProfile ? (
            <Button variant="secondary" size="compact" label={t("edit_profile")} onPress={onEditProfile} />
          ) : undefined
        }
      />
      {beforeTabs}
      <ProfileTabBar model={tabsModel} onSelect={setRequestedTab} />
      {renderTab(tabsModel.active)}
    </View>
  )
}

export function ProfileViewSkeleton() {
  const styles = useStyles()
  return (
    <SkeletonGroup>
      <ProfileHeaderSkeleton />
      <View style={styles.skeletonTabs}>
        <SkeletonBlock width={72} height={MIN_TOUCH_TARGET} radius={radius.pill} />
        <SkeletonBlock width={72} height={MIN_TOUCH_TARGET} radius={radius.pill} />
        <SkeletonBlock width={72} height={MIN_TOUCH_TARGET} radius={radius.pill} />
      </View>
      <SkeletonList rows={3} kind="text" />
    </SkeletonGroup>
  )
}

const useStyles = makeThemedStyles((t) => ({
  skeletonTabs: {
    flexDirection: "row",
    gap: t.space["2"],
    marginTop: t.space["5"],
    marginBottom: t.space["3"],
  },
}))
