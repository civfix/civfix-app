"use client"

import * as React from "react"
import Link from "next/link"
import { useT } from "@civfix/ui/i18n"

import { PAGE_WORDMARK_SIZE, Wordmark } from "@/components/brand"

/**
 * One column for every page outside the app shell, so the wordmark and the h1 keep their place when a visitor
 * moves between them: 672 wide with 16 gutters, a 640 content edge. The legal shell (`legal.css`) and the
 * shared `NotFoundBody` use the same width.
 */
const PAGE_COLUMN = "max-w-2xl"

/**
 * Chrome for the standalone pages that render outside the shared AppShell (claim, service record, guest
 * cancel, unsubscribe, legal): most visitors arrive from an email or a printed code, so there is no in-app
 * "back" to offer. The wordmark is the way into civfix, and it shares the content's left edge.
 */
export function DetailShell({ children }: { children: React.ReactNode }) {
  const { t } = useT("web-common")
  return (
    <div className="min-h-[100dvh] bg-background">
      <header className={`mx-auto flex h-14 w-full ${PAGE_COLUMN} items-center px-4`}>
        <Link
          href="/map/"
          aria-label={t("detail.home")}
          className="inline-flex min-h-11 items-center rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Wordmark className="select-none" size={PAGE_WORDMARK_SIZE} />
        </Link>
      </header>
      <main className={`mx-auto w-full ${PAGE_COLUMN} px-4 pb-12 pt-6 sm:pt-10`}>{children}</main>
    </div>
  )
}
