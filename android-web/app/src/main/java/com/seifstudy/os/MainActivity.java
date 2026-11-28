package com.seifstudy.os;

import android.app.Activity;
import android.content.ComponentName;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.widget.TextView;
import android.widget.Toast;
import androidx.browser.customtabs.CustomTabsClient;
import androidx.browser.customtabs.CustomTabsServiceConnection;
import androidx.browser.customtabs.CustomTabsSession;
import androidx.browser.trusted.TrustedWebActivityIntentBuilder;

/** Uses the installed browser engine, preserving web capabilities and existing sign-in. */
public final class MainActivity extends Activity {
    private static final Uri SITE = Uri.parse("https://seif-study-os.vercel.app/");
    private CustomTabsServiceConnection connection;
    private boolean launched;
    private boolean bound;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        TextView loading = new TextView(this);
        loading.setText("Seif Study\nجارٍ فتح مذاكرتك…");
        loading.setTextSize(22);
        loading.setGravity(android.view.Gravity.CENTER);
        setContentView(loading);
        String browser = CustomTabsClient.getPackageName(this, null);
        if (browser == null) { openBrowser(); return; }
        connection = new CustomTabsServiceConnection() {
            @Override public void onCustomTabsServiceConnected(ComponentName name, CustomTabsClient client) {
                if (isFinishing() || isDestroyed() || launched) return;
                client.warmup(0L);
                CustomTabsSession session = client.newSession(null);
                if (session == null) { openBrowser(); return; }
                try {
                    new TrustedWebActivityIntentBuilder(SITE).build(session).launchTrustedWebActivity(MainActivity.this);
                    launched = true;
                } catch (RuntimeException error) { openBrowser(); }
            }
            @Override public void onServiceDisconnected(ComponentName name) {
                if (!launched && !isFinishing()) openBrowser();
            }
        };
        bound = CustomTabsClient.bindCustomTabsService(this, browser, connection);
        if (!bound) openBrowser();
        loading.postDelayed(() -> { if (!launched && !isFinishing()) openBrowser(); }, 6000);
    }

    private void openBrowser() {
        if (launched || isFinishing()) return;
        try { startActivity(new Intent(Intent.ACTION_VIEW, SITE)); launched = true; }
        catch (android.content.ActivityNotFoundException error) {
            Toast.makeText(this, "ثبّت Chrome أو Brave لفتح التطبيق", Toast.LENGTH_LONG).show();
        }
        finish();
    }

    @Override protected void onResume() {
        super.onResume();
        if (launched) finish();
    }
    @Override protected void onDestroy() {
        if (bound && connection != null) unbindService(connection);
        super.onDestroy();
    }
}
