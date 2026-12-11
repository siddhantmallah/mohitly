// Learn more: https://docs.expo.dev/guides/customizing-metro
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// The Snap & Count food model ships inside the app (assets/models/*.onnx).
config.resolver.assetExts.push('onnx');

module.exports = config;
