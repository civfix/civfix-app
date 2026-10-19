"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { NotFoundBody } from "@civfix/ui"

export function NotFoundView() {
  const router = useRouter()
  return <NotFoundBody onHome={() => router.push("/map/")} onSearch={() => router.push("/search/")} />
}
