import React, { useState } from "react"
import { Pressable, View } from "react-native"
import { resolveAvatarGradient, type UserProfileDTO } from "@civfix/contract"
import { MIN_TOUCH_TARGET, focusRingProps, headingLevel, makeThemedStyles, useTheme, webCursor, webHover, webTransition } from "../../theme"
import { Text, TextLink } from "../../typography"
import {
  AVATAR_SIZE,
  Avatar,
  DonateBlock,
  OrgAffiliationBadge,
  SkeletonBlock,
  SkeletonGroup,
  SkeletonText,
  SocialLinksRow,
  VerifiedBadge,
} from "../../primitives"
import { useT } from "../../i18n"

export type ProfileConnectionKey = "followers" | "following"

/** Past this many characters a bio is clamped to four lines with "Show more", so the tabs stay on screen. */
const BIO_CLAMP_CHARS = 200
const BIO_CLAMP_LINES = 4

export interface ProfileHeaderProps {
  profile: UserProfileDTO
  onOpenConnections?: (which: ProfileConnectionKey) => void
  /** Your own profile: the reports fact opens the Reports tab. */
  onOpenReports?: () => void
  /** Follow, Message and the overflow on someone else's profile; nothing on your own. */
  actions?: React.ReactNode
}

/**
 * The one profile header, the same for your own profile and anyone else's: who they are (avatar, name,
 * handle, social links), what they say (bio), who they are with (organization), and one line of facts (the
 * people links and their reporting record). No stat tiles: each fact is a phrase, and the two that lead
 * somewhere are links.
 */
export function ProfileHeader({ profile, onOpenConnections, onOpenReports, actions }: ProfileHeaderProps) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("profile-view")
  const [bioOpen, setBioOpen] = useState(false)
  const bio = profile.bio?.trim() ?? ""
  const clampBio = bio.length > BIO_CLAMP_CHARS && !bioOpen

  return (
    <View>
      <View style={styles.identity}>
        <Avatar
          name={profile.name}
          seed={profile.id}
          photoUrl={profile.avatarUrl}
          gradient={resolveAvatarGradient(profile.avatar, profile.id)}
          size={AVATAR_SIZE.hero}
          decorative
        />
        <View style={styles.who}>
          <View style={styles.nameLine}>
            <Text
              variant="title2"
              style={styles.name}
              numberOfLines={3}
              accessibilityRole="header"
              {...headingLevel(2)}
            >
              {profile.name}
            </Text>
            {profile.official ? (
              <View style={styles.badge}>
                <VerifiedBadge size="md" />
              </View>
            ) : null}
          </View>
          {profile.handle ? (
            <Text variant="footnote" color={th.colors.text2} numberOfLines={1}>
              @{profile.handle}
            </Text>
          ) : null}
        </View>
        <SocialLinksRow links={profile.socialLinks} />
      </View>

      {bio ? (
        <View style={styles.bioBlock}>
          <Text variant="body" numberOfLines={clampBio ? BIO_CLAMP_LINES : undefined}>
            {bio}
          </Text>
          {bio.length > BIO_CLAMP_CHARS ? (
            <TextLink variant="footnoteStrong" standalone onPress={() => setBioOpen((open) => !open)}>
              {bioOpen ? t("bio.less") : t("bio.more")}
            </TextLink>
          ) : null}
        </View>
      ) : null}

      {profile.organization ? (
        <OrgAffiliationBadge organization={profile.organization} size="md" showName style={styles.org} />
      ) : null}

      <ProfileFacts profile={profile} onOpenConnections={onOpenConnections} onOpenReports={onOpenReports} />

      {profile.donationUrl ? (
        <View style={styles.donate}>
          <DonateBlock url={profile.donationUrl} ownerName={profile.name} />
        </View>
      ) : null}

      {actions ? <View style={styles.actions}>{actions}</View> : null}
    </View>
  )
}

function FactLink({ count, label, onPress, a11y }: { count: string; label: string; onPress?: () => void; a11y: string }) {
  const styles = useStyles()
  const th = useTheme()
  // A fact that leads somewhere carries the app's link mark (an underlined label); a plain fact does not,
  // so "2 reports" on someone else's profile no longer looks like the two links beside it.
  const content = (
    <Text variant="footnote" color={th.colors.text2} numberOfLines={1}>
      <Text variant="footnoteStrong" numeric color={th.colors.text}>
        {count}
      </Text>{" "}
      <Text variant="footnote" color={th.colors.text2} style={onPress ? styles.factLinkLabel : null}>
        {label}
      </Text>
    </Text>
  )
  if (!onPress) return <View style={styles.fact}>{content}</View>
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="link"
      accessibilityLabel={a11y}
      {...focusRingProps}
      style={(state) => [styles.fact, webTransition, webCursor(false), webHover(state) ? styles.factHovered : null]}
    >
      {content}
    </Pressable>
  )
}

/**
 * The facts line. Followers and following are links to their lists; the record is reports filed and how
 * many the city fixed, which is the one number a civic profile exists to show (S23: one line, not a band).
 */
export function ProfileFacts({
  profile,
  onOpenConnections,
  onOpenReports,
}: {
  profile: Pick<UserProfileDTO, "followers" | "following" | "stats">
  onOpenConnections?: (which: ProfileConnectionKey) => void
  onOpenReports?: () => void
}) {
  const styles = useStyles()
  const { t } = useT("profile-view")
  const followers = t("facts.followers", { count: profile.followers })
  const following = t("facts.following", { count: profile.following })
  const reports = profile.stats.reports
  const fixed = profile.stats.fixed
  return (
    <View style={styles.facts}>
      <FactLink
        count={String(profile.followers)}
        label={followers}
        a11y={t("facts.followers_a11y", { count: profile.followers })}
        onPress={onOpenConnections ? () => onOpenConnections("followers") : undefined}
      />
      <FactLink
        count={String(profile.following)}
        label={following}
        a11y={t("facts.following_a11y", { count: profile.following })}
        onPress={onOpenConnections ? () => onOpenConnections("following") : undefined}
      />
      {reports > 0 ? (
        <FactLink
          count={String(reports)}
          label={t("facts.reports", { count: reports })}
          a11y={t("facts.reports_a11y", { count: reports })}
          onPress={onOpenReports}
        />
      ) : null}
      {fixed > 0 ? (
        <FactLink count={String(fixed)} label={t("facts.fixed")} a11y={t("facts.fixed_a11y", { count: fixed })} />
      ) : null}
    </View>
  )
}

export function ProfileHeaderSkeleton() {
  const styles = useStyles()
  return (
    <SkeletonGroup>
      <View style={styles.identity}>
        <SkeletonBlock width={AVATAR_SIZE.hero} height={AVATAR_SIZE.hero} radius={AVATAR_SIZE.hero / 2} />
        <View style={styles.who}>
          <SkeletonText width="62%" height={20} />
          <SkeletonText width="38%" height={12} style={styles.skeletonHandle} />
        </View>
      </View>
      <View style={styles.bioBlock}>
        <SkeletonText width="96%" height={14} />
        <SkeletonText width="72%" height={14} />
      </View>
      <View style={styles.facts}>
        <SkeletonText width={88} height={12} />
        <SkeletonText width={88} height={12} />
      </View>
    </SkeletonGroup>
  )
}

const useStyles = makeThemedStyles((t) => ({
  identity: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["4"],
    paddingTop: t.space["2"],
  },
  who: {
    flex: 1,
    minWidth: 0,
    gap: t.space.hair,
  },
  // Top-aligned so the verified mark stays beside the name's first line when a long name wraps.
  nameLine: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: t.space["2"],
  },
  // Centres the 20pt mark on title2's 25pt first line.
  badge: {
    paddingTop: t.space.hair,
  },
  name: {
    flexShrink: 1,
    color: t.colors.text,
  },
  bioBlock: {
    marginTop: t.space["3"],
    gap: t.space["1"],
    alignItems: "flex-start",
  },
  org: {
    marginTop: t.space["3"],
    alignSelf: "flex-start",
  },
  facts: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: t.space["4"],
    marginTop: t.space["1"],
  },
  // The box itself is 44pt tall (react-native-web drops hitSlop), so the line reads as text and still
  // takes a thumb.
  fact: {
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: "center",
    borderRadius: t.radius.xs,
  },
  factLinkLabel: {
    textDecorationLine: "underline",
  },
  factHovered: {
    opacity: 0.7,
  },
  donate: {
    marginTop: t.space["4"],
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
    marginTop: t.space["4"],
  },
  skeletonHandle: {
    marginTop: t.space["1"],
  },
}))
