import React from "react"
import { ConfirmSheet, PopoverMenu, ReportContentSheet } from "../../primitives"
import type { PopoverMenuItem } from "../../primitives"
import { useT } from "../../i18n"
import type { PersonModeration } from "./usePersonModeration"

export function PersonModerationLayer({
  name,
  menuItems,
  moderation,
}: {
  name: string
  menuItems: PopoverMenuItem[]
  moderation: PersonModeration
}) {
  const { t } = useT("profile-person")
  const {
    menuOpen,
    menuRect,
    closeMenu,
    confirmingBlock,
    closeBlockConfirm,
    confirmBlock,
    blockUser,
    reporting,
    reportContent,
    onSubmitReport,
    closeReport,
  } = moderation

  return (
    <>
      <PopoverMenu
        visible={menuOpen}
        anchorRect={menuRect}
        onClose={closeMenu}
        items={menuItems}
      />

      <ConfirmSheet
        visible={confirmingBlock}
        title={t("block.title", { name })}
        body={t("block.body")}
        cancelLabel={t("block.cancel")}
        confirmLabel={t("block.confirm")}
        pending={blockUser.isPending}
        onCancel={closeBlockConfirm}
        onConfirm={confirmBlock}
      />

      <ReportContentSheet
        visible={reporting}
        subjectLabel={t("report.subject_label")}
        pending={reportContent.isPending}
        error={reportContent.isError ? t("report.error") : null}
        onSubmit={onSubmitReport}
        onClose={closeReport}
      />
    </>
  )
}
