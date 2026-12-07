import assert from "node:assert/strict"
import { createRequire } from "node:module"
import { test } from "node:test"
import { appConfigForVariant } from "./helpers/appConfig.ts"

type PropertiesItem =
  | { type: "comment"; value: string }
  | { type: "empty" }
  | { type: "property"; key: string; value: string }

const require = createRequire(import.meta.url)
const { boundAndroidBuildMemory } = require("../plugins/with-android-build-memory.js") as {
  boundAndroidBuildMemory: (items: PropertiesItem[]) => PropertiesItem[]
}

const PLUGIN = "./plugins/with-android-build-memory.js"

function property(key: string, value: string): PropertiesItem {
  return { type: "property", key, value }
}

function properties(items: PropertiesItem[]): [string, string][] {
  return items.flatMap((item) =>
    item.type === "property" ? [[item.key, item.value] as [string, string]] : [],
  )
}

function valuesOf(items: PropertiesItem[], key: string): string[] {
  return properties(items)
    .filter(([name]) => name === key)
    .map(([, value]) => value)
}

const PREBUILD_TODAY: PropertiesItem[] = [
  { type: "comment", value: " Specifies the JVM arguments used for the daemon process." },
  property("org.gradle.jvmargs", "-Xmx2048m -XX:MaxMetaspaceSize=512m"),
  { type: "empty" },
  property("org.gradle.parallel", "true"),
  property("newArchEnabled", "true"),
  property("hermesEnabled", "true"),
]

test("T1: the prebuild's properties get bounded workers, an in-process Kotlin compiler and one 4 GB JVM", () => {
  const out = boundAndroidBuildMemory(structuredClone(PREBUILD_TODAY))
  assert.deepEqual(valuesOf(out, "org.gradle.jvmargs"), ["-Xmx4g -XX:MaxMetaspaceSize=1g"])
  assert.deepEqual(valuesOf(out, "org.gradle.workers.max"), ["2"])
  assert.deepEqual(valuesOf(out, "kotlin.compiler.execution.strategy"), ["in-process"])
  const kept = properties(out).filter(([key]) =>
    ["org.gradle.parallel", "newArchEnabled", "hermesEnabled"].includes(key),
  )
  assert.deepEqual(kept, [
    ["org.gradle.parallel", "true"],
    ["newArchEnabled", "true"],
    ["hermesEnabled", "true"],
  ])
})

test("T2: existing workers and Kotlin strategy values are replaced, and a second run changes nothing", () => {
  const input = [
    ...structuredClone(PREBUILD_TODAY),
    property("org.gradle.workers.max", "8"),
    property("kotlin.compiler.execution.strategy", "daemon"),
  ]
  const once = boundAndroidBuildMemory(input)
  assert.deepEqual(valuesOf(once, "org.gradle.workers.max"), ["2"])
  assert.deepEqual(valuesOf(once, "kotlin.compiler.execution.strategy"), ["in-process"])
  assert.deepEqual(boundAndroidBuildMemory(structuredClone(once)), once)
})

test("T3: the app config registers the plugin for the store and development variants", () => {
  assert.ok(appConfigForVariant(undefined).plugins.includes(PLUGIN))
  assert.ok(appConfigForVariant("development").plugins.includes(PLUGIN))
})
