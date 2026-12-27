package fr.onfaitquoi.app;

import android.app.Activity;
import android.content.Context;
import android.content.SharedPreferences;
import android.webkit.WebView;
import org.json.JSONObject;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;

/**
 * Mise à jour automatique de l'appli : télécharge la dernière version de la page
 * depuis le site Netlify et la sert à la place de celle de l'APK.
 * Même adresse interne (appassets), donc les données (localStorage) sont gardées.
 * Hors ligne ou en cas d'erreur, on garde la version déjà installée.
 */
public class Updater {
  // adresses par défaut ; version.json peut les changer (champs "site" et "api") sans nouvel APK
  static volatile String BASE = "https://med0san.github.io/onfaitquoi/";
  static volatile String API = "https://onfaitquoi-app.netlify.app/api/";
  private static boolean loaded = false;
  static void load(Context c) {
    if (loaded) return; loaded = true;
    SharedPreferences p = prefs(c);
    BASE = p.getString("site", BASE); API = p.getString("api", API);
  }
  private static boolean okUrl(String u) { return u != null && u.startsWith("https://") && u.endsWith("/") && u.length() < 200; }
  private static long lastCheck = 0;
  private static volatile boolean running = false;

  private static SharedPreferences prefs(Context c) { return c.getSharedPreferences("ofq-update", Context.MODE_PRIVATE); }
  private static File file(Context c) { return new File(new File(c.getFilesDir(), "web"), "index.html"); }

  /** Numéro de la version de la page embarquée dans l'APK. */
  static int bundled(Context c) {
    try (InputStream in = c.getAssets().open("version.json")) { return new JSONObject(new String(read(in), StandardCharsets.UTF_8)).optInt("build", 0); }
    catch (Exception e) { return 0; }
  }

  /** Version téléchargée, si elle est plus récente que celle de l'APK. 0 sinon. */
  static int downloaded(Context c) {
    int b = prefs(c).getInt("build", 0);
    return b > bundled(c) && file(c).isFile() ? b : 0;
  }

  static int current(Context c) { return Math.max(bundled(c), downloaded(c)); }

  /** Ce que la WebView reçoit pour /assets/index.html. */
  static InputStream openIndex(Context c) throws Exception {
    if (downloaded(c) > 0) {
      try { return new FileInputStream(file(c)); } catch (Exception ignored) {}
    }
    return c.getAssets().open("index.html");
  }

  /** Vérifie en tâche de fond (au plus toutes les 20 min, sauf si force). */
  static void check(Activity a, WebView web, boolean force) {
    long now = System.currentTimeMillis();
    if (running || (!force && now - lastCheck < 20 * 60 * 1000L)) return;
    lastCheck = now; running = true;
    new Thread(() -> {
      String js = null;
      try {
        load(a);
        JSONObject v = new JSONObject(new String(get(BASE + "version.json?t=" + now, 64 * 1024), StandardCharsets.UTF_8));
        String ns = v.optString("site", ""), na = v.optString("api", "");
        if (okUrl(ns) || okUrl(na)) {
          SharedPreferences.Editor ed = prefs(a).edit();
          if (okUrl(ns) && !ns.equals(BASE)) { BASE = ns; ed.putString("site", ns); }
          if (okUrl(na) && !na.equals(API)) { API = na; ed.putString("api", na); }
          ed.apply();
        }
        int build = v.optInt("build", 0), apk = v.optInt("apk", 0);
        int have = current(a);
        if (build > have) {
          byte[] html = get(BASE + "?v=" + build, 8 * 1024 * 1024);
          String s = new String(html, StandardCharsets.UTF_8);
          // garde-fou : on n'installe que la page complète de la bonne version
          // (début et fin marqués) ; ce que l'hébergeur ajoute après la fin est retiré
          String end = "<!--ofq-end:" + build + "-->";
          int ei = s.lastIndexOf(end);
          if (html.length > 50000 && s.contains("<!--ofq-build:" + build + "-->") && ei > 0) {
            html = (s.substring(0, ei + end.length()) + "\n</body>\n</html>\n").getBytes(StandardCharsets.UTF_8);
            File dir = file(a).getParentFile(); if (!dir.isDirectory()) dir.mkdirs();
            File tmp = new File(dir, "index.tmp");
            try (FileOutputStream out = new FileOutputStream(tmp)) { out.write(html); out.getFD().sync(); }
            if (!tmp.renameTo(file(a))) throw new Exception("rename");
            prefs(a).edit().putInt("build", build).apply();
            js = "window.__ofqUpdate&&window.__ofqUpdate(" + build + ")";
          }
        } else if (force) js = "window.__ofqUpdate&&window.__ofqUpdate(0)";
        int code = nativeVersion(a);
        if (apk > code) {
          String apkUrl = JSONObject.quote(BASE + v.optString("apkFile", "OnFaitQuoi.apk"));
          js = (js == null ? "" : js + ";") + "window.__ofqApk&&window.__ofqApk(" + apk + "," + apkUrl + ")";
        }
      } catch (Exception e) {
        if (force) js = "window.__ofqUpdate&&window.__ofqUpdate(-1)";
      }
      running = false;
      final String fjs = js;
      if (fjs != null) a.runOnUiThread(() -> { try { web.evaluateJavascript(fjs, null); } catch (Exception ignored) {} });
    }).start();
  }

  static int nativeVersion(Context c) {
    try {
      android.content.pm.PackageInfo pi = c.getPackageManager().getPackageInfo(c.getPackageName(), 0);
      return android.os.Build.VERSION.SDK_INT >= 28 ? (int) pi.getLongVersionCode() : pi.versionCode;
    }
    catch (Exception e) { return 0; }
  }

  private static byte[] get(String url, int max) throws Exception {
    HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
    c.setConnectTimeout(10000); c.setReadTimeout(20000);
    c.setUseCaches(false);
    c.setRequestProperty("Cache-Control", "no-cache");
    try {
      if (c.getResponseCode() != 200) throw new Exception("HTTP " + c.getResponseCode());
      try (InputStream in = c.getInputStream()) {
        byte[] b = read(in);
        if (b.length > max) throw new Exception("trop gros");
        return b;
      }
    } finally { c.disconnect(); }
  }

  private static byte[] read(InputStream in) throws Exception {
    ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] buf = new byte[16384]; int n;
    while ((n = in.read(buf)) > 0) o.write(buf, 0, n);
    return o.toByteArray();
  }
}
