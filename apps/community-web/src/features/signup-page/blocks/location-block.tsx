"use client"

import * as React from "react"
import { useT } from "@civfix/ui/i18n"
import type { EventPageBlock, PublicEventPageDTO } from "@civfix/contract"

type LocationBlockData = Extract<EventPageBlock, { kind: "location" }>

export function LocationBlock({
  block,
}: {
  block: LocationBlockData
  page: PublicEventPageDTO
}) {
  const { t } = useT("web-signup")
  // The address and the maps link already sit in the page's facts; this block adds the host's note on
  // where exactly to meet, and says nothing when there is none.
  if (!block.note) return null
  return (
    <section className="signup-block">
      <h2>{block.title ?? t("blocks.location")}</h2>
      <p>{block.note}</p>
    </section>
  )
}
