package com.seifstudy.os.updates
import android.content.Intent
import android.content.pm.PackageInfo
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.core.content.FileProvider
import com.facebook.react.bridge.*
import java.io.File
import java.security.MessageDigest

class NativeUpdateModule(private val context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {
 override fun getName() = "SeifNativeUpdates"
 @Suppress("DEPRECATION")
 private fun code(info: PackageInfo): Long = if (Build.VERSION.SDK_INT >= 28) info.longVersionCode else info.versionCode.toLong()
 @Suppress("DEPRECATION")
 private fun flags(): Int = if (Build.VERSION.SDK_INT >= 28) PackageManager.GET_SIGNING_CERTIFICATES else PackageManager.GET_SIGNATURES
 private fun hex(bytes: ByteArray) = bytes.joinToString("") { "%02x".format(it.toInt() and 255) }
 @Suppress("DEPRECATION")
 private fun signatures(info: PackageInfo): Set<String> {
  val entries = if (Build.VERSION.SDK_INT >= 28) info.signingInfo?.apkContentsSigners else info.signatures
  return entries?.map { hex(MessageDigest.getInstance("SHA-256").digest(it.toByteArray())) }?.toSet() ?: emptySet()
 }
 @Suppress("DEPRECATION")
 private fun verifiedFile(uri: String, expectedHash: String, expectedCode: Double): File {
  val parsed = Uri.parse(uri)
  require(parsed.scheme == "file" && expectedHash.matches(Regex("[a-fA-F0-9]{64}"))) { "بيانات ملف التحديث غير صالحة." }
  val file = File(requireNotNull(parsed.path)).canonicalFile
  val directory = File(context.cacheDir, "updates").canonicalFile
  require(file.path.startsWith(directory.path + File.separator) && file.isFile && file.name.endsWith(".apk")) { "ملف التحديث مش موجود في مساحة التطبيق." }
  val digest = MessageDigest.getInstance("SHA-256")
  file.inputStream().buffered().use { stream ->
   val buffer = ByteArray(65536)
   while (true) { val count = stream.read(buffer); if (count < 0) break; digest.update(buffer, 0, count) }
  }
  require(hex(digest.digest()).equals(expectedHash, ignoreCase = true)) { "التحميل ناقص أو الملف اتغيّر. نزّل التحديث من جديد." }
  val current = context.packageManager.getPackageInfo(context.packageName, flags())
  val incoming = requireNotNull(context.packageManager.getPackageArchiveInfo(file.path, flags())) { "ملف APK غير صالح." }
  require(incoming.packageName == context.packageName && code(incoming) == expectedCode.toLong() && code(incoming) > code(current)) { "التحديث مش مناسب لنسخة التطبيق." }
  val currentKeys = signatures(current)
  val incomingKeys = signatures(incoming)
  require(currentKeys.isNotEmpty() && incomingKeys == currentKeys) { "توقيع التحديث مختلف. مش هنثبّت الملف." }
  return file
 }
 @ReactMethod fun getVersion(promise: Promise) {
  try {
   @Suppress("DEPRECATION")
   val info = context.packageManager.getPackageInfo(context.packageName, 0)
   promise.resolve(Arguments.createMap().apply { putString("version", info.versionName); putDouble("versionCode", code(info).toDouble()) })
  } catch (error: Exception) { promise.reject("VERSION_FAILED", error.message, error) }
 }
 @ReactMethod fun canInstall(promise: Promise) { promise.resolve(Build.VERSION.SDK_INT < 26 || context.packageManager.canRequestPackageInstalls()) }
 @ReactMethod fun openInstallPermission(promise: Promise) {
  try {
   if (Build.VERSION.SDK_INT >= 26) context.startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + context.packageName)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
   promise.resolve(true)
  } catch (error: Exception) { promise.reject("PERMISSION_FAILED", "تعذّر فتح إذن التثبيت.", error) }
 }
 @ReactMethod fun verifyApk(uri: String, hash: String, versionCode: Double, promise: Promise) {
  Thread { try { verifiedFile(uri, hash, versionCode); promise.resolve(true) } catch (error: Exception) { promise.reject("VERIFY_FAILED", error.message, error) } }.start()
 }
 @ReactMethod fun install(uri: String, hash: String, versionCode: Double, promise: Promise) {
  Thread {
   try {
    require(Build.VERSION.SDK_INT < 26 || context.packageManager.canRequestPackageInstalls()) { "أندرويد محتاج إذن تثبيت تحديثات Seif Study." }
    val file = verifiedFile(uri, hash, versionCode)
    val content = FileProvider.getUriForFile(context, context.packageName + ".updates.files", file)
    context.startActivity(Intent(Intent.ACTION_VIEW).setDataAndType(content, "application/vnd.android.package-archive").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK))
    promise.resolve(true)
   } catch (error: Exception) { promise.reject("INSTALL_FAILED", error.message, error) }
  }.start()
 }
}
