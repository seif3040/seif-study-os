const path = require("node:path");
const fs = require("node:fs");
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
  // Server-shared TypeScript uses Node ESM .js specifiers. Resolve only known
  // shared source files to .ts for Metro; leave dependency JavaScript untouched.
  if (context.originModulePath.startsWith(path.join(workspaceRoot, "shared") + path.sep)
      && moduleName.startsWith(".") && moduleName.endsWith(".js")) {
    const source = path.resolve(path.dirname(context.originModulePath), moduleName.slice(0, -3) + ".ts");
    if (fs.existsSync(source)) return context.resolveRequest(context, source, platform);
  }
  return context.resolveRequest(context, moduleName, platform);
};
module.exports = config;
