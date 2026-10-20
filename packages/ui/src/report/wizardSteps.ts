import { ErrorCode } from "@civfix/contract"
import { captureSeedsNewReport, type DraftReport } from "./draftStore"

/**
 * Where the platform has a camera to show (native, compact), an empty report opens on that live viewfinder,
 * because one tap on the shutter is the fastest start there is. Everywhere else (web, wide screens) the
 * report opens straight on the compose screen, whose first row adds the photo: a start screen there would
 * only hold the same two buttons the row already has.
 */
export type Step = "capture" | "compose"

export type DraftShape = Parameters<typeof captureSeedsNewReport>[0]

export function stepFor(draft: DraftShape, viewfinderStart: boolean): Step {
  return viewfinderStart && draft.media.length === 0 && captureSeedsNewReport(draft) ? "capture" : "compose"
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
