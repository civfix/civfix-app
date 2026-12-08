// @ts-check
const { readFileSync } = require("node:fs")
const { tokens } = require("@civfix/tokens")

const API_URL = process.env.EXPO_PUBLIC_API_URL ?? null

const APPLE_TEAM_ID = process.env.CIVFIX_APPLE_TEAM_ID ?? "WMDUV888LH"

const GOOGLE_WEB_CLIENT_ID =
  process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ??
  "521996499476-d86mdmhsuopfp9gmqf7qarc2ousv6sqt.apps.googleusercontent.com"
const GOOGLE_IOS_CLIENT_ID =
  process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ??
  "521996499476-0oghodcp5h8o3anfob8k71ltj9h6ab1t.apps.googleusercontent.com"
const GOOGLE_IOS_URL_SCHEME =
  process.env.EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME ??
  "com.googleusercontent.apps.521996499476-0oghodcp5h8o3anfob8k71ltj9h6ab1t"

// CIVFIX_APP_VARIANT=development builds the local dev client as its own app, beside the App Store or
// TestFlight build instead of over it. Its keychain group differs too, so it can never read the store
// app's stored production session, and it owns its launch scheme: expo-dev-client's generated
// exp+<slug> scheme is shared with every store build, and iOS picks an arbitrary app for a shared one.
const APP_VARIANT = process.env.CIVFIX_APP_VARIANT || "store"
if (!["store", "development"].includes(APP_VARIANT)) {
  throw new Error(`CIVFIX_APP_VARIANT must be 'development' or unset, got '${APP_VARIANT}'`)
}
const DEV_VARIANT = APP_VARIANT === "development"
const IOS_BUNDLE_ID = DEV_VARIANT ? "org.civfix.community.dev" : "org.civfix.community"
const ANDROID_PACKAGE = DEV_VARIANT ? "org.civfix.community.dev" : "org.civfix.community"
/** @type {NonNullable<import("expo/config").ExpoConfig["plugins"]>} */
const VARIANT_PLUGINS = DEV_VARIANT ? [["expo-dev-client", { addGeneratedScheme: false }]] : []

const CARTO_API_KEY = process.env.EXPO_PUBLIC_CARTO_API_KEY ?? "cb1_2800_1_9e1f147ec5d25247379fe9cf"

// The lowest version code nobody has claimed: the hand-built 1.3.0 upload took 7. Release builds pass
// the real code in CIVFIX_ANDROID_VERSION_CODE, taken from Play itself (scripts/play-publish.mjs
// next-version-code), so nothing is committed per upload and no release build can reuse a claimed code.
const ANDROID_VERSION_CODE_FLOOR = 8

function androidVersionCode() {
  const raw = process.env.CIVFIX_ANDROID_VERSION_CODE
  if (raw === undefined || raw === "") return ANDROID_VERSION_CODE_FLOOR
  const code = Number(raw)
  if (!Number.isInteger(code) || code < ANDROID_VERSION_CODE_FLOOR) {
    throw new Error(
      `CIVFIX_ANDROID_VERSION_CODE must be a whole number >= ${ANDROID_VERSION_CODE_FLOOR}, got '${raw}'`,
    )
  }
  return code
}
const SOURCE_COMMIT = resolveSourceCommit()

function resolveSourceCommit() {
  const fromCi = process.env.EAS_BUILD_GIT_COMMIT_HASH ?? process.env.GITHUB_SHA
  if (fromCi) return fromCi
  try {
    return require("node:child_process")
      .execSync("git rev-parse HEAD", { stdio: ["ignore", "pipe", "ignore"] })
      .toString()
      .trim()
  } catch {
    return ""
  }
}

const EAS_DEVELOPMENT_PROFILES = ["development"]

function apsEnvironmentMode() {
  const profile = process.env.EAS_BUILD_PROFILE
  if (!profile) return "development"
  return EAS_DEVELOPMENT_PROFILES.includes(profile) ? "development" : "production"
}

const SPLASH_BG_LIGHT = tokens.color.neutral.paper

/** @type {Readonly<Record<string, { icon: string; adaptiveIcon: string }>>} */
const SEASON_ICONS = {
  none: { icon: "./assets/icon.png", adaptiveIcon: "./assets/adaptive-icon.png" },
  christmas: {
    icon: "./assets/season/christmas-icon.png",
    adaptiveIcon: "./assets/season/christmas-adaptive-icon.png",
  },
}

// The home-screen icon follows the one season switch in @civfix/ui. Expo loads this file as CommonJS,
// which cannot load season.ts, so the switch line is read as text.
function activeSeasonIcons() {
  const source = readFileSync(require.resolve("../../packages/ui/src/theme/season.ts"), "utf8")
  const season = /^export const ACTIVE_SEASON: SeasonName = "([a-z]+)"$/m.exec(source)?.[1]
  const icons =
    season !== undefined && Object.hasOwn(SEASON_ICONS, season) ? SEASON_ICONS[season] : null
  if (!icons) {
    throw new Error(`season.ts switches on a season with no app icons: '${season ?? "unreadable"}'`)
  }
  return icons
}
const SEASON_ICON = activeSeasonIcons()

const APP_LINK_HOSTS = ["civfix.org", "www.civfix.org"]

const APP_LINK_PATH_PREFIXES = [
  "/pin",
  "/cleanups",
  "/events",
  "/orgs",
  "/people",
  "/post",
  "/messages",
  "/leaderboard",
  "/reports",
  "/notifications",
  "/settings",
  "/profile",
  "/dashboard",
  "/saves",
  "/map",
  "/search",
  "/compose",
  "/host",
  "/groups",
  "/channels",
  "/report",
  "/about",
  "/discover",
]

const APP_LINK_DATA = APP_LINK_HOSTS.flatMap((host) =>
  APP_LINK_PATH_PREFIXES.map((pathPrefix) => ({ scheme: "https", host, pathPrefix })),
)

const CAMERA_USAGE =
  "civfix uses the camera so you can photograph or record civic issues (trash, hazards, graffiti) when you file a report, and so event hosts can scan attendee ticket QR codes at check-in."
const MIC_USAGE =
  "civfix uses the microphone when you record a short video of a civic issue for a report."
const LOCATION_WHEN_IN_USE =
  "civfix uses your location to place your civic report at the right spot and to show issues and cleanups near you."
const PHOTO_USAGE =
  "civfix needs access to your photos so you can attach an existing photo of a civic issue to a report."

/** @type {(ctx: import("expo/config").ConfigContext) => import("expo/config").ExpoConfig} */
module.exports = ({ config }) => ({
  ...config,
  name: "civfix",
  slug: "civfix-community",
  scheme: DEV_VARIANT ? "civfix-dev" : "civfix",
  version: "1.4.1",
  orientation: "portrait",
  userInterfaceStyle: "automatic",
  icon: DEV_VARIANT ? "./assets/icon-dev.png" : SEASON_ICON.icon,
  splash: {
    backgroundColor: SPLASH_BG_LIGHT,
  },
  assetBundlePatterns: ["**/*"],
  ios: {
    bundleIdentifier: IOS_BUNDLE_ID,
    buildNumber: "23",
    appleTeamId: APPLE_TEAM_ID,
    supportsTablet: true,
    associatedDomains: ["applinks:civfix.org", "applinks:www.civfix.org"],
    usesAppleSignIn: true,
    config: {
      usesNonExemptEncryption: false,
    },
    entitlements: {
      "keychain-access-groups": [`$(AppIdentifierPrefix)${IOS_BUNDLE_ID}`],
    },
    infoPlist: {
      // Only the home-screen label: `name` also names the Xcode project the store scripts build.
      ...(DEV_VARIANT ? { CFBundleDisplayName: "civfix dev" } : {}),
      NSCameraUsageDescription: CAMERA_USAGE,
      NSMicrophoneUsageDescription: MIC_USAGE,
      NSLocationWhenInUseUsageDescription: LOCATION_WHEN_IN_USE,
      NSPhotoLibraryUsageDescription: PHOTO_USAGE,
    },
    privacyManifests: {
      NSPrivacyTracking: false,
      NSPrivacyTrackingDomains: [],
      NSPrivacyAccessedAPITypes: [
        {
          NSPrivacyAccessedAPIType: "NSPrivacyAccessedAPICategoryUserDefaults",
          NSPrivacyAccessedAPITypeReasons: ["CA92.1"],
        },
        {
          NSPrivacyAccessedAPIType: "NSPrivacyAccessedAPICategoryFileTimestamp",
          NSPrivacyAccessedAPITypeReasons: ["C617.1"],
        },
        {
          NSPrivacyAccessedAPIType: "NSPrivacyAccessedAPICategorySystemBootTime",
          NSPrivacyAccessedAPITypeReasons: ["35F9.1"],
        },
      ],
      NSPrivacyCollectedDataTypes: [
        {
          NSPrivacyCollectedDataType: "NSPrivacyCollectedDataTypePreciseLocation",
          NSPrivacyCollectedDataTypeLinked: true,
          NSPrivacyCollectedDataTypeTracking: false,
          NSPrivacyCollectedDataTypePurposes: ["NSPrivacyCollectedDataTypePurposeAppFunctionality"],
        },
        {
          NSPrivacyCollectedDataType: "NSPrivacyCollectedDataTypeCoarseLocation",
          NSPrivacyCollectedDataTypeLinked: true,
          NSPrivacyCollectedDataTypeTracking: false,
          NSPrivacyCollectedDataTypePurposes: ["NSPrivacyCollectedDataTypePurposeAppFunctionality"],
        },
        {
          NSPrivacyCollectedDataType: "NSPrivacyCollectedDataTypePhotosorVideos",
          NSPrivacyCollectedDataTypeLinked: true,
          NSPrivacyCollectedDataTypeTracking: false,
          NSPrivacyCollectedDataTypePurposes: ["NSPrivacyCollectedDataTypePurposeAppFunctionality"],
        },
        {
          NSPrivacyCollectedDataType: "NSPrivacyCollectedDataTypeEmailAddress",
          NSPrivacyCollectedDataTypeLinked: true,
          NSPrivacyCollectedDataTypeTracking: false,
          NSPrivacyCollectedDataTypePurposes: ["NSPrivacyCollectedDataTypePurposeAppFunctionality"],
        },
        {
          NSPrivacyCollectedDataType: "NSPrivacyCollectedDataTypeName",
          NSPrivacyCollectedDataTypeLinked: true,
          NSPrivacyCollectedDataTypeTracking: false,
          NSPrivacyCollectedDataTypePurposes: ["NSPrivacyCollectedDataTypePurposeAppFunctionality"],
        },
        {
          NSPrivacyCollectedDataType: "NSPrivacyCollectedDataTypeUserContent",
          NSPrivacyCollectedDataTypeLinked: true,
          NSPrivacyCollectedDataTypeTracking: false,
          NSPrivacyCollectedDataTypePurposes: ["NSPrivacyCollectedDataTypePurposeAppFunctionality"],
        },
        {
          NSPrivacyCollectedDataType: "NSPrivacyCollectedDataTypeDeviceID",
          NSPrivacyCollectedDataTypeLinked: true,
          NSPrivacyCollectedDataTypeTracking: false,
          NSPrivacyCollectedDataTypePurposes: ["NSPrivacyCollectedDataTypePurposeAppFunctionality"],
        },
      ],
    },
  },
  android: {
    package: ANDROID_PACKAGE,
    // The Firebase app is registered for org.civfix.community only, so the .dev variant builds without it
    // and gets no push (D13).
    ...(DEV_VARIANT ? {} : { googleServicesFile: "./google-services.json" }),
    versionCode: androidVersionCode(),
    adaptiveIcon: {
      foregroundImage: SEASON_ICON.adaptiveIcon,
      backgroundColor: SPLASH_BG_LIGHT,
    },
    permissions: [
      "android.permission.CAMERA",
      "android.permission.RECORD_AUDIO",
      "android.permission.ACCESS_COARSE_LOCATION",
      "android.permission.ACCESS_FINE_LOCATION",
      "android.permission.POST_NOTIFICATIONS",
    ],
    intentFilters: [
      {
        action: "VIEW",
        autoVerify: true,
        data: APP_LINK_DATA,
        category: ["BROWSABLE", "DEFAULT"],
      },
    ],
  },
  plugins: [
    ...VARIANT_PLUGINS,
    "expo-router",
    "expo-localization",
    [
      "expo-build-properties",
      {
        ios: {
          deploymentTarget: "16.4",
          buildReactNativeFromSource: false,
          extraPods: [
            { name: "GoogleUtilities", modular_headers: true },
            { name: "RecaptchaInterop", modular_headers: true },
          ],
        },
        // SDK 58 shrinks release builds with R8 (the template's enableMinifyInReleaseBuilds, left unset so
        // it stays on). These libraries reach classes through JNI and reflection that R8 cannot see.
        android: {
          extraProguardRules: [
            "-keep class org.maplibre.android.** { *; }",
            "-keep class org.maplibre.reactnative.** { *; }",
            "-keep class com.mrousavy.camera.** { *; }",
            "-keep class com.reactnativegooglesignin.** { *; }",
          ].join("\n"),
        },
      },
    ],
    "./plugins/with-pod-deployment-target.js",
    "@maplibre/maplibre-react-native",
    "expo-secure-store",
    "expo-apple-authentication",
    [
      "expo-location",
      {
        locationWhenInUsePermission: LOCATION_WHEN_IN_USE,
      },
    ],
    [
      "expo-notifications",
      {
        color: tokens.logo.bloom,
        mode: apsEnvironmentMode(),
        // UIBackgroundModes remote-notification: iOS wakes the app for the silent clear pushes (D8).
        enableBackgroundRemoteNotifications: true,
      },
    ],
    [
      "react-native-vision-camera",
      {
        cameraPermissionText: CAMERA_USAGE,
        enableMicrophonePermission: true,
        microphonePermissionText: MIC_USAGE,
        enableCodeScanner: true,
      },
    ],
    [
      "expo-image-picker",
      {
        photosPermission: PHOTO_USAGE,
      },
    ],
    [
      "@react-native-google-signin/google-signin",
      {
        iosUrlScheme: GOOGLE_IOS_URL_SCHEME,
      },
    ],
    [
      "expo-splash-screen",
      // LoadingSplash drops the wordmark in from an empty screen, so a native logo would show for a
      // beat, vanish, and then fall in again: the launch screen is the paper alone. The image is fully
      // transparent rather than absent because the plugin's no-image path leaves the iOS storyboard on
      // systemBackgroundColor (black in dark mode) with constraints to a removed view.
      {
        image: "./assets/launch-blank.png",
        backgroundColor: SPLASH_BG_LIGHT,
      },
    ],
  ],
  extra: {
    ...(API_URL ? { apiUrl: API_URL } : {}),
    google: {
      webClientId: GOOGLE_WEB_CLIENT_ID,
      iosClientId: GOOGLE_IOS_CLIENT_ID,
    },
    cartoApiKey: CARTO_API_KEY,
    sourceCommit: SOURCE_COMMIT,
    eas: {
      projectId: "dea5514a-661e-4148-b099-ffe65443f806",
    },
  },
  owner: "civfix-app",
})
