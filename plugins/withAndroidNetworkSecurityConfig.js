// withAndroidNetworkSecurityConfig.js
const { withAndroidManifest } = require('@expo/config-plugins');

module.exports = function withAndroidNetworkSecurityConfig(config) {
  return withAndroidManifest(config, async (config) => {
    const androidManifest = config.modResults;
    
    const application = androidManifest.manifest.application[0];
    if (!application.$['android:usesCleartextTraffic']) {
      application.$['android:usesCleartextTraffic'] = 'true';
    }
    
    return config;
  });
};
