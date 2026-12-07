// @ts-check
const { withGradleProperties } = require("expo/config-plugins")

/**
 * @param {import("expo/config-plugins").AndroidConfig.Properties.PropertiesItem[]} items
 * @returns {import("expo/config-plugins").AndroidConfig.Properties.PropertiesItem[]}
 */
function boundAndroidBuildMemory(items) {
  void items
  throw new Error("not implemented")
}

/** @type {import("expo/config-plugins").ConfigPlugin} */
const withAndroidBuildMemory = (config) =>
  withGradleProperties(config, (gradleProperties) => {
    gradleProperties.modResults = boundAndroidBuildMemory(gradleProperties.modResults)
    return gradleProperties
  })

module.exports = withAndroidBuildMemory
module.exports.boundAndroidBuildMemory = boundAndroidBuildMemory
