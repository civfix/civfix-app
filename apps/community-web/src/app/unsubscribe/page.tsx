import type { Metadata } from "next"

import { UnsubscribeView } from "@/features/unsubscribe/unsubscribe-view"

export const metadata: Metadata = {
  title: "Unsubscribe · civfix",
  description: "Stop messages from an event's host.",
  robots: { index: false, follow: false },
}

export default function UnsubscribePage() {
  return <UnsubscribeView />
}
