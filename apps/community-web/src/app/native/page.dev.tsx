"use client"

// The app-only screens (sign-in, code, first run, 404, About) are shared @civfix/ui bodies; this dev-only
// route mounts each one full-screen the way the native host does, so a browser can show them. Only
// `next dev` serves `.dev.tsx` routes (pageExtensionsFor in next.config.mjs).

import dynamic from "next/dynamic"

const NativePreview = dynamic(() => import("@/components/dev/native-preview"), { ssr: false })

export default function NativePreviewPage() {
  return <NativePreview />
}
