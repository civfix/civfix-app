"use client"

import * as React from "react"
import Link from "next/link"
import { useT } from "@civfix/ui/i18n"

import { PAGE_WORDMARK_SIZE, Wordmark } from "@/components/brand"

/**
 * Chrome for the standalone pages that render outside the shared AppShell (claim, service record, guest
 * cancel, unsubscribe, legal): most visitors arrive from an email or a printed code, so there is no in-app
 * "back" to offer. The wordmark is the way into civfix, and it shares the content's left edge.
 */
export function DetailShell({
  children,
  maxWidth = "max-w-xl",
}: {
  children: React.ReactNode
  maxWidth?: string
}) {
  const { t } = useT("web-common")
  return (
    <div className="min-h-[100dvh] bg-background">
      <header className={`mx-auto flex h-14 w-full ${maxWidth} items-center px-4`}>
        <Link
          href="/map/"
          aria-label={t("detail.home")}
          className="inline-flex min-h-11 items-center rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Wordmark className="select-none" size={PAGE_WORDMARK_SIZE} />
        </Link>
      </header>
      <main className={`mx-auto w-full ${maxWidth} px-4 pb-12 pt-6 sm:pt-10`}>{children}</main>
    </div>
  )
}
