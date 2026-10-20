"use client"

import { HomeShell } from "@/components/home/home-shell"

/**
 * /orgs/<slug> cold-loads the app, which opens the organization panel from the URL: the same page a tap
 * inside the app opens, so an organization has one face whether the link was shared or followed in-app.
 */
export function OrgRoute() {
  return <HomeShell />
}
