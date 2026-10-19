import React, { useCallback, useMemo } from "react"
import { View, StyleSheet } from "react-native"
import type { CleanupDTO, ReportDTO } from "@civfix/contract"
import { makeThemedStyles } from "../theme"
import { iconMap } from "../typography"
import { EmptyState, ListRow, RowIcon, SignInPrompt } from "../primitives"
import {
  useMyProfile,
  useAuthState,
  useRequireAuth,
  useMyReports,
} from "../data"
import { useUserPosts } from "../data/hooks/posts"
import { useNavStore, type DetailKind } from "../nav"
import { useT } from "../i18n"
import { useScrollHost } from "../shell/ScrollHost"
import {
  ProfileView,
  ProfileViewSkeleton,
  type ProfilePosts,
  type ProfileReports,
} from "./ProfileView"
import { ServiceHoursSection } from "./profile/ServiceHoursSection"
import { InvitationsSection } from "./profile/InvitationsSection"
import { pushCleanup } from "../nav/verbs"

const REPORTS_PREVIEW_LIMIT = 3

function DashboardRow({ onOpen }: { onOpen: () => void }) {
  const styles = useStyles()
  const { t } = useT("profile")
  return (
    <View style={styles.dashboardCard}>
      <ListRow
        leading={<RowIcon icon="Calendar" />}
        title={t("dashboard.title")}
        titleLines={1}
        sub={t("dashboard.sub")}
        onPress={onOpen}
        chevron
      />
    </View>
  )
}

export function ProfileBody() {
  const styles = useStyles()
  const { ScrollView } = useScrollHost()
  const { t } = useT("profile")
  const { isAuthenticated, isPending } = useAuthState()
  const requireAuth = useRequireAuth()
  const query = useMyProfile()
  const profile = query.data?.profile

  const postsQuery = useUserPosts(profile?.id)
  const reportsQuery = useMyReports(REPORTS_PREVIEW_LIMIT)

  const onOpenConnections = useCallback(
    (which: "followers" | "following") => {
      if (!profile) return
      useNavStore.getState().push({ kind: which, id: profile.id })
    },
    [profile],
  )

  const onOpenEvent = useCallback((event: CleanupDTO) => {
    pushCleanup(event)
  }, [])

  const onOpenReport = useCallback((report: ReportDTO) => {
    const nav = useNavStore.getState()
    nav.push({ kind: "pin", id: report.id, title: report.title ?? undefined, lat: report.lat, lng: report.lng })
  }, [])

  const pushKind = useCallback((kind: DetailKind) => {
    useNavStore.getState().push({ kind })
  }, [])

  const onOpenSaved = useCallback(() => pushKind("saves"), [pushKind])

  const onOpenDashboard = useCallback(() => {
    requireAuth(() => pushKind("event-dashboard"), { next: "/dashboard" })
  }, [pushKind, requireAuth])

  const profileReports: ProfileReports = useMemo(
    () => ({
      items: (reportsQuery.data?.pages ?? []).flatMap((page) => page.items).slice(0, REPORTS_PREVIEW_LIMIT),
      isLoading: reportsQuery.isLoading,
      isError: reportsQuery.isError,
      onOpen: onOpenReport,
      onSeeAll: () => pushKind("myreports"),
    }),
    [onOpenReport, pushKind, reportsQuery.data, reportsQuery.isError, reportsQuery.isLoading],
  )

  if (isPending || query.isLoading) {
    return (
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <ProfileViewSkeleton />
      </ScrollView>
    )
  }

  if (!isAuthenticated) {
    return (
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.stateContent}
        showsVerticalScrollIndicator={false}
      >
        <SignInPrompt
          icon={iconMap.User}
          variant="detail"
          title={t("signin.title")}
          body={t("signin.body")}
          onSignIn={() => requireAuth(() => {}, { next: "/profile" })}
        />
      </ScrollView>
    )
  }

  if (query.isError || !profile) {
    return (
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.stateContent}
        showsVerticalScrollIndicator={false}
      >
        <EmptyState
          kind="error"
          variant="detail"
          icon={iconMap.CloudOff}
          title={t("error.title")}
          body={t("error.body")}
          onRetry={() => void query.refetch()}
        />
      </ScrollView>
    )
  }

  const posts: ProfilePosts = {
    items: (postsQuery.data?.pages ?? []).flatMap((page) => page.items),
    isLoading: postsQuery.isLoading,
    isError: postsQuery.isError,
    hasMore: Boolean(postsQuery.hasNextPage),
    isLoadingMore: postsQuery.isFetchingNextPage,
    onLoadMore: postsQuery.hasNextPage ? () => void postsQuery.fetchNextPage() : undefined,
  }

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <ProfileView
        profile={profile}
        onOpenEvent={onOpenEvent}
        onOpenConnections={onOpenConnections}
        posts={posts}
        onOpenSaved={onOpenSaved}
        reports={profileReports}
        hours={<ServiceHoursSection variant="own" totalHours={profile.volunteerHours} />}
        dashboardSlot={
          <View style={styles.dashboardStack}>
            <InvitationsSection />
            <DashboardRow onOpen={onOpenDashboard} />
          </View>
        }
      />
    </ScrollView>
  )
}

const useStyles = makeThemedStyles((t) => ({
  scroll: {
    flex: 1,
    backgroundColor: t.colors.bg,
  },
  content: {
    paddingHorizontal: t.space["4"],
    paddingTop: t.space["1"],
    paddingBottom: t.space["10"],
  },
  stateContent: {
    flexGrow: 1,
    justifyContent: "center",
  },
  dashboardStack: {
    gap: t.space["4"],
  },
  dashboardCard: {
    borderRadius: t.radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.separator,
    backgroundColor: t.colors.surface,
    overflow: "hidden",
  },
}))
