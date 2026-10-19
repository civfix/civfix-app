import { ErrorCode } from "@civfix/contract"
import type { LayoutMode } from "../theme"
import { captureSeedsNewReport, type DraftReport } from "./draftStore"

/**
 * Two screens: the capture start (only while the draft is empty) and one compose screen that holds
 * everything else and sends. A third step would only re-ask what the compose screen already shows.
 */
export type Step = "capture" | "compose"

export type DraftShape = Parameters<typeof captureSeedsNewReport>[0]

export function stepFor(draft: DraftShape): Step {
  return draft.media.length === 0 && captureSeedsNewReport(draft) ? "capture" : "compose"
}

export interface SendReadiness {
  hasMedia: boolean
  hasLocation: boolean
  hasReportType: boolean
  hasTitle: boolean
}

export type MissingField = "media" | "location" | "category" | "title"

/** The first thing still missing, in the order the compose screen shows its sections; null when ready. */
export function missingForSend(ready: SendReadiness): MissingField | null {
  if (!ready.hasMedia) return "media"
  if (!ready.hasReportType) return "category"
  if (!ready.hasLocation) return "location"
  if (!ready.hasTitle) return "title"
  return null
}

export function readinessOf(
  draft: Pick<DraftReport, "media" | "lat" | "lng" | "reportTypeId" | "title">,
): SendReadiness {
  return {
    hasMedia: draft.media.length > 0,
    hasLocation: draft.lat != null && draft.lng != null,
    hasReportType: draft.reportTypeId !== null,
    hasTitle: draft.title.trim().length > 0,
  }
}

export function rendersEmbeddedViewfinder(step: Step, hasViewfinder: boolean, mode: LayoutMode): boolean {
  return mode === "compact" && hasViewfinder && step === "capture"
}

export function viewfinderSessionActive(
  step: Step,
  viewfinderMounted: boolean,
  coveredByDetail: boolean,
  isReportView: boolean,
): boolean {
  return viewfinderMounted && step === "capture" && !coveredByDetail && isReportView
}

export function viewfinderResumeGraceEligible(
  step: Step,
  viewfinderMounted: boolean,
  coveredByDetail: boolean,
  isReportView: boolean,
): boolean {
  return !isReportView && viewfinderSessionActive(step, viewfinderMounted, coveredByDetail, true)
}

export function pickLayerVisible(
  picking: boolean,
  coveredByDetail: boolean,
  isReportView: boolean,
): boolean {
  return picking && !coveredByDetail && isReportView
}

// These refusals come back identical however often the same draft is re-sent, so a bare retry loops.
const DEFINITIVE_SUBMIT_CODES: ReadonlySet<string> = new Set<string>([
  ErrorCode.VALIDATION,
  ErrorCode.GPS_IMPLAUSIBLE,
  ErrorCode.MEDIA_REJECTED,
  ErrorCode.NOT_ROUTABLE,
])

export interface SubmitRecovery {
  retryable: boolean
}

export function submitErrorRecovery(
  code: string | undefined,
  fields: Record<string, string> | undefined,
): SubmitRecovery {
  const fieldKeys = Object.keys(fields ?? {}).map((key) => key.split(".")[0] ?? key)
  const staleUploads = code === ErrorCode.VALIDATION && fieldKeys.includes("mediaUploadIds")
  const retryable = code === undefined || !DEFINITIVE_SUBMIT_CODES.has(code) || staleUploads
  return { retryable }
}
