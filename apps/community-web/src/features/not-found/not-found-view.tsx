"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { NotFoundBody } from "@civfix/ui"

export function NotFoundView() {
  const router = useRouter()
  // The body's colours come from the theme, which the prerendered 404 only learns after hydration, and
  // hydration keeps the prerender's light-scheme classes; mounting after hydration draws the viewer's scheme.
  const [mounted, setMounted] = React.useState(false)
  React.useEffect(() => setMounted(true), [])
  if (!mounted) return <div className="min-h-[100dvh] bg-background" aria-hidden="true" />
  return <NotFoundBody onHome={() => router.push("/map/")} onSearch={() => router.push("/search/")} />
}
