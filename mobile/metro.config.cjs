const path = require("node:path");
const { getDefaultConfig } = require("expo/metro-config");
const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, "..");
const config = getDefaultConfig(projectRoot);
config.watchFolders = [workspaceRoot];
config.resolver.nodeModulesPaths = [
  path.join(projectRoot, "node_modules"),
  path.join(workspaceRoot, "node_modules"),
];
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName.startsWith("@shared/")) return context.resolveRequest(context, path.join(workspaceRoot, "shared", moduleName.slice(8)), platform);
  if (moduleName.startsWith("@/")) return context.resolveRequest(context, path.join(projectRoot, moduleName.slice(2)), platform);
  return context.resolveRequest(context, moduleName, platform);
};
module.exports = config;
