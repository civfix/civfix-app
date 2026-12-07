// @ts-check
const { withGradleProperties } = require("expo/config-plugins")

// The template's parallel build runs one Gradle worker per core, each native module's CMake build runs
// ninja at full core count, and a separate Kotlin daemon sits beside the 2 GB Gradle daemon. That peak
// starved GitHub's hosted runners until they dropped the job, so the build gets two workers and one JVM
// that compiles Kotlin in process, with the heap that one JVM then needs.
const BUILD_MEMORY = {
  "org.gradle.workers.max": "2",
  "kotlin.compiler.execution.strategy": "in-process",
  "org.gradle.jvmargs": "-Xmx4g -XX:MaxMetaspaceSize=1g",
}

/** @typedef {import("expo/config-plugins").AndroidConfig.Properties.PropertiesItem} PropertiesItem */

/**
 * @param {PropertiesItem[]} items
 * @returns {PropertiesItem[]}
 */
function boundAndroidBuildMemory(items) {
  /** @type {Set<string>} */
  const seen = new Set()
  /** @type {PropertiesItem[]} */
  const out = []
  for (const item of items) {
    if (item.type !== "property" || !Object.hasOwn(BUILD_MEMORY, item.key)) {
      out.push(item)
      continue
    }
    if (seen.has(item.key)) continue
    seen.add(item.key)
    out.push({ ...item, value: BUILD_MEMORY[/** @type {keyof typeof BUILD_MEMORY} */ (item.key)] })
  }
  for (const [key, value] of Object.entries(BUILD_MEMORY)) {
    if (!seen.has(key)) out.push({ type: "property", key, value })
  }
  return out
}

/** @type {import("expo/config-plugins").ConfigPlugin} */
const withAndroidBuildMemory = (config) =>
  withGradleProperties(config, (gradleProperties) => {
    gradleProperties.modResults = boundAndroidBuildMemory(gradleProperties.modResults)
    return gradleProperties
  })

module.exports = withAndroidBuildMemory
module.exports.boundAndroidBuildMemory = boundAndroidBuildMemory
