import React, { useCallback, useMemo } from "react"
import { Pressable, StyleSheet, View } from "react-native"
import { ErrorCode, appErrorCode, type OrganizationDTO } from "@civfix/contract"
import { MIN_TOUCH_TARGET, focusRingProps, headingLevel, makeThemedStyles, useTheme, webCursor, webHover, webTransition } from "../../theme"
import { Icon, Text, iconMap } from "../../typography"
import {
  AVATAR_SIZE,
  Button,
  EmptyState,
  LoadingState,
  Markdown,
  SectionCard,
  SectionHeader,
  SocialLinksRow,
  presentSocialPlatforms,
  shareLink,
  useToast,
} from "../../primitives"
import { orgPagePath } from "../../primitives/externalUrls"
import { openDonate } from "../../primitives/donateTarget"
import { safeDonationUrl, safeHttpsLink } from "../../primitives/donationUrl"
import { useOpenExternal } from "../../capabilities"
import {
  organizationEventRows,
  useOrganization,
  useOrganizationEvents,
  type OrganizationEventsWindow,
} from "../../data/hooks/orgs"
import { useLocale, useT } from "../../i18n"
import { formatCount } from "../../helpers/number-format"
import { useNavStore } from "../../nav/useNavStore"
import { useScrollHost } from "../../shell/ScrollHost"
import { formatHoursDisplay } from "../formatHours"
import { EventRowView } from "../EventRow"
import { canOpenOrgManage } from "./orgManageModel"
import { OrgLogo } from "./OrgLogo"

function OrgFacts({ org }: { org: OrganizationDTO }) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("host-org")
  const { locale } = useLocale()
  const facts: { value: string; label: string; key: string }[] = []
  if (org.eventCount != null) {
    facts.push({ key: "events", value: formatCount(org.eventCount, locale), label: t("page.events_label", { count: org.eventCount }) })
  }
  if (org.memberCount != null) {
    facts.push({ key: "members", value: formatCount(org.memberCount, locale), label: t("page.members_label", { count: org.memberCount }) })
  }
  if (org.volunteerHours != null && org.volunteerHours > 0) {
    facts.push({ key: "hours", value: formatHoursDisplay(org.volunteerHours, locale), label: t("page.hours_label") })
  }
  if (facts.length === 0) return null
  return (
    <View style={styles.facts}>
      {facts.map((fact) => (
        <View key={fact.key} style={styles.factChip}>
          <Text variant="footnote" color={th.colors.text2}>
            <Text variant="footnoteStrong" color={th.colors.text}>
              {fact.value}
            </Text>
            {` ${fact.label}`}
          </Text>
        </View>
      ))}
    </View>
  )
}

function WebsiteChip({ url, onPress }: { url: string; onPress: () => void }) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("host-org")
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="link"
      accessibilityLabel={t("links.website_a11y")}
      {...focusRingProps}
      style={(state) => [styles.linkChip, webTransition, webCursor(), webHover(state) ? styles.linkChipHovered : null]}
    >
      <Icon icon={iconMap.Globe} size="sm" color={th.colors.text2} />
      <Text variant="footnoteStrong" color={th.colors.text} numberOfLines={1} style={styles.linkText}>
        {websiteHost(url)}
      </Text>
    </Pressable>
  )
}

function OrgEventsSection({ slug, orgId, when }: { slug: string; orgId: string; when: OrganizationEventsWindow }) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("host-org")
  const query = useOrganizationEvents(slug, when)
  const rows = useMemo(() => organizationEventRows(query.data?.pages), [query.data?.pages])
  const title = when === "upcoming" ? t("events.upcoming") : t("events.past")

  let body: React.ReactNode
  if (query.isLoading) body = <LoadingState skeleton="report" rows={2} />
  else if (query.isError) {
    body = (
      <EmptyState
        kind="error"
        variant="inline"
        title={t("events.error")}
        onRetry={() => void query.refetch()}
      />
    )
  } else if (rows.length === 0) {
    body = (
      <Text variant="footnote" color={th.colors.text2}>
        {when === "upcoming" ? t("events.empty_upcoming") : t("events.empty_past")}
      </Text>
    )
  } else {
    body = (
      <>
        {rows.map((cleanup, i) => (
          <EventRowView
            key={cleanup.id}
            event={cleanup}
            showOrganizer
            organizationContextId={orgId}
            divider={i < rows.length - 1 || query.hasNextPage}
          />
        ))}
        {query.hasNextPage ? (
          <Button
            variant="secondary"
            size="compact"
            label={t("events.load_more")}
            loading={query.isFetchingNextPage}
            disabled={query.isFetchingNextPage}
            accessibilityLabel={when === "upcoming" ? t("events.load_more_upcoming_a11y") : t("events.load_more_past_a11y")}
            onPress={() => {
              if (!query.isFetchingNextPage) void query.fetchNextPage()
            }}
            style={styles.loadMore}
          />
        ) : null}
      </>
    )
  }

  return (
    <View style={styles.section}>
      <SectionHeader title={title} />
      {body}
    </View>
  )
}

/**
 * The one organization page, in the app and at its public link: logo, name with its verification, the
 * handle, one line of facts, the actions (share, donate, manage), what it does, its links, then its events
 * as the same event rows every list uses.
 */
export function OrgPageBody({ slug }: { slug: string }) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("host-org")
  const { ScrollView } = useScrollHost()
  const toast = useToast()
  const openExternal = useOpenExternal()

  const query = useOrganization(slug)
  const org = query.data ?? null

  const websiteUrl = safeHttpsLink(org?.websiteUrl)
  const donateUrl = safeDonationUrl(org?.donationUrl)

  const onShare = useCallback(() => {
    if (!org) return
    void shareLink({ title: org.name, path: orgPagePath(org.slug) }).then((result) => {
      if (result !== "copied") return
      toast.show(t("common-share:button.copied"), { variant: "success" })
    })
  }, [org, t, toast])

  if (query.isLoading) return <LoadingState variant="detail" />

  if (query.isError || !org) {
    const notFound = !query.isError || appErrorCode(query.error) === ErrorCode.NOT_FOUND
    return notFound ? (
      <EmptyState
        variant="detail"
        icon={iconMap.Building2}
        title={t("page.not_found_title")}
        body={t("page.not_found_body")}
        cta={{ label: t("page.back_to_map"), onPress: () => useNavStore.getState().reset() }}
      />
    ) : (
      <EmptyState
        kind="error"
        variant="detail"
        icon={iconMap.CloudOff}
        title={t("page.error_title")}
        body={t("page.error_body")}
        onRetry={() => void query.refetch()}
      />
    )
  }

  const verified = org.verifiedStatus === "verified" && org.verifiedKind

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <OrgLogo name={org.name} logoUrl={org.logoUrl} size={AVATAR_SIZE.hero} />
        <View style={styles.headerMeta}>
          <Text variant="title2" style={styles.name} numberOfLines={2} accessibilityRole="header" {...headingLevel(1)}>
            {org.name}
          </Text>
          <Text variant="footnote" color={th.colors.text2}>
            {verified ? `${t("header.slug", { slug: org.slug })} · ${t(`public.kind_${org.verifiedKind}`)}` : t("header.slug", { slug: org.slug })}
          </Text>
        </View>
      </View>

      <OrgFacts org={org} />

      <View style={styles.actions}>
        <Button variant="secondary" size="compact" icon={iconMap.Share} label={t("page.share")} accessibilityLabel={t("actions.share_a11y")} onPress={onShare} />
        {donateUrl ? (
          <Button
            variant="secondary"
            size="compact"
            icon={iconMap.HandHeart}
            label={t("page.donate")}
            accessibilityLabel={t("public.donate", { name: org.name })}
            onPress={() => openDonate({ url: donateUrl, openExternal })}
          />
        ) : null}
        {canOpenOrgManage(org) ? (
          <Button
            variant="secondary"
            size="compact"
            icon={iconMap.Settings}
            label={t("manage.action")}
            accessibilityLabel={t("manage.action_a11y", { name: org.name })}
            onPress={() => useNavStore.getState().push({ kind: "org-manage", slug: org.slug })}
          />
        ) : null}
      </View>

      {org.description ? (
        <SectionCard>
          <Markdown source={org.description} />
        </SectionCard>
      ) : null}

      {websiteUrl || presentSocialPlatforms(org.socialLinks).length > 0 ? (
        <SectionCard>
          <View style={styles.links}>
            {websiteUrl ? (
              <WebsiteChip url={websiteUrl} onPress={() => void openExternal?.open(websiteUrl)} />
            ) : null}
            <SocialLinksRow links={org.socialLinks} />
          </View>
        </SectionCard>
      ) : null}

      <OrgEventsSection slug={slug} orgId={org.id} when="upcoming" />
      <OrgEventsSection slug={slug} orgId={org.id} when="past" />
    </ScrollView>
  )
}

function websiteHost(url: string): string {
  try {
    const parsed = new URL(url)
    return `${parsed.hostname.replace(/^www\./, "")}${parsed.pathname === "/" ? "" : parsed.pathname}`
  } catch {
    return url
  }
}

const useStyles = makeThemedStyles((t) => ({
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: t.space["4"],
    paddingTop: t.space["3"],
    paddingBottom: t.space["10"],
    gap: t.space["4"],
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["4"],
  },
  headerMeta: {
    flex: 1,
    minWidth: 0,
    gap: t.space.hair,
  },
  name: {
    flexShrink: 1,
    color: t.colors.text,
  },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: t.space["2"],
  },
  links: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: t.space["2"],
  },
  facts: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: t.space["2"],
  },
  factChip: {
    paddingHorizontal: t.space["3"],
    paddingVertical: t.space["1"],
    borderRadius: t.radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.separator,
    backgroundColor: t.colors.surface,
  },
  linkChip: {
    minHeight: MIN_TOUCH_TARGET,
    maxWidth: "100%",
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
    paddingHorizontal: t.space["3"],
    borderRadius: t.radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.separator,
    backgroundColor: t.colors.fill,
  },
  linkChipHovered: {
    borderColor: t.colors.outline,
  },
  linkText: {
    flexShrink: 1,
  },
  section: {
    marginTop: t.space["2"],
  },
  loadMore: {
    alignSelf: "flex-start",
    marginTop: t.space["3"],
  },
}))
