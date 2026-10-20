import React from "react"
import { View } from "react-native"
import type { PostDTO } from "@civfix/contract"
import { makeThemedStyles } from "../../theme"
import { iconMap } from "../../typography"
import { Button, EmptyState, ListRow, RowIcon, SkeletonList } from "../../primitives"
import { useT } from "../../i18n"
import { PostCard } from "../PostCard"
import { PROFILE_TIMELINE_BLEED, ProfileTimelineLane } from "./ProfileTimelineLane"

export interface ProfilePosts {
  items: PostDTO[]
  isLoading: boolean
  isError: boolean
  hasMore: boolean
  isLoadingMore: boolean
  onLoadMore?: () => void
  onRetry?: () => void
}

export interface ProfilePostsSectionProps {
  posts: ProfilePosts
  /** Your own profile only: saved posts are private, so the row lives where only you see it. */
  onOpenSaved?: () => void
}

export function ProfilePostsSection({ posts, onOpenSaved }: ProfilePostsSectionProps) {
  const styles = useStyles()
  const { t } = useT("profile-view")
  return (
    <>
      {onOpenSaved ? (
        <ListRow
          inset="none"
          leading={<RowIcon icon="Bookmark" />}
          title={t("posts.saved")}
          titleLines={1}
          onPress={onOpenSaved}
          accessibilityLabel={t("posts.saved_a11y")}
          chevron
        />
      ) : null}
      {posts.isLoading ? (
        <View style={styles.loading}>
          <SkeletonList rows={3} kind="text" />
        </View>
      ) : posts.isError ? (
        <EmptyState
          kind="error"
          variant="inline"
          icon={iconMap.CloudOff}
          title={t("posts.error")}
          onRetry={posts.onRetry}
        />
      ) : posts.items.length === 0 ? (
        <EmptyState variant="inline" icon={iconMap.MessagesSquare} title={t("posts.empty")} />
      ) : (
        <>
          <View style={onOpenSaved ? styles.laneAfterRow : styles.lane}>
            <ProfileTimelineLane bleed={PROFILE_TIMELINE_BLEED}>
              {posts.items.map((post) => (
                <PostCard key={post.id} post={post} />
              ))}
            </ProfileTimelineLane>
          </View>
          {posts.hasMore && posts.onLoadMore ? (
            <View style={styles.more}>
              <Button
                label={t("posts.load_more")}
                accessibilityLabel={t("posts.load_more_a11y")}
                variant="secondary"
                size="compact"
                loading={posts.isLoadingMore}
                onPress={posts.onLoadMore}
              />
            </View>
          ) : null}
        </>
      )}
    </>
  )
}

const useStyles = makeThemedStyles((t) => ({
  lane: {
    marginTop: t.space["1"],
  },
  laneAfterRow: {
    marginTop: t.space["2"],
  },
  loading: {
    paddingTop: t.space["2"],
  },
  more: {
    alignItems: "center",
    paddingVertical: t.space["4"],
  },
}))
