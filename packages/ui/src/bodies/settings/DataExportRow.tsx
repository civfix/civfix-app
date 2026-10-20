import React, { useCallback } from "react"
import { ErrorCode, errorCopyKey, type ErrorCodeTable } from "@civfix/contract"
import { ListRow } from "../../primitives"
import { useRequestMyData } from "../../data"
import { announce } from "../../announce"
import { useT } from "../../i18n"

const DATA_EXPORT_ERROR_KEYS: ErrorCodeTable<string> = {
  [ErrorCode.VALIDATION]: "data_export.error.no_email",
  [ErrorCode.RATE_LIMITED]: "data_export.error.rate_limited",
}

/**
 * The export is emailed, so the row says where it goes before the press, and after it the same line says
 * it was sent there (or why not). The result stays on the row it answers instead of a note under the card.
 */
export function DataExportRow({ email }: { email: string | null | undefined }) {
  const { t } = useT("settings")
  const request = useRequestMyData()

  const onRequest = useCallback(() => {
    if (request.isPending) return
    request.mutate(undefined, {
      onSuccess: (data) => {
        const to = data?.email ?? email
        announce(to ? t("data_export.sent", { email: to }) : t("data_export.sent_no_email"))
      },
      onError: (err) => announce(t(errorCopyKey(err, DATA_EXPORT_ERROR_KEYS, "data_export.error.generic"))),
    })
  }, [request, email, t])

  const sentTo = request.data?.email ?? email
  const sub = request.isPending
    ? t("data_export.sending")
    : request.isSuccess
      ? sentTo
        ? t("data_export.sent", { email: sentTo })
        : t("data_export.sent_no_email")
      : request.isError
        ? t(errorCopyKey(request.error, DATA_EXPORT_ERROR_KEYS, "data_export.error.generic"))
        : email
          ? t("data_export.sub", { email })
          : t("data_export.sub_no_email")

  return (
    <ListRow
      variant="setting"
      title={t("data_export.label")}
      sub={sub}
      subTone={request.isError ? "danger" : "default"}
      onPress={onRequest}
      disabled={request.isPending}
      accessibilityHint={sub}
    />
  )
}
