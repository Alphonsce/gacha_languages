package dev.nachtwache.app;

import android.Manifest;
import android.app.Activity;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.Voice;
import android.webkit.*;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;
import java.util.Set;

public final class MainActivity extends Activity {
    static final String HOST = "appassets.androidplatform.net";
    static final String PAGE = "https://" + HOST + "/index.html";
    private WebView web;
    private TextToSpeech speech;
    private volatile Voice german;
    private PermissionRequest pending;
    private boolean foreground;
    private static final String MIC = PermissionRequest.RESOURCE_AUDIO_CAPTURE;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.setOnApplyWindowInsetsListener((view, insets) -> {
            view.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(),
                insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
            return insets;
        });
        setContentView(web);
        WebSettings settings = web.getSettings();
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBlockNetworkLoads(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setGeolocationEnabled(false);
        settings.setDomStorageEnabled(true);
        settings.setJavaScriptEnabled(true);
        CookieManager.getInstance().setAcceptCookie(false);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest r) {
                return true; // Single document: no links, popups or external intents.
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView w, WebResourceRequest r) {
                Uri u = r.getUrl();
                String path = u.getEncodedPath();
                if (!local(u) || !"GET".equals(r.getMethod()) || path == null ||
                    !path.matches("(/[A-Za-z0-9_-][A-Za-z0-9._-]*)+") ||
                    (r.isForMainFrame() && !PAGE.equals(u.toString()))) return response(null, null);
                String mime = MimeTypeMap.getSingleton().getMimeTypeFromExtension(path.substring(path.lastIndexOf('.') + 1));
                if (path.endsWith(".mjs") || path.endsWith(".js")) mime = "text/javascript";
                if (path.endsWith(".svg")) mime = "image/svg+xml";
                try { return response(mime, getAssets().open(path.substring(1))); }
                catch (IOException e) { return response(null, null); }
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onPermissionRequest(PermissionRequest r) {
                if (!foreground || pending != null || !local(r.getOrigin()) || !PAGE.equals(web.getUrl())
                    || r.getResources().length != 1 || !MIC.equals(r.getResources()[0])) { r.deny(); return; }
                if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
                    r.grant(new String[]{MIC});
                } else {
                    pending = r;
                    requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, 1);
                }
            }
            @Override public void onPermissionRequestCanceled(PermissionRequest r) {
                if (pending == r) pending = null;
            }
        });
        speech = new TextToSpeech(this, status -> {
            if (status != TextToSpeech.SUCCESS || speech == null) return;
            Set<Voice> voices = speech.getVoices();
            if (voices == null) return;
            for (Voice v : voices) {
                if ("de".equals(v.getLocale().getLanguage()) && !v.isNetworkConnectionRequired()
                    && !v.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)) {
                    if (speech.setVoice(v) == TextToSpeech.SUCCESS) german = v;
                    break;
                }
            }
        });
        web.addJavascriptInterface(new Narration(), "Nacht");
        web.loadUrl(PAGE);
    }

    private static boolean local(Uri u) {
        return "https".equals(u.getScheme()) && HOST.equals(u.getEncodedAuthority());
    }

    private static WebResourceResponse response(String mime, InputStream stream) {
        Map<String,String> headers = new HashMap<>();
        headers.put("X-Content-Type-Options","nosniff");
        headers.put("Content-Security-Policy", "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src 'self' blob: data:; frame-src 'none'; object-src 'none'; connect-src 'none'; base-uri 'none'; form-action 'none'");
        return new WebResourceResponse(mime == null ? "application/octet-stream" : mime, null,
            stream == null ? 404 : 200, stream == null ? "Not Found" : "OK", headers, stream);
    }

    public final class Narration {
        @JavascriptInterface public boolean available() { return german != null; }
        @JavascriptInterface public void speak(String text, int voice) {
            if (text == null || text.isEmpty() || text.length() > 512) return;
            runOnUiThread(() -> {
                if (!foreground || speech == null || german == null || !PAGE.equals(web.getUrl())) return;
                speech.setPitch(voice == 0 ? 1f : .91f);
                speech.speak(text, TextToSpeech.QUEUE_FLUSH, null, "lesson");
            });
        }
        @JavascriptInterface public void stop() { runOnUiThread(() -> { if (speech != null) speech.stop(); }); }
    }

    @Override public void onRequestPermissionsResult(int code, String[] permissions, int[] grants) {
        super.onRequestPermissionsResult(code, permissions, grants);
        if (code != 1 || pending == null) return;
        PermissionRequest r = pending;
        pending = null;
        if (!isFinishing() && PAGE.equals(web.getUrl()) && local(r.getOrigin()) && grants.length == 1
            && grants[0] == PackageManager.PERMISSION_GRANTED) r.grant(new String[]{MIC});
        else r.deny();
    }
    @Override protected void onResume() { super.onResume(); foreground = true; web.onResume(); }
    @Override protected void onPause() {
        foreground = false;
        if (speech != null) speech.stop();
        web.onPause();
        super.onPause();
    }
    @Override protected void onStop() {
        if (pending != null) { pending.deny(); pending = null; }
        super.onStop();
    }
    @Override protected void onDestroy() {
        web.removeJavascriptInterface("Nacht");
        web.destroy();
        if (speech != null) { speech.shutdown(); speech = null; }
        super.onDestroy();
    }
}
