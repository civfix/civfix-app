import React from "react"
import type { CleanupDTO, EventInsights } from "@civfix/contract"
import { CancelEventSheet, ConfirmSheet } from "../../primitives"
import { RequestResourcesSheet } from "../../primitives/RequestResourcesSheet"
import { ErrorCode, appErrorCode } from "@civfix/contract"
import { useT } from "../../i18n"
import type { LinkSheetMode } from "../linkReportsModel"
import { DuplicateEventSheet } from "./dashboard/DuplicateEventSheet"
import { HostWalkupSheet } from "./HostWalkupSheet"
import { LinkedReportsSheet } from "./LinkedReportsSheet"
import { hostedEventFromCleanup } from "./hostSurfaceModel"
import type { HostSheetKey, HostSheetsOpen } from "./useHostSheetsOpen"
import type { HostSheetActions } from "./useHostSheetActions"

function cancelErrorKey(err: unknown): string {
  return appErrorCode(err) === ErrorCode.CONFLICT ? "state.cancel_ended" : "state.cancel_error"
}

export interface HostModeSheetsProps {
  id: string
  event: CleanupDTO
  insights: EventInsights | null
  unmarked: number
  linkMode: LinkSheetMode
  open: HostSheetsOpen
  onClose: (key: HostSheetKey) => void
  actions: HostSheetActions
}

export function HostModeSheets({
  id,
  event,
  insights,
  unmarked,
  linkMode,
  open,
  onClose,
  actions,
}: HostModeSheetsProps) {
  const { t } = useT("host-mode")
  const { cancelCleanup, requestResources, markNoShows } = actions

  return (
    <>
      <HostWalkupSheet
        visible={open.walkup}
        cleanupId={id}
        ticketTypes={event.ticketTypes}
        onClose={() => onClose("walkup")}
      />

      <LinkedReportsSheet
        visible={open.linking}
        mode={linkMode === "hidden" ? "readonly" : linkMode}
        cleanup={event}
        onClose={() => onClose("linking")}
      />

      <DuplicateEventSheet
        event={open.duplicate ? hostedEventFromCleanup(event, insights) : null}
        onClose={() => onClose("duplicate")}
      />

      {/* It only changes the host's records, so it confirms with a plain primary, not a destructive act. */}
      <ConfirmSheet
        visible={open.noShows}
        tone="default"
        title={t("no_shows.title", { count: unmarked })}
        body={t("no_shows.body", { count: unmarked })}
        cancelLabel={t("no_shows.cancel")}
        confirmLabel={t("no_shows.confirm", { count: unmarked })}
        pending={markNoShows.isPending}
        onCancel={() => onClose("noShows")}
        onConfirm={actions.onConfirmNoShows}
      />

      <CancelEventSheet
        visible={open.cancel}
        pending={cancelCleanup.isPending}
        error={cancelCleanup.isError ? t(cancelErrorKey(cancelCleanup.error)) : null}
        onConfirm={actions.onConfirmCancel}
        onClose={() => {
          if (!cancelCleanup.isPending) onClose("cancel")
        }}
      />

      <RequestResourcesSheet
        visible={open.resources}
        pending={requestResources.isPending}
        error={requestResources.isError ? t("state.resources_error") : null}
        onSubmit={actions.onSubmitRequest}
        onClose={() => {
          if (!requestResources.isPending) onClose("resources")
        }}
      />
    </>
  )
}
