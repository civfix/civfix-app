import React from "react"
import { View } from "react-native"
import { resolveAvatarGradient, type UserProfileDTO } from "@civfix/contract"
import { headingLevel } from "../../theme"
import { Text } from "../../typography"
import { Avatar, DonateBlock, SocialLinksRow, VerifiedBadge } from "../../primitives"
import { AffiliationRow } from "../AffiliationRow"
import { ProfileStatsRow, type ProfileConnectionKey } from "../ProfileStatsRow"
import { ProfileBio } from "../profile/ProfileBio"
import { PERSON_HERO_AVATAR, usePersonDetailStyles } from "./personDetailStyles"

export function PersonHero({
  profile,
  onOpenConnections,
}: {
  profile: UserProfileDTO
  onOpenConnections: (which: ProfileConnectionKey) => void
}) {
  const styles = usePersonDetailStyles()
  const bio = profile.bio?.trim() ?? ""
  return (
    <>
      <View style={styles.hero}>
        <Avatar
          name={profile.name}
          seed={profile.id}
          photoUrl={profile.avatarUrl}
          gradient={resolveAvatarGradient(profile.avatar, profile.id)}
          size={PERSON_HERO_AVATAR}
          decorative
        />
        <View style={styles.nameRow}>
          <Text
            variant="title2"
            style={styles.name}
            numberOfLines={1}
            accessibilityRole="header"
            {...headingLevel(2)}
          >
            {profile.name}
          </Text>
          {profile.official ? <VerifiedBadge size="md" /> : null}
        </View>
        {profile.handle ? (
          <Text variant="footnote" style={styles.handle} numberOfLines={1}>
            @{profile.handle}
          </Text>
        ) : null}
        {bio ? <ProfileBio bio={bio} centered style={styles.bio} textStyle={styles.bioText} /> : null}
      </View>

      {profile.organization ? (
        <AffiliationRow organization={profile.organization} style={styles.affiliation} />
      ) : null}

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
    </>
  )
}
