// Metro bundles the app. The models of the simulator are files of numbers,
// which its world reads by itself, so Metro hands them over as they are.
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.resolver.assetExts.push('bin');

module.exports = config;
