"use client"

import * as React from "react"
import { ACTIVE_SEASON, seasonLook } from "@civfix/ui/theme/season"

/** The per-letter colors live in design.css (`.cf-logo .s1` to `.s6`). */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span
      className={["cf-logo", className].filter(Boolean).join(" ")}
      role="img"
      aria-label="civfix"
    >
      <span className="ch s1" aria-hidden="true">
        <b>c</b>
      </span>
      <span className="ch s2" aria-hidden="true">
        <b>i</b>
      </span>
      <span className="ch s3" aria-hidden="true">
        <b>v</b>
      </span>
      <span className="ch s4" aria-hidden="true">
        <b>f</b>
      </span>
      <span className="ch s5" aria-hidden="true">
        <b>i</b>
      </span>
      <span className="ch s6" aria-hidden="true">
        <b>x</b>
      </span>
      {seasonLook(ACTIVE_SEASON)?.hat ? <SeasonHat /> : null}
    </span>
  )
}

/** Colors come from design.css (`--hat-*`), so the hat follows the scheme with no JS. Decorative: the wordmark keeps its own label. */
function SeasonHat() {
  return (
    <svg className="cf-hat" viewBox="0 0 48 40" aria-hidden="true">
      <path
        d="M39 31 C39 18 34 6 25 5 C17 4 11 8 7.5 14.5 C11 12.5 15 13.5 17 16.5 C13.5 20 11.5 25 11 31 Z"
        fill="var(--hat-felt)"
      />
      <rect
        x="5"
        y="27"
        width="37"
        height="10"
        rx="5"
        fill="var(--hat-trim)"
        stroke="var(--hat-edge)"
        strokeWidth="1.3"
      />
      <circle
        cx="7.5"
        cy="16"
        r="4.8"
        fill="var(--hat-trim)"
        stroke="var(--hat-edge)"
        strokeWidth="1.3"
      />
    </svg>
  )
}
