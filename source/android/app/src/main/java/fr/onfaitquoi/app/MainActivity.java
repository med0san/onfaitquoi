package fr.onfaitquoi.app;

import android.app.Activity;
import android.content.ContentValues;
import android.os.Build;
import android.provider.MediaStore;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.graphics.Color;
import android.view.View;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import android.net.Uri;
import android.os.Bundle;
import android.view.WindowManager;
import android.webkit.ValueCallback;
import android.webkit.PermissionRequest;
import android.content.pm.PackageManager;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

public class MainActivity extends Activity {
  private PermissionRequest micReq = null;
  private boolean pendingVid = false;
  private static long goneAt = 0;
  boolean has(String perm) { return Build.VERSION.SDK_INT < 23 || checkSelfPermission(perm) == PackageManager.PERMISSION_GRANTED; }
  void startCapture(boolean vid) {
    try {
      Intent cap = new Intent(vid ? MediaStore.ACTION_VIDEO_CAPTURE : MediaStore.ACTION_IMAGE_CAPTURE);
      Uri out = newMedia(vid);
      if (out != null) { cap.putExtra(MediaStore.EXTRA_OUTPUT, out); cap.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION); captureUri = out; }
      if (vid) { cap.putExtra(MediaStore.EXTRA_DURATION_LIMIT, 120); cap.putExtra(MediaStore.EXTRA_SIZE_LIMIT, 78L * 1024 * 1024); }
      startActivityForResult(cap, PICK);
    } catch (Exception e) {
      dropCapture();
      try { startActivityForResult(new Intent(Intent.ACTION_GET_CONTENT).setType(vid ? "video/*" : "image/*").addCategory(Intent.CATEGORY_OPENABLE), PICK); }
      catch (Exception e2) { if (pickCb != null) { pickCb.onReceiveValue(null); pickCb = null; } }
    }
  }
  private static final String HOST = "appassets.androidplatform.net";
  private static final int PICK = 41;
  private WebView web;
  private ValueCallback<Uri[]> pickCb;
  private View fullView;
  private WebChromeClient.CustomViewCallback fullCb;
  private WebChromeClient chrome;

  @Override protected void onCreate(Bundle state) {
    Updater.load(this);
    super.onCreate(state);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    Notif.channel(this);
    web = new WebView(this);
    web.setBackgroundColor(0xFF0D0F0C);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setAllowFileAccess(false);
    web.addJavascriptInterface(new Bridge(this), "OFQ");
    web.setWebViewClient(new WebViewClient() {
      /** Android a tué l'affichage (mémoire) : sans ça, toute l'appli tombe, et la course en cours avec. On recrée juste l'écran. */
      @Override public boolean onRenderProcessGone(WebView v, android.webkit.RenderProcessGoneDetail d) {
        if (v == web) {
          web = null;
          try { ((ViewGroup) v.getParent()).removeView(v); } catch (Exception ignored) {}
          v.destroy();
          if (LiveService.appVisible && System.currentTimeMillis() - goneAt > 20000) { goneAt = System.currentTimeMillis(); recreate(); }
        } else v.destroy();
        return true;
      }
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
        Uri u = r.getUrl();
        if (HOST.equals(u.getHost()) && u.getPath() != null && u.getPath().startsWith("/assets/")) {
          String path = u.getPath().substring("/assets/".length());
          String mime = path.endsWith(".html") ? "text/html" : path.endsWith(".js") ? "text/javascript" : path.endsWith(".css") ? "text/css" : path.endsWith(".png") ? "image/png" : path.endsWith(".webmanifest") ? "application/manifest+json" : "application/octet-stream";
          try { return new WebResourceResponse(mime, "utf-8", path.equals("index.html") ? Updater.openIndex(MainActivity.this) : getAssets().open(path)); }
          catch (Exception e) { return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null, null); }
        }
        return null;
      }
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
        if (HOST.equals(r.getUrl().getHost())) return false;
        try { startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl())); } catch (Exception ignored) {}
        return true;
      }
    });
    // photo du repas : appareil photo ou galerie
    chrome = new WebChromeClient() {
      // vidéo YouTube en plein écran
      @Override public void onShowCustomView(View v, CustomViewCallback cb) {
        if (fullView != null) { cb.onCustomViewHidden(); return; }
        fullView = v; fullCb = cb;
        v.setBackgroundColor(Color.BLACK);
        ((FrameLayout) getWindow().getDecorView()).addView(v, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_SENSOR);
      }
      @Override public void onHideCustomView() {
        if (fullView == null) return;
        ((FrameLayout) getWindow().getDecorView()).removeView(fullView);
        fullView = null;
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_VISIBLE);
        setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
        if (fullCb != null) { fullCb.onCustomViewHidden(); fullCb = null; }
      }
      // position (carte des potes) : la page demande, Android confirme
      @Override public void onGeolocationPermissionsShowPrompt(String origin, android.webkit.GeolocationPermissions.Callback cb) {
        if (RunService.fine(MainActivity.this) || RunService.coarse(MainActivity.this)) { cb.invoke(origin, true, false); return; }
        if (geoCb != null) geoCb.invoke(geoOrigin, false, false);
        geoCb = cb; geoOrigin = origin;
        requestPermissions(LOC, 81);
      }
      // micro (vocaux, appels) et caméra (appels vidéo)
      @Override public void onPermissionRequest(final PermissionRequest r) {
        runOnUiThread(() -> {
          java.util.ArrayList<String> res = new java.util.ArrayList<>(), need = new java.util.ArrayList<>();
          for (String x : r.getResources()) {
            if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(x)) { res.add(x); if (!has(android.Manifest.permission.RECORD_AUDIO)) need.add(android.Manifest.permission.RECORD_AUDIO); }
            else if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(x)) { res.add(x); if (!has(android.Manifest.permission.CAMERA)) need.add(android.Manifest.permission.CAMERA); }
          }
          if (res.isEmpty()) { r.deny(); return; }
          if (need.isEmpty()) { r.grant(res.toArray(new String[0])); return; }
          if (micReq != null) micReq.deny();
          micReq = r;
          requestPermissions(need.toArray(new String[0]), 77);
        });
      }
      @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
        if (pickCb != null) pickCb.onReceiveValue(null);
        pickCb = cb;
        dropCapture();
        String acc = String.join(",", p.getAcceptTypes() == null ? new String[0] : p.getAcceptTypes()).toLowerCase();
        boolean img = acc.contains("image"), vid = acc.contains("video");
        try {
          if (p.isCaptureEnabled() && (img ^ vid) && !has(android.Manifest.permission.CAMERA)) {
            // la caméra n'est pas encore autorisée : on la demande, puis on ouvre l'appareil photo
            pendingVid = vid; requestPermissions(new String[]{ android.Manifest.permission.CAMERA }, 78);
          } else if (p.isCaptureEnabled() && (img ^ vid)) {
            // appareil photo / caméra directement
            Intent cap = new Intent(vid ? MediaStore.ACTION_VIDEO_CAPTURE : MediaStore.ACTION_IMAGE_CAPTURE);
            Uri out = newMedia(vid);
            if (out != null) { cap.putExtra(MediaStore.EXTRA_OUTPUT, out); cap.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION); captureUri = out; }
            if (vid) { cap.putExtra(MediaStore.EXTRA_DURATION_LIMIT, 120); cap.putExtra(MediaStore.EXTRA_SIZE_LIMIT, 78L * 1024 * 1024); }
            startActivityForResult(cap, PICK);
          } else if (img && vid) {
            Intent g = new Intent(Intent.ACTION_GET_CONTENT).setType("*/*").addCategory(Intent.CATEGORY_OPENABLE)
                .putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"image/*", "video/*"});
            startActivityForResult(Intent.createChooser(g, "Photo ou vidéo"), PICK);
          } else startActivityForResult(p.createIntent(), PICK);
        } catch (Exception e) {
          dropCapture();
          try { startActivityForResult(new Intent(Intent.ACTION_GET_CONTENT).setType(vid && !img ? "video/*" : "image/*").addCategory(Intent.CATEGORY_OPENABLE), PICK); }
          catch (Exception e2) { pickCb = null; return false; }
        }
        return true;
      }
    };
    web.setWebChromeClient(chrome);
    setContentView(web);
    Notif.feedAlarm(this);
    if (state == null || web.restoreState(state) == null) web.loadUrl("https://" + HOST + "/assets/index.html");
    openTab(getIntent(), 2500);
  }

  void checkUpdate() { if (web != null) Updater.check(this, web, true); }

  /** Notification touchée : on ouvre le bon onglet (ex. le tchat). */
  private void openTab(Intent i, long delay) {
    if (i != null && "android.intent.action.VIEW_PERMISSION_USAGE".equals(i.getAction()) && web != null) {   // depuis Santé Connect : « pourquoi ces données ? »
      i.setAction(Intent.ACTION_MAIN);
      web.postDelayed(() -> js("window.__hlPrivacy && window.__hlPrivacy()"), delay);
      return;
    }
    final String tab = i == null ? null : i.getStringExtra("tab");
    if (tab == null || tab.isEmpty() || web == null) return;
    i.removeExtra("tab");
    web.postDelayed(() -> js("window.__openTab && window.__openTab(" + org.json.JSONObject.quote(tab) + ")"), delay);
  }
  @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); openTab(i, 300); }

  @Override protected void onPause() { super.onPause(); LiveService.appVisible = false; RunService.probe(this, false); }

  /** Exécute du JS dans la page (depuis n'importe quel fil). */
  void js(String code) { final WebView w = web; if (w != null) w.post(() -> { if (w == web) w.evaluateJavascript(code, null); }); }
  private static final String[] LOC = { android.Manifest.permission.ACCESS_FINE_LOCATION, android.Manifest.permission.ACCESS_COARSE_LOCATION };
  private android.webkit.GeolocationPermissions.Callback geoCb = null; private String geoOrigin = null;
  /** Course GPS : demande la position précise, « pendant l'utilisation » seulement. */
  void runAsk() { if (RunService.fine(this)) runPermDone(); else requestPermissions(LOC, 80); }
  private void runPermDone() { js("window.__runPerm && window.__runPerm('" + (RunService.fine(this) ? "ok" : RunService.coarse(this) ? "approx" : shouldShowRequestPermissionRationale(LOC[0]) ? "no" : "never") + "')"); }
  private int healthTries = 0;
  /** Santé Connect : demande les autorisations (ou ouvre ses réglages si Android ne montre plus la fenêtre). */
  void healthAsk() {
    String st = Health.status(this);
    if ("unsupported".equals(st)) { js("window.__healthPerm && window.__healthPerm('unsupported')"); return; }
    if ("ok".equals(st) && healthTries > 0) { healthDone(); return; }
    healthTries++;
    java.util.ArrayList<String> p = new java.util.ArrayList<>(java.util.Arrays.asList(Health.PERMS));
    p.add(Health.BG);
    requestPermissions(p.toArray(new String[0]), 79);
  }
  private void healthDone() {
    String st = Health.status(this);
    js("window.__healthPerm && window.__healthPerm('" + st + "')");
    if (!"ok".equals(st)) return;
    Health.schedule(this);
    new Thread(() -> { String r = Health.sync(this); js("window.__healthSynced && window.__healthSynced(" + r + ")"); }).start();
  }
  /** À chaque ouverture (au plus toutes les 15 min) : envoie les pas du jour. */
  private void healthAuto() {
    android.content.SharedPreferences hp = Health.prefs(this);
    if (hp.getString("url", "").isEmpty() || System.currentTimeMillis() - hp.getLong("last", 0) < 15 * 60 * 1000L || !"ok".equals(Health.status(this))) return;
    hp.edit().putLong("last", System.currentTimeMillis()).apply();
    new Thread(() -> { String r = Health.sync(this); js("window.__healthSynced && window.__healthSynced(" + r + ")"); }).start();
  }

  @Override protected void onResume() {
    super.onResume();
    if (web == null) { LiveService.appVisible = true; goneAt = System.currentTimeMillis(); recreate(); return; }   // affichage tué pendant que l'appli était cachée
    healthAuto();
    LiveService.appVisible = true;
    Notif.clearAll(this);
    LiveService.sync(this);
    if (web != null) Updater.check(this, web, false);
  }

  private Uri captureUri;
  /** Crée la place de la photo / vidéo dans la galerie (dossier « On fait quoi »). */
  private Uri newMedia(boolean video) {
    try {
      ContentValues cv = new ContentValues();
      cv.put(MediaStore.MediaColumns.DISPLAY_NAME, "OnFaitQuoi_" + System.currentTimeMillis() + (video ? ".mp4" : ".jpg"));
      cv.put(MediaStore.MediaColumns.MIME_TYPE, video ? "video/mp4" : "image/jpeg");
      if (Build.VERSION.SDK_INT >= 29) cv.put(MediaStore.MediaColumns.RELATIVE_PATH, (video ? "Movies" : "Pictures") + "/On fait quoi");
      return getContentResolver().insert(video ? MediaStore.Video.Media.EXTERNAL_CONTENT_URI : MediaStore.Images.Media.EXTERNAL_CONTENT_URI, cv);
    } catch (Exception e) { return null; }
  }
  private void dropCapture() {
    if (captureUri != null) { try { getContentResolver().delete(captureUri, null, null); } catch (Exception ignored) {} captureUri = null; }
  }
  private long sizeOf(Uri u) {
    try (android.database.Cursor c = getContentResolver().query(u, new String[]{MediaStore.MediaColumns.SIZE}, null, null, null)) {
      if (c != null && c.moveToFirst()) return c.getLong(0);
    } catch (Exception ignored) {}
    try (java.io.InputStream in = getContentResolver().openInputStream(u)) { return in != null && in.read() >= 0 ? 1 : 0; } catch (Exception e) { return 0; }
  }

  @Override protected void onActivityResult(int req, int res, Intent data) {
    super.onActivityResult(req, res, data);
    if (req != PICK || pickCb == null) return;
    Uri[] out = null;
    if (res == RESULT_OK) {
      if (data != null && data.getData() != null) out = new Uri[]{ data.getData() };
      else if (data != null && data.getClipData() != null && data.getClipData().getItemCount() > 0) out = new Uri[]{ data.getClipData().getItemAt(0).getUri() };
      if ((out == null || (captureUri != null && out[0].equals(captureUri))) && captureUri != null && sizeOf(captureUri) > 0) { out = new Uri[]{ captureUri }; captureUri = null; }
    }
    if (out == null) out = WebChromeClient.FileChooserParams.parseResult(res, data);
    if (captureUri != null && (out == null || !out[0].equals(captureUri))) dropCapture();
    captureUri = null;
    pickCb.onReceiveValue(out); pickCb = null;
  }

  @Override public void onRequestPermissionsResult(int req, String[] perms, int[] res) {
    if (req == 77) {
      if (micReq != null) {
        java.util.ArrayList<String> ok = new java.util.ArrayList<>();
        for (String x : micReq.getResources()) {
          if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(x) && has(android.Manifest.permission.RECORD_AUDIO)) ok.add(x);
          if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(x) && has(android.Manifest.permission.CAMERA)) ok.add(x);
        }
        if (ok.isEmpty()) micReq.deny(); else micReq.grant(ok.toArray(new String[0]));
        micReq = null;
      }
      return;
    }
    if (req == 78) { startCapture(pendingVid); return; }
    if (req == 80) { runPermDone(); return; }
    if (req == 81) { if (geoCb != null) { geoCb.invoke(geoOrigin, RunService.fine(this) || RunService.coarse(this), false); geoCb = null; } return; }
    if (req == 79) {
      if (!"ok".equals(Health.status(this))) {   // refusé, ou Android ne montre plus la fenêtre : on ouvre les réglages Santé Connect
        js("window.__healthPerm && window.__healthPerm('need')");
        if (healthTries >= 2) try { startActivity(new Intent("android.health.connect.action.MANAGE_HEALTH_PERMISSIONS").putExtra(Intent.EXTRA_PACKAGE_NAME, getPackageName())); } catch (Exception ignored) {}
        return;
      }
      healthDone(); return;
    }
    if (web != null) web.evaluateJavascript("window.__notifChanged && window.__notifChanged()", null);
  }

  @Override protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); if (web != null) web.saveState(out); }

  @Override public void onBackPressed() {
    if (fullView != null) { chrome.onHideCustomView(); return; }
    if (web == null) { super.onBackPressed(); return; }
    web.evaluateJavascript("(window.__back && window.__back()) ? 'y' : 'n'", v -> {
      if (v == null || !v.contains("y")) MainActivity.super.onBackPressed();
    });
  }
}
