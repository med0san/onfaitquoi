package fr.onfaitquoi.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

/**
 * Connexion permanente au canal du groupe : chaque message (tchat, séance, record)
 * arrive à la seconde et déclenche la notification tout de suite.
 * Android exige une petite notification « en direct » discrète tant que ça tourne.
 */
public class LiveService extends Service {
  static final String CH_LIVE = "ofq-live";
  static final int ID_LIVE = 4242;
  static volatile boolean appVisible = false;
  private volatile boolean running = false;
  private volatile HttpURLConnection conn;
  private Thread worker;

  static void sync(Context c) {
    SharedPreferences p = Notif.prefs(c);
    boolean want = p.getBoolean("on", false) && !p.getString("topic", "").isEmpty() && p.getBoolean("live", true);
    Intent i = new Intent(c, LiveService.class);
    try {
      if (want) { if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i); else c.startService(i); }
      else c.stopService(i);
    } catch (Exception ignored) {}   // démarrage refusé (arrière-plan) : l'alarme de secours prend le relais
  }

  @Override public IBinder onBind(Intent i) { return null; }

  @Override public int onStartCommand(Intent intent, int flags, int startId) {
    NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
    if (nm != null && nm.getNotificationChannel(CH_LIVE) == null) {
      NotificationChannel ch = new NotificationChannel(CH_LIVE, "Connexion au groupe", NotificationManager.IMPORTANCE_MIN);
      ch.setDescription("Garde le tchat en direct. Tu peux masquer cette catégorie : les messages arriveront quand même.");
      ch.setShowBadge(false);
      nm.createNotificationChannel(ch);
    }
    Intent open = new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
    PendingIntent pi = PendingIntent.getActivity(this, 1, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    Notification n = new Notification.Builder(this, CH_LIVE).setSmallIcon(R.drawable.ic_stat).setColor(0xFFC6F19D)
        .setContentTitle("Tchat en direct").setContentText("Tu reçois les messages du groupe à l'instant.")
        .setContentIntent(pi).setOngoing(true).setShowWhen(false).build();
    try {
      if (Build.VERSION.SDK_INT >= 34) startForeground(ID_LIVE, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
      else startForeground(ID_LIVE, n);
    } catch (Exception e) { stopSelf(); return START_NOT_STICKY; }
    if (!running) { running = true; worker = new Thread(this::loop, "ofq-live"); worker.start(); }
    return START_STICKY;
  }

  @Override public void onDestroy() {
    running = false;
    try { if (conn != null) conn.disconnect(); } catch (Exception ignored) {}
    super.onDestroy();
  }

  private void loop() {
    long wait = 2000;
    while (running) {
      SharedPreferences p = Notif.prefs(this);
      String topic = p.getString("topic", "");
      if (topic.isEmpty() || !p.getBoolean("on", false)) { stopSelf(); return; }
      try {
        String since = p.getString("since", "10m");
        HttpURLConnection c = (HttpURLConnection) new URL("https://ntfy.sh/" + topic + "/json?since=" + URLEncoder.encode(since, "UTF-8")).openConnection();
        conn = c;
        c.setConnectTimeout(15000); c.setReadTimeout(120000);   // ntfy envoie un « keepalive » toutes les ~45 s
        c.setRequestProperty("Accept", "application/x-ndjson");
        try (BufferedReader r = new BufferedReader(new InputStreamReader(c.getInputStream(), StandardCharsets.UTF_8))) {
          wait = 2000;
          String line;
          while (running && (line = r.readLine()) != null) {
            if (line.trim().isEmpty()) continue;
            JSONObject m = new JSONObject(line);
            if (!"message".equals(m.optString("event"))) continue;
            handle(m);
          }
        } finally { c.disconnect(); }
      } catch (Exception e) {
        // réseau coupé, téléphone en veille… on réessaie de plus en plus tard (max 1 min)
      }
      if (!running) return;
      try { Thread.sleep(wait); } catch (InterruptedException ie) { return; }
      wait = Math.min(60000, wait * 2);
    }
  }

  private void handle(JSONObject m) {
    SharedPreferences p = Notif.prefs(this);
    String id = m.optString("id", "");
    if (!id.isEmpty()) p.edit().putString("since", id).apply();
    if (!Feed.firstTime(p, id)) return;          // déjà montré (par l'alarme de secours)
    JSONObject d;
    try { d = new JSONObject(m.optString("message")); } catch (Exception e) { return; }
    Notif.fromMessage(this, id, d);
  }
}
