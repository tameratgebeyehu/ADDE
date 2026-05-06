const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

// Hardcode the project root to apps/mobile to prevent Windows monorepo root ambiguity
const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, '../..');

const config = getDefaultConfig(projectRoot);

// 1. Watch all files within the monorepo
config.watchFolders = [workspaceRoot];

// 2. Let Metro know where to resolve packages and in what order
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(workspaceRoot, 'node_modules'),
  path.resolve(workspaceRoot, 'node_modules/expo/node_modules'),
  path.resolve(workspaceRoot, 'node_modules/react-native/node_modules'),
  path.resolve(workspaceRoot, 'node_modules/expo-router/node_modules'),
];

// 3. Enable hierarchical lookup to allow finding nested dependencies like 'promise' inside 'react-native'
config.resolver.disableHierarchicalLookup = false;

// 4. Explicitly tell Expo Router where the app directory lives
// This prevents the router from treating the monorepo root as the project root on Windows
if (!process.env.EXPO_ROUTER_APP_ROOT) {
  process.env.EXPO_ROUTER_APP_ROOT = path.resolve(projectRoot, 'app');
}

module.exports = config;
