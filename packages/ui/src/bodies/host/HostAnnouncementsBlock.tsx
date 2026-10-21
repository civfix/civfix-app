import React, { useMemo } from "react"
import { SectionCard } from "../../primitives"
import { announcementRows, useEventAnnouncements } from "../../data/hooks/announcements"
import { useT } from "../../i18n"
import { RowsSkeleton } from "./HostSkeletons"
import {
  AnnouncementPreviewCards,
  AnnouncementRetryRow,
  AnnouncementSeeAllLink,
} from "./announcementPreviewParts"
import { HOST_HISTORY_ANNOUNCEMENTS } from "./announcementModel"

const PENDING_SKELETON_ROWS = 2

export interface HostAnnouncementsBlockProps {
  cleanupId: string
}

export function HostAnnouncementsBlock({ cleanupId }: HostAnnouncementsBlockProps) {
  const { t } = useT("host-broadcasts")
  const query = useEventAnnouncements(cleanupId)
  const rows = useMemo(() => announcementRows(query.data?.pages), [query.data?.pages])

  const seeAll =
    rows.length > HOST_HISTORY_ANNOUNCEMENTS || query.hasNextPage ? (
      <AnnouncementSeeAllLink cleanupId={cleanupId} loaded={rows.length} hasMore={query.hasNextPage} />
    ) : undefined

  // Nothing sent yet: the Announce button above is the way in, so an empty card adds nothing.
  if (!query.isPending && !query.isError && rows.length === 0) return null

  return (
    <SectionCard label={t("announce.sent_section")} {...(seeAll ? { trailing: seeAll } : {})}>
      {query.isPending ? <RowsSkeleton rows={PENDING_SKELETON_ROWS} /> : null}

      {query.isError ? (
        <AnnouncementRetryRow
          onRetry={() => {
            void query.refetch()
          }}
        />
      ) : null}

      <AnnouncementPreviewCards
        cleanupId={cleanupId}
        announcements={rows.slice(0, HOST_HISTORY_ANNOUNCEMENTS)}
        showDelivery
      />
    </SectionCard>
  )
}
