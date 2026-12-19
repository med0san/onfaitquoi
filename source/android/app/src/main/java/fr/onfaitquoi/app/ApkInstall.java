package fr.onfaitquoi.app;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInstaller;
import android.net.Uri;
import android.os.Build;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/** Nouvelle version de l'appli Android : téléchargée et installée par-dessus, en une touche (rien n'est perdu). */
public class ApkInstall extends BroadcastReceiver {
  static volatile boolean busy = false;

  /** « perm » s'il faut d'abord autoriser l'installation, « start » si c'est parti, « busy », « bad ». */
  static String start(Activity a, String url) {
    if (url == null || !url.startsWith("https://med0san.github.io/onfaitquoi/") || !url.endsWith(".apk")) return "bad";
    if (busy) return "busy";
    if (Build.VERSION.SDK_INT >= 26 && !a.getPackageManager().canRequestPackageInstalls()) {
      a.runOnUiThread(() -> { try { a.startActivity(new Intent(android.provider.Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + a.getPackageName()))); } catch (Exception ignored) {} });
      return "perm";
    }
    busy = true;
    new Thread(() -> {
      String res = "ok";
      try {
        HttpURLConnection h = (HttpURLConnection) new URL(url + "?t=" + System.currentTimeMillis()).openConnection();
        h.setConnectTimeout(15000); h.setReadTimeout(60000); h.setUseCaches(false);
        if (h.getResponseCode() != 200) throw new Exception("http " + h.getResponseCode());
        PackageInstaller pi = a.getPackageManager().getPackageInstaller();
        PackageInstaller.SessionParams sp = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        sp.setAppPackageName(a.getPackageName());
        if (Build.VERSION.SDK_INT >= 31) sp.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED);
        int id = pi.createSession(sp);
        try (PackageInstaller.Session s = pi.openSession(id)) {
          long total = 0;
          try (InputStream in = h.getInputStream(); OutputStream out = s.openWrite("ofq.apk", 0, -1)) {
            byte[] buf = new byte[65536]; int n;
            while ((n = in.read(buf)) > 0) { out.write(buf, 0, n); total += n; }
            s.fsync(out);
          }
          if (total < 50000) throw new Exception("fichier trop petit");
          Intent cb = new Intent(a, ApkInstall.class).setPackage(a.getPackageName());
          int fl = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
          s.commit(PendingIntent.getBroadcast(a, 4343, cb, fl).getIntentSender());
        }
      } catch (Exception e) { res = "err:" + e.getMessage(); busy = false; }
      if (a instanceof MainActivity) ((MainActivity) a).js("window.__apkInstall && window.__apkInstall(" + org.json.JSONObject.quote(res) + ")");
    }).start();
    return "start";
  }

  /** Réponse du système : on montre la fenêtre « Mettre à jour » si Android la demande. */
  @Override public void onReceive(Context c, Intent i) {
    int st = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
    if (st == PackageInstaller.STATUS_PENDING_USER_ACTION) {
      Intent confirm = Build.VERSION.SDK_INT >= 33 ? i.getParcelableExtra(Intent.EXTRA_INTENT, Intent.class) : i.getParcelableExtra(Intent.EXTRA_INTENT);
      if (confirm != null) { confirm.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); try { c.startActivity(confirm); } catch (Exception ignored) {} }
      return;
    }
    busy = false;
    if (st != PackageInstaller.STATUS_SUCCESS) {
      String m = i.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE);
      android.widget.Toast.makeText(c, "Installation annulée" + (m != null && st != PackageInstaller.STATUS_FAILURE_ABORTED ? " : " + m : ""), android.widget.Toast.LENGTH_LONG).show();
    }
  }
}
