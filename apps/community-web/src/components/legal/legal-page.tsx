import * as React from "react"
import Link from "next/link"
import { legalDocument, type LegalDocumentVersion } from "@civfix/contract/legal"
import type { LegalDocumentType } from "@civfix/contract"

import { PAGE_WORDMARK_SIZE, Wordmark } from "@/components/brand"

import { LEGAL_ENTITY } from "./legal-entity"
import { SOURCE } from "@/lib/source"

export type LegalDocId = Extract<LegalDocumentType, "terms" | "privacy" | "cookies" | "subprocessors">

// `short` names the tab in the switcher, where the four have to fit one row on a phone; the page's h1
// carries the full title.
const DOCS: { id: LegalDocId; href: string; label: string; short: string }[] = [
  { id: "terms", href: "/legal/terms", label: "Terms of Service", short: "Terms" },
  { id: "privacy", href: "/legal/privacy", label: "Privacy Policy", short: "Privacy" },
  { id: "cookies", href: "/legal/cookies", label: "Cookies & Storage", short: "Cookies" },
  { id: "subprocessors", href: "/legal/subprocessors", label: "Sub-processors", short: "Sub-processors" },
]

export const LEGAL_DOC_IDS: readonly LegalDocId[] = DOCS.map((doc) => doc.id)

export function legalVersionFor(id: LegalDocId): LegalDocumentVersion {
  return legalDocument(id)
}

const EFFECTIVE_DATE_FORMAT = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "long",
  day: "numeric",
  timeZone: "UTC",
})

function formatEffectiveDate(effectiveAt: string): string {
  const at = new Date(effectiveAt)
  return Number.isNaN(at.getTime()) ? effectiveAt : EFFECTIVE_DATE_FORMAT.format(at)
}

/** Versions are usually the effective date itself; repeating it in another format says nothing new. */
function versionIsDate(document: LegalDocumentVersion): boolean {
  return document.effectiveAt.startsWith(document.version)
}

interface LegalPageProps {
  active: LegalDocId
  title: string
  intro?: string
  children: React.ReactNode
}

export function LegalPage({ active, title, intro, children }: LegalPageProps) {
  const document = legalVersionFor(active)

  return (
    <div className="legal-page">
      <div className="legal-shell">
        <header className="legal-top">
          <Link href="/map/" aria-label="civfix home, go to the map">
            <Wordmark className="select-none" size={PAGE_WORDMARK_SIZE} />
          </Link>
        </header>

        <nav className="legal-nav" aria-label="Legal documents">
          {DOCS.map((doc) => (
            <Link
              key={doc.id}
              href={doc.href}
              aria-current={doc.id === active ? "page" : undefined}
              aria-label={doc.label}
            >
              {doc.short}
            </Link>
          ))}
        </nav>

        <h1 className="legal-title">{title}</h1>
        <p className="legal-meta">
          Effective {formatEffectiveDate(document.effectiveAt)}
          {versionIsDate(document) ? null : ` (version ${document.version})`}
        </p>
        {intro ? <p className="legal-intro">{intro}</p> : null}

        <article
          className="legal-prose"
          data-legal-doc={document.type}
          data-legal-version={document.version}
        >
          {children}
        </article>

        <footer className="legal-foot">
          <span>
            © 2026 {LEGAL_ENTITY}. Free software:{" "}
            <a href={SOURCE.url} target="_blank" rel="noreferrer noopener">
              Source code (AGPL-3.0)
            </a>
          </span>
          <nav aria-label="Legal documents">
            {DOCS.map((doc) => (
              <Link key={doc.id} href={doc.href}>
                {doc.label}
              </Link>
            ))}
          </nav>
        </footer>
      </div>
    </div>
  )
}
