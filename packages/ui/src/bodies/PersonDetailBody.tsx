import React, { useCallback, useMemo, useState } from "react"
import { View } from "react-native"
import { ErrorCode, appErrorCode, type CleanupDTO, type PostDTO } from "@civfix/contract"
import { iconMap } from "../typography"
import { EmptyState } from "../primitives"
import type { PopoverMenuItem } from "../primitives"
import { useProfile, useStartDm, useProfilePastEvents } from "../data"
import { useUserPosts } from "../data/hooks/posts"
import { useNavStore } from "../nav"
import { useT } from "../i18n"
import { useScrollHost } from "../shell/ScrollHost"
import { pushCleanup } from "../nav/verbs"
import { ProfileTabBar } from "./profile/ProfileTabBar"
import { ServiceHoursSection } from "./profile/ServiceHoursSection"
import { PROFILE_DEFAULT_TAB, buildProfileTabsModel, type ProfileTabId } from "./profileTabsModel"
import { splitProfileEvents } from "./profile/profileEventSplit"
import { PersonActions } from "./personDetail/PersonActions"
import { PersonDetailSkeleton } from "./personDetail/PersonDetailSkeleton"
import { ProfileEventsSection } from "./profile/ProfileEventsSection"
import { ProfileHeader } from "./profile/ProfileHeader"
import { PersonModerationLayer } from "./personDetail/PersonModerationLayer"
import { PersonPostsFooter, PersonPostsHead, renderPersonPost } from "./personDetail/PersonPostsTab"
import { personPostsListed } from "./personDetail/personPostsModel"
import { usePersonModeration } from "./personDetail/usePersonModeration"
import { usePersonDetailStyles } from "./personDetail/personDetailStyles"
import { DetailBodyHeader } from "./DetailBodyHeader"
import { idKeyExtractor } from "../primitives/listKeys"

const NO_POSTS: readonly PostDTO[] = []

function PersonScroll({ children }: { children: React.ReactNode }) {
  const styles = usePersonDetailStyles()
  const { ScrollView } = useScrollHost()
  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  )
}

export function PersonDetailBody({ id, onBack }: { id: string; onBack?: () => void }) {
  const styles = usePersonDetailStyles()
  const { t } = useT("profile-person")
  const { t: tNav } = useT("nav")
  const { FlatList } = useScrollHost()
  const back = onBack ?? useNavStore.getState().back
  const { start } = useStartDm()
  const query = useProfile(id)
  const profile = query.data?.profile
  const postsQuery = useUserPosts(profile?.id)
  const pastEvents = useProfilePastEvents(profile)
  const profileId = profile?.id
  const upcomingEvents = profile?.upcomingEvents
  const pastEventList = pastEvents.events
  const eventSplit = useMemo(
    () => splitProfileEvents(pastEventList, upcomingEvents, profileId ?? ""),
    [pastEventList, upcomingEvents, profileId],
  )
  const postsData = postsQuery.data
  const postItems = useMemo(
    () => (postsData?.pages ?? []).flatMap((page) => page.items),
    [postsData],
  )
  const [requestedTab, setRequestedTab] = useState<ProfileTabId>(PROFILE_DEFAULT_TAB)
  const fetchMorePosts = postsQuery.fetchNextPage
  const postsFetchingMore = postsQuery.isFetchingNextPage
  const onLoadMorePosts = useCallback(() => {
    if (postsFetchingMore) return
    void fetchMorePosts()
  }, [fetchMorePosts, postsFetchingMore])

  const profilePath = `/people/${profile?.handle ?? id}`

  const onMessage = useCallback(() => {
    if (!profile?.id) return
    start(
      { id: profile.id, name: profile.name, handle: profile.handle },
      profilePath,
      {
        onResolved: ({ roomId, thread }) =>
          useNavStore.getState().push({
            kind: "thread",
            id: roomId,
            roomKind: "dm",
            peer: thread.peer ?? undefined,
          }),
      },
    )
  }, [start, profilePath, profile?.id, profile?.name, profile?.handle])

  const onOpenEvent = useCallback((event: CleanupDTO) => {
    pushCleanup(event)
  }, [])

  const onOpenConnections = useCallback(
    (which: "followers" | "following") => {
      if (!profile?.id) return
      useNavStore.getState().push({ kind: which, id: profile.id })
    },
    [profile?.id],
  )

  const moderation = usePersonModeration(profile?.id, profilePath)
  const { startBlock, onUnblock, startReport, unblockUser } = moderation

  const header = (
    <DetailBodyHeader
      title={tNav("title.person")}
      backLabel={tNav("a11y.back")}
      onBack={back}
      compactTitle="label"
    />
  )

  if (query.isLoading) {
    return (
      <View style={styles.root}>
        {header}
        <PersonScroll>
          <PersonDetailSkeleton />
        </PersonScroll>
      </View>
    )
  }
  if (query.isError || !profile) {
    return (
      <View style={styles.root}>
        {header}
        <View style={styles.stateFill}>
          {appErrorCode(query.error) === ErrorCode.NOT_FOUND || (!query.isError && !profile) ? (
            <EmptyState
              variant="detail"
              icon={iconMap.User}
              title={t("gone.title")}
              body={t("gone.body")}
              cta={{ label: t("gone.cta"), onPress: () => useNavStore.getState().push({ kind: "people" }) }}
            />
          ) : (
            <EmptyState
              kind="error"
              variant="detail"
              icon={iconMap.CloudOff}
              title={t("error.title")}
              body={t("error.body")}
              onRetry={() => void query.refetch()}
            />
          )}
        </View>
      </View>
    )
  }

  const blockMenuItem: PopoverMenuItem = {
    key: "block",
    label: t("menu.block"),
    icon: "Ban",
    destructive: true,
    onPress: startBlock,
  }
  const reportMenuItem: PopoverMenuItem = {
    key: "report",
    label: t("menu.flag"),
    icon: "Flag",
    onPress: startReport,
  }
  const menuItems: PopoverMenuItem[] = profile.blockedByMe
    ? [reportMenuItem]
    : profile.official
      ? [reportMenuItem]
      : [reportMenuItem, blockMenuItem]

  const tabsModel = buildProfileTabsModel(requestedTab, {
    posts: true,
    events: true,
    hours: profile.volunteerHours != null && profile.showVolunteerHours !== false,
    reports: false,
  })

  const postsTab = tabsModel.active === "posts"
  const postsState = {
    loading: postsQuery.isLoading,
    error: postsQuery.isError,
    postItems,
  }
  // Blocking hides the person's content from you (the confirm says so), whatever the server still returns.
  const blocked = profile.blockedByMe === true
  const postsListed = !blocked && postsTab && personPostsListed(postsState)

  return (
    <View style={styles.root}>
      {header}
      <FlatList
        data={postsListed ? postItems : NO_POSTS}
        keyExtractor={idKeyExtractor}
        renderItem={renderPersonPost}
        style={styles.scroll}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={styles.listInset}>
            <ProfileHeader
              profile={profile}
              onOpenConnections={onOpenConnections}
              actions={
                <PersonActions
                  profile={profile}
                  profilePath={profilePath}
                  onMessage={onMessage}
                  onUnblock={onUnblock}
                  unblockPending={unblockUser.isPending}
                  menuAnchorRef={moderation.menuAnchorRef}
                  menuOpen={moderation.menuOpen}
                  onOpenMenu={moderation.openMenu}
                />
              }
            />

            {blocked ? null : (
              <>
                <ProfileTabBar model={tabsModel} onSelect={setRequestedTab} />

                {postsTab ? <PersonPostsHead {...postsState} onRetry={() => void postsQuery.refetch()} /> : null}

                {tabsModel.active === "events" ? (
                  <ProfileEventsSection split={eventSplit} viewer="public" onOpenEvent={onOpenEvent} more={pastEvents} />
                ) : null}

                {tabsModel.active === "hours" ? (
                  <ServiceHoursSection
                    variant="public"
                    userId={profile.id}
                    totalHours={profile.volunteerHours}
                  />
                ) : null}
              </>
            )}
          </View>
        }
        ListFooterComponent={
          postsListed ? (
            <PersonPostsFooter
              hasMore={postsQuery.hasNextPage}
              loadingMore={postsQuery.isFetchingNextPage}
              onLoadMorePosts={onLoadMorePosts}
            />
          ) : null
        }
      />

      <PersonModerationLayer name={profile.name} menuItems={menuItems} moderation={moderation} />
    </View>
  )
}
