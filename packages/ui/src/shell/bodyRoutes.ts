import type { DetailKind, View } from "../nav"

export type BodyId =
  | "feed"
  | "events"
  | "messagingList"
  | "social"
  | "reports"
  | "personDetail"
  | "profile"
  | "reportDetail"
  | "eventDetail"
  | "createCleanup"
  | "editCleanup"
  | "notifications"
  | "notificationPrefs"
  | "conversation"
  | "pinnedMessages"
  | "newGroup"
  | "newMessage"
  | "newChannel"
  | "groupInfo"
  | "reportFlow"
  | "clusterReports"
  | "connections"
  | "leaderboard"
  | "members"
  | "blockedAccounts"
  | "languageSettings"
  | "appearanceSettings"
  | "settings"
  | "settingsAccount"
  | "settingsPrivacy"
  | "mapView"
  | "search"
  | "post"
  | "postThread"
  | "postComposer"
  | "saves"
  | "dropPin"
  | "hostMode"
  | "hostCheckin"
  | "hostAnnounce"
  | "hostTeam"
  | "hostLogHours"
  | "myTicket"
  | "orgPage"
  | "eventDashboard"
  | "announcement"
  | "announcements"
  | "eventAnalytics"
  | "orgManage"
  | "stub"

export const VIEW_BODY: Record<View, BodyId> = {
  home: "feed",
  map: "mapView",
  events: "events",
  messaging: "messagingList",
  social: "social",
  reports: "reports",
  search: "search",
  report: "reportFlow",
}

export const DETAIL_BODY: Record<DetailKind, BodyId> = {
  pin: "reportDetail",
  cleanup: "eventDetail",
  person: "personDetail",
  thread: "conversation",
  myreports: "reports",
  cleanups: "events",
  people: "social",
  messages: "messagingList",
  "new-msg": "newMessage",
  activity: "notifications",
  "notification-prefs": "notificationPrefs",
  profile: "profile",
  "create-cleanup": "createCleanup",
  "edit-cleanup": "editCleanup",
  cluster: "clusterReports",
  blend: "clusterReports",
  followers: "connections",
  following: "connections",
  leaderboard: "leaderboard",
  members: "members",
  blocked: "blockedAccounts",
  "language-settings": "languageSettings",
  "appearance-settings": "appearanceSettings",
  settings: "settings",
  "settings-account": "settingsAccount",
  "settings-privacy": "settingsPrivacy",
  "pinned-messages": "pinnedMessages",
  "new-group": "newGroup",
  "new-channel": "newChannel",
  "group-info": "groupInfo",
  post: "post",
  "post-thread": "postThread",
  composer: "postComposer",
  saves: "saves",
  "drop-pin": "dropPin",
  "host-mode": "hostMode",
  "host-checkin": "hostCheckin",
  "host-announce": "hostAnnounce",
  "host-team": "hostTeam",
  "host-log-hours": "hostLogHours",
  "my-ticket": "myTicket",
  org: "orgPage",
  "org-manage": "orgManage",
  "event-dashboard": "eventDashboard",
  "event-analytics": "eventAnalytics",
  "host-analytics": "eventAnalytics",
  announcement: "announcement",
  announcements: "announcements",
}

// Settings-shaped pages sit on the grouped ground; the page behind the header has to match it, or the
// header reads as a separate white strip above the first section.
const GROUPED_BODIES: ReadonlySet<BodyId> = new Set<BodyId>([
  "settings",
  "settingsAccount",
  "settingsPrivacy",
  "notificationPrefs",
  "languageSettings",
  "appearanceSettings",
])

export function isGroupedPage(kind: DetailKind | "view"): boolean {
  return kind !== "view" && GROUPED_BODIES.has(DETAIL_BODY[kind])
}
