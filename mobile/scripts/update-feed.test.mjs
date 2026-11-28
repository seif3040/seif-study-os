import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseUpdateFeed, isNewerVersion } from '../lib/update-feed.ts';
const valid = { schema:1, packageName:'com.seifstudy.os', version:'2.0.1', versionCode:10008, size:64000000, sha256:'ab'.repeat(32), url:'https://github.com/seif3040/seif-study-os/releases/download/native-android-preview/seif-study-native-10008.apk', releaseNotes:'تحديث التطبيق' };
test('accepts the expected native package', () => { assert.equal(parseUpdateFeed(valid).versionCode,10008); });
test('rejects foreign download hosts', () => { assert.throws(() => parseUpdateFeed({ ...valid, url:valid.url.replace('github.com','github.com.evil.test') })); });
test('rejects filename and version mismatch', () => { assert.throws(() => parseUpdateFeed({ ...valid, versionCode:10009 })); });
test('rejects other packages and missing checksums', () => {
 assert.throws(() => parseUpdateFeed({ ...valid, packageName:'other.app' }));
 assert.throws(() => parseUpdateFeed({ ...valid, sha256:'bad' }));
});
test('never offers a downgrade or current version', () => {
 assert.equal(isNewerVersion(10008,10008),false);
 assert.equal(isNewerVersion(10007,10008),false);
 assert.equal(isNewerVersion(10009,10008),true);
});
