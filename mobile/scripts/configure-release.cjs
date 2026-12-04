const fs = require('node:fs');
const path = 'android/app/build.gradle';
fs.appendFileSync(path, `
android {
    signingConfigs {
        nativeRelease {
            storeFile file(System.getenv("ANDROID_KEYSTORE_PATH"))
            storePassword System.getenv("ANDROID_SIGNING_PASSWORD")
            keyAlias "seif-study"
            keyPassword System.getenv("ANDROID_SIGNING_PASSWORD")
            storeType "PKCS12"
        }
    }
    buildTypes {
        release { signingConfig signingConfigs.nativeRelease }
    }
}
`);
fs.appendFileSync('android/gradle.properties', '\norg.gradle.jvmargs=-Xmx4g -XX:MaxMetaspaceSize=1g\norg.gradle.workers.max=2\n');
