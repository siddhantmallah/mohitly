// Build native code only for real phones (64-bit ARM, every Android phone since about 2017), not
// for emulators or old 32-bit phones. This roughly halves the APK, because the on-device food model
// runtime alone is 25-45 MB per processor type.
const { withGradleProperties } = require('expo/config-plugins');

module.exports = function withPhoneArchitectures(config, abis = 'arm64-v8a') {
  return withGradleProperties(config, (c) => {
    c.modResults = c.modResults.filter((p) => !(p.type === 'property' && p.key === 'reactNativeArchitectures'));
    c.modResults.push({ type: 'property', key: 'reactNativeArchitectures', value: abis });
    return c;
  });
};
