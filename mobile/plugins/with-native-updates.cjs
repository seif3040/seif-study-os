const fs = require("node:fs");
const path = require("node:path");
const { withAndroidManifest, withMainApplication, withDangerousMod } = require("expo/config-plugins");
module.exports = function(config) {
 config = withAndroidManifest(config, mod => {
  const manifest = mod.modResults.manifest;
  const permissions = manifest["uses-permission"] ??= [];
  if (!permissions.some(x => x.$?.["android:name"] === "android.permission.REQUEST_INSTALL_PACKAGES")) permissions.push({ $: { "android:name": "android.permission.REQUEST_INSTALL_PACKAGES" } });
  const providers = manifest.application[0].provider ??= [];
  if (!providers.some(x => x.$?.["android:authorities"] === "com.seifstudy.os.updates.files")) providers.push({
   $: { "android:name": "androidx.core.content.FileProvider", "android:authorities": "com.seifstudy.os.updates.files", "android:exported": "false", "android:grantUriPermissions": "true" },
   "meta-data": [{ $: { "android:name": "android.support.FILE_PROVIDER_PATHS", "android:resource": "@xml/native_update_paths" } }]
  });
  return mod;
 });
 config = withMainApplication(config, mod => {
  const anchor = "PackageList(this).packages.apply {";
  if (!mod.modResults.contents.includes("add(NativeUpdatePackage())")) {
   if (!mod.modResults.contents.includes(anchor)) throw new Error("Native update registration anchor missing");
   mod.modResults.contents = mod.modResults.contents.replace("package com.seifstudy.os", "package com.seifstudy.os\n\nimport com.seifstudy.os.updates.NativeUpdatePackage").replace(anchor, anchor + "\n              add(NativeUpdatePackage())");
  }
  return mod;
 });
 return withDangerousMod(config, ["android", async mod => {
  const android = mod.modRequest.platformProjectRoot;
  const destination = path.join(android, "app/src/main/java/com/seifstudy/os/updates");
  fs.mkdirSync(destination, { recursive: true });
  for (const file of ["NativeUpdateModule.kt", "NativeUpdatePackage.kt"]) fs.copyFileSync(path.join(mod.modRequest.projectRoot, "native-updates", file), path.join(destination, file));
  const xml = path.join(android, "app/src/main/res/xml"); fs.mkdirSync(xml, { recursive: true });
  fs.writeFileSync(path.join(xml, "native_update_paths.xml"), '<?xml version="1.0" encoding="utf-8"?><paths><cache-path name="native_updates" path="updates/" /></paths>');
  return mod;
 }]);
};
