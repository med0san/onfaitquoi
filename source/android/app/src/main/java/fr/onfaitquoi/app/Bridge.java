package fr.onfaitquoi.app;

import android.app.Activity;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.MediaStore;
import android.speech.tts.TextToSpeech;
import android.webkit.JavascriptInterface;
import org.json.JSONArray;
import java.io.OutputStream;
import java.util.Locale;

/** Ce que la page web peut demander au téléphone (window.OFQ). */
public class Bridge {
  private final Activity a;
  private TextToSpeech tts;
  private boolean ttsReady = false;
  private String pending = null;
  Bridge(Activity a) { this.a = a; }

  /** Mise à jour : versions et vérification à la demande. */
  @JavascriptInterface public int webBuild() { return Updater.current(a); }
  @JavascriptInterface public int nativeVersion() { return Updater.nativeVersion(a); }
  @JavascriptInterface public void checkUpdate() {
    a.runOnUiThread(() -> { if (a instanceof MainActivity) ((MainActivity) a).checkUpdate(); });
  }

  /** Met à jour le widget d'écran d'accueil. */
  @JavascriptInterface public void setWidget(String json) {
    try { a.getSharedPreferences("ofq-widget", android.content.Context.MODE_PRIVATE).edit().putString("w", json == null ? "{}" : json).apply(); Widget.refresh(a); } catch (Exception e) {}
  }

  /** Ouvre une autre appli installée (ex. Fitness Park pour le QR d'entrée). */
  @JavascriptInterface public boolean openApp(String pkg) {
    try {
      android.content.pm.PackageManager pm = a.getPackageManager();
      android.content.Intent i = pm.getLaunchIntentForPackage(pkg);
      if (i == null) {   // autre version de l'appli : on la cherche par son nom
        android.content.Intent q = new android.content.Intent(android.content.Intent.ACTION_MAIN).addCategory(android.content.Intent.CATEGORY_LAUNCHER);
        for (android.content.pm.ResolveInfo r : pm.queryIntentActivities(q, 0)) {
          String label = String.valueOf(r.loadLabel(pm)).toLowerCase();
          String p2 = r.activityInfo.packageName.toLowerCase();
          if (label.contains("fitness park") || label.contains("fitnesspark") || p2.contains("fitnesspark")) { i = pm.getLaunchIntentForPackage(r.activityInfo.packageName); if (i != null) break; }
        }
      }
      if (i == null) return false;
      i.addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK);
      a.startActivity(i); return true;
    } catch (Exception e) { return false; }
  }

  /** Coach vocal : la synthèse vocale du téléphone, en français. */
  @JavascriptInterface public void speak(String text) {
    a.runOnUiThread(() -> {
      if (tts == null) {
        pending = text;
        tts = new TextToSpeech(a.getApplicationContext(), st -> {
          ttsReady = st == TextToSpeech.SUCCESS;
          if (ttsReady) { tts.setLanguage(Locale.FRANCE); if (pending != null) tts.speak(pending, TextToSpeech.QUEUE_FLUSH, null, "ofq"); pending = null; }
        });
      } else if (ttsReady) tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "ofq");
    });
  }

  /** Rapport de la semaine : enregistre l'image dans la galerie et ouvre le partage (WhatsApp, etc.). */
  @JavascriptInterface public void shareImage(String dataUrl) {
    a.runOnUiThread(() -> {
      try {
        byte[] bytes = android.util.Base64.decode(dataUrl.substring(dataUrl.indexOf(',') + 1), android.util.Base64.DEFAULT);
        ContentValues v = new ContentValues();
        v.put(MediaStore.Images.Media.DISPLAY_NAME, "onfaitquoi-" + System.currentTimeMillis() + ".jpg");
        v.put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg");
        if (Build.VERSION.SDK_INT >= 29) v.put(MediaStore.Images.Media.RELATIVE_PATH, "Pictures/OnFaitQuoi");
        Uri uri = a.getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
        if (uri == null) throw new Exception("no uri");
        try (OutputStream o = a.getContentResolver().openOutputStream(uri)) { o.write(bytes); }
        Intent s = new Intent(Intent.ACTION_SEND).setType("image/jpeg").putExtra(Intent.EXTRA_STREAM, uri).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        a.startActivity(Intent.createChooser(s, "Envoyer le rapport"));
      } catch (Exception e) {
        android.widget.Toast.makeText(a, "Impossible d'enregistrer l'image", android.widget.Toast.LENGTH_SHORT).show();
      }
    });
  }

  @JavascriptInterface public String platform() { return "android"; }
  @JavascriptInterface public boolean hasPermission() { return Notif.allowed(a); }
  @JavascriptInterface public void requestPermission() {
    Notif.channel(a);
    if (Build.VERSION.SDK_INT >= 33) a.runOnUiThread(() -> a.requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 7));
  }
  @JavascriptInterface public void notify(String title, String body) { Notif.show(a, (int) (System.currentTimeMillis() & 0xffff) + 20000, title, body); }
  @JavascriptInterface public void schedule(int id, double at, String title, String body) { Notif.schedule(a, id, (long) at, title, body, true); }
  @JavascriptInterface public void cancel(int id) { Notif.cancel(a, id); }
  /** Optimisation de batterie : sans dérogation, Android peut couper la connexion en veille. */
  @JavascriptInterface public boolean batteryOk() {
    try { android.os.PowerManager pm = (android.os.PowerManager) a.getSystemService(android.content.Context.POWER_SERVICE); return pm == null || pm.isIgnoringBatteryOptimizations(a.getPackageName()); }
    catch (Exception e) { return true; }
  }
  @JavascriptInterface public void askBattery() {
    a.runOnUiThread(() -> {
      try { a.startActivity(new android.content.Intent(android.provider.Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, android.net.Uri.parse("package:" + a.getPackageName()))); }
      catch (Exception e) { try { a.startActivity(new android.content.Intent(android.provider.Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)); } catch (Exception ignored) {} }
    });
  }
  /** Réglages de notification (Ne pas déranger, mentions seulement…) : JSON libre, lu par Notif. */
  @JavascriptInterface public void setConf(String json) { Notif.prefs(a).edit().putString("conf", json == null ? "{}" : json).apply(); }
  /** Retire les notifications de messages (quand on lit le tchat). */
  @JavascriptInterface public void clearNotifs() { Notif.clearAll(a); }
  @JavascriptInterface public boolean liveOn() { return Notif.prefs(a).getBoolean("on", false); }

  @JavascriptInterface public void setPushKey(String group, String mid, String key) {
    Notif.prefs(a).edit().putString("pgroup", group == null ? "" : group).putString("pmid", mid == null ? "" : mid).putString("pkey", key == null ? "" : key).apply();
  }
  @JavascriptInterface public void setFeed(String topic, String owner, String me, String subs, String ios, int on) {
    Notif.prefs(a).edit().putString("topic", topic).putString("owner", owner).putString("me", me)
        .putString("subs", subs).putString("ios", ios).putBoolean("on", on == 1).apply();
    Notif.feedAlarm(a);
    LiveService.sync(a);
  }
  @JavascriptInterface public void webpush(String endpoints) {
    new Thread(() -> {
      try { JSONArray e = new JSONArray(endpoints); for (int i = 0; i < e.length(); i++) WebPush.send(e.getString(i)); } catch (Exception ignored) {}
    }).start();
  }

  /** Nouvelle appli Android en une touche. */
  @JavascriptInterface public String installApk(String url) { return ApkInstall.start(a, url); }

  /* ---------- ❤️ Santé Connect, directement dans l'appli ---------- */
  @JavascriptInterface public String healthStatus() { return Health.status(a); }
  @JavascriptInterface public String healthInfo() {
    android.content.SharedPreferences p = Health.prefs(a);
    return "{\"status\":\"" + Health.status(a) + "\",\"url\":" + (p.getString("url", "").isEmpty() ? "false" : "true") + ",\"last\":" + p.getLong("last", 0) + ",\"code\":" + p.getInt("code", 0) + ",\"bg\":" + (Build.VERSION.SDK_INT >= 34 && Health.granted(a, Health.BG)) + "}";
  }
  /** Retient le lien perso, demande les autorisations, puis synchronise. */
  @JavascriptInterface public void healthConnect(String url) {
    Health.prefs(a).edit().putString("url", url == null ? "" : url).apply();
    a.runOnUiThread(() -> {
      if (a instanceof MainActivity) ((MainActivity) a).healthAsk();
    });
  }
  @JavascriptInterface public void healthSync() {
    new Thread(() -> { String r = Health.sync(a); if (a instanceof MainActivity) ((MainActivity) a).js("window.__healthSynced && window.__healthSynced(" + r + ")"); }).start();
  }
  @JavascriptInterface public void healthSettings() {
    a.runOnUiThread(() -> {
      try { a.startActivity(new Intent("android.health.connect.action.MANAGE_HEALTH_PERMISSIONS").putExtra(Intent.EXTRA_PACKAGE_NAME, a.getPackageName())); }
      catch (Exception e) { try { a.startActivity(new Intent("android.health.connect.action.HEALTH_HOME_SETTINGS")); } catch (Exception ignored) {} }
    });
  }
  @JavascriptInterface public void healthStop() {
    Health.prefs(a).edit().remove("url").apply();
    try { a.getSystemService(android.app.job.JobScheduler.class).cancel(4242); } catch (Throwable ignored) {}
  }

  /* ---------- 🏃 Course GPS (v23) ---------- */
  @JavascriptInterface public String runStatus() { return RunService.status(a); }
  @JavascriptInterface public void runPerm() { a.runOnUiThread(() -> { if (a instanceof MainActivity) ((MainActivity) a).runAsk(); }); }
  @JavascriptInterface public String runStart(String conf) { return RunService.begin(a, conf); }
  @JavascriptInterface public void runPause(boolean on) { RunService.setPaused(a, on); }
  @JavascriptInterface public void runConf(String conf) { RunService.conf(a, conf); }
  @JavascriptInterface public String runRead(double from) { return RunService.read(a, (long) from); }
  @JavascriptInterface public void runStop() { RunService.end(a); }
  @JavascriptInterface public void runClear() { RunService.clear(a); }
  @JavascriptInterface public void runProbe(boolean on) { a.runOnUiThread(() -> RunService.probe(a, on)); }
  @JavascriptInterface public void runGps() { a.runOnUiThread(() -> { try { a.startActivity(new Intent(android.provider.Settings.ACTION_LOCATION_SOURCE_SETTINGS)); } catch (Exception ignored) {} }); }
  @JavascriptInterface public void appSettings() { a.runOnUiThread(() -> { try { a.startActivity(new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + a.getPackageName()))); } catch (Exception ignored) {} }); }
  /** Partage un fichier texte (ex. un tracé GPX) : enregistré dans Téléchargements, puis menu de partage. */
  @JavascriptInterface public boolean shareFile(String name, String mime, String text) {
    if (Build.VERSION.SDK_INT < 29) return false;
    try {
      ContentValues v = new ContentValues(); v.put(MediaStore.MediaColumns.DISPLAY_NAME, name); v.put(MediaStore.MediaColumns.MIME_TYPE, mime); v.put(MediaStore.MediaColumns.RELATIVE_PATH, "Download/On fait quoi");
      Uri u = a.getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v); if (u == null) return false;
      try (OutputStream o = a.getContentResolver().openOutputStream(u)) { o.write(text.getBytes(java.nio.charset.StandardCharsets.UTF_8)); }
      a.runOnUiThread(() -> { try { a.startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType(mime).putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION), "Envoyer le tracé")); } catch (Exception ignored) {} });
      return true;
    } catch (Exception e) { return false; }
  }
}
