const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Add watch folders explicitly
config.watchFolders = [__dirname];

// Ignore parent node_modules
config.resolver.nodeModulesPaths = [__dirname + '/node_modules'];

module.exports = config;
