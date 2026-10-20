"use client"

import * as React from "react"
import dynamic from "next/dynamic"

import { useUiStore } from "@/store/ui-store"
import type { AuthModalProps } from "./auth-modal"

/**
 * The sign-in sheet is a react-native-web body. Loading it only while it is open keeps that runtime out of
 * pages that never otherwise need it (the host console) and off the static prerender, where its theme
 * classes would be the light scheme's.
 */
const AuthModal = dynamic(() => import("./auth-modal").then((m) => m.AuthModal), { ssr: false })

export function LazyAuthModal(props: AuthModalProps) {
  const open = useUiStore((s) => s.authModalOpen)
  return open ? <AuthModal {...props} /> : null
}
