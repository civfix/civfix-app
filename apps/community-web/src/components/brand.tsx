"use client"

import * as React from "react"

/**
 * The wordmark's size on a page outside the app shell. It is a logo, not text, so it sits off the type
 * scale, at the size the shared not-found body and the shell's brand pill draw it (23-28).
 */
export const PAGE_WORDMARK_SIZE = 24

/** The per-letter colors live in design.css (`.cf-logo .s1` to `.s6`). */
export function Wordmark({ className, size }: { className?: string; size?: number }) {
  return (
    <span
      className={["cf-logo", className].filter(Boolean).join(" ")}
      style={size ? { fontSize: size } : undefined}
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
    </span>
  )
}
