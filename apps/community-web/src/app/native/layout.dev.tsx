import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Native screens preview (dev) · civfix",
  robots: { index: false, follow: false },
}

export default function L({ children }: { children: React.ReactNode }) {
  return children
}
