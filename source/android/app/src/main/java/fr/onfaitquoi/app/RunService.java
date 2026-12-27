package fr.onfaitquoi.app;

import android.Manifest;
import android.app.Activity;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.graphics.drawable.Icon;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.HandlerThread;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import org.json.JSONObject;
import java.io.BufferedReader;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStreamReader;
import java.io.RandomAccessFile;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Locale;

/**
 * 🏃 Course GPS : enregistre la position chaque seconde, écran éteint et téléphone en poche.
 * Démarre seulement quand la personne touche « Démarrer », s'arrête quand elle termine.
 * Chaque point est écrit tout de suite dans un fichier : si le téléphone coupe l'appli, rien n'est perdu.
 * Le tracé reste sur le téléphone. Le direct pour les potes n'est envoyé que si elle l'a activé.
 */
public class RunService extends Service implements LocationListener, SensorEventListener {
  static final String CH = "ofq-run";
  static final int ID = 4343;
  static volatile RunService live = null;
  private static final Object LOCK = new Object();

  private RunCalc calc;
  private LocationManager lm; private PowerManager.WakeLock wl; private HandlerThread th; private Handler h;
  private volatile double baro = Double.NaN; private volatile boolean paused = false, stopping = false;
  private int saidKm = 0; private boolean saidHalf = false, saidGoal = false;
  private double goal = 0; private boolean voice = true, liveOn = false; private String liveUrl = "", liveKey = "";
  private long liveAt = 0, noteAt = 0;
  private TextToSpeech tts; private boolean ttsOk = false; private String ttsWait = null; private AudioFocusRequest focus;

  /* ---------- fichier et réglages ---------- */
  static SharedPreferences prefs(Context c) { return c.getSharedPreferences("ofq-run", MODE_PRIVATE); }
  static File file(Context c) { File d = new File(c.getFilesDir(), "run"); if (!d.isDirectory()) d.mkdirs(); return new File(d, "cur.txt"); }
  private static void append(Context c, String s) {
    synchronized (LOCK) { try (FileOutputStream o = new FileOutputStream(file(c), true)) { o.write((s + "\n").getBytes(StandardCharsets.UTF_8)); } catch (Exception ignored) {} }
  }
  /** Les lignes complètes à partir d'une position dans le fichier (256 Ko max par appel). */
  static String read(Context c, long from) {
    synchronized (LOCK) {
      try (RandomAccessFile f = new RandomAccessFile(file(c), "r")) {
        long n = Math.min(f.length() - from, 262144); if (from < 0 || n <= 0) return "";
        byte[] b = new byte[(int) n]; f.seek(from); f.readFully(b);
        int e = b.length; while (e > 0 && b[e - 1] != '\n') e--;
        return new String(b, 0, e, StandardCharsets.UTF_8);
      } catch (Exception e) { return ""; }
    }
  }
  static boolean fine(Context c) { return c.checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED; }
  static boolean coarse(Context c) { return c.checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED; }
  static boolean gpsOn(Context c) { try { return ((LocationManager) c.getSystemService(LOCATION_SERVICE)).isProviderEnabled(LocationManager.GPS_PROVIDER); } catch (Exception e) { return false; } }

  /** Économie de batterie qui coupe ou ralentit le GPS écran éteint (dépend du téléphone). */
  static boolean eco(Context c) {
    try { PowerManager p = (PowerManager) c.getSystemService(POWER_SERVICE); if (!p.isPowerSaveMode()) return false; if (Build.VERSION.SDK_INT < 28) return true; int m = p.getLocationPowerSaveMode(); return m == 1 || m == 2 || m == 4; } catch (Exception e) { return false; }
  }
  static String status(Context c) {
    SharedPreferences p = prefs(c);
    try {
      JSONObject o = new JSONObject();
      boolean on = p.getBoolean("on", false);
      o.put("on", on).put("alive", live != null && !live.stopping).put("paused", p.getBoolean("paused", false)).put("id", p.getString("id", "")).put("start", p.getLong("start", 0)).put("bytes", file(c).length());
      o.put("perm", fine(c) ? "ok" : coarse(c) ? "approx" : "no").put("gps", gpsOn(c)).put("eco", eco(c));
      if (lastFix > 0) o.put("fix", new JSONObject().put("t", lastFix).put("lat", lastLat).put("lon", lastLon).put("acc", lastAcc));
      return o.toString();
    } catch (Exception e) { return "{}"; }
  }

  /** Démarre une nouvelle course, ou reprend celle qui est en cours. */
  static String begin(Context c, String conf) {
    if (!fine(c)) return coarse(c) ? "approx" : "perm";
    if (!gpsOn(c)) return "gps";
    SharedPreferences p = prefs(c); SharedPreferences.Editor e = p.edit();
    try {
      if (conf != null && !conf.isEmpty()) {
        if (p.getBoolean("on", false)) return "busy";
        JSONObject o = new JSONObject(conf);
        synchronized (LOCK) { file(c).delete(); }
        e.putBoolean("on", true).putBoolean("paused", false).putLong("start", System.currentTimeMillis()).putString("id", o.optString("id", "")).putString("conf", conf).commit();
      } else if (!p.getBoolean("on", false)) return "none";
      c.startForegroundService(new Intent(c, RunService.class));
      return "ok";
    } catch (Exception x) { if (conf != null && !conf.isEmpty()) p.edit().putBoolean("on", false).commit(); return "err:" + x.getClass().getSimpleName(); }
  }
  static void setPaused(Context c, boolean on) {
    SharedPreferences p = prefs(c); if (!p.getBoolean("on", false) || p.getBoolean("paused", false) == on) return;
    p.edit().putBoolean("paused", on).commit();
    String l = (on ? "P," : "R,") + System.currentTimeMillis(); append(c, l);
    RunService s = live; if (s != null && s.h != null) s.h.post(() -> { s.paused = on; s.calc.line(l); s.say(on ? "Course en pause" : "C'est reparti"); s.note(true); s.push(true); });
  }
  static void conf(Context c, String conf) { prefs(c).edit().putString("conf", conf).commit(); RunService s = live; if (s != null && s.h != null) s.h.post(s::loadConf); }
  static void end(Context c) {
    prefs(c).edit().putBoolean("on", false).putBoolean("paused", false).commit();
    RunService s = live; if (s != null) s.stopping = true;
    try { c.stopService(new Intent(c, RunService.class)); } catch (Exception ignored) {}
  }
  static void clear(Context c) { if (prefs(c).getBoolean("on", false)) return; synchronized (LOCK) { file(c).delete(); } }

  /* ---------- signal GPS avant le départ (écran « Prêt ») ---------- */
  static volatile long lastFix = 0; static volatile double lastLat, lastLon; static volatile float lastAcc;
  private static LocationListener probe = null;
  static void remember(Location l) { lastFix = System.currentTimeMillis(); lastLat = l.getLatitude(); lastLon = l.getLongitude(); lastAcc = l.hasAccuracy() ? l.getAccuracy() : 99; }
  static void probe(Activity a, boolean on) {
    try {
      LocationManager m = (LocationManager) a.getSystemService(LOCATION_SERVICE);
      if (on && probe == null && fine(a)) {
        probe = new Quiet() { @Override public void onLocationChanged(Location l) { remember(l); } };
        m.requestLocationUpdates(LocationManager.GPS_PROVIDER, 1000, 0, probe, Looper.getMainLooper());
        Location l = m.getLastKnownLocation(LocationManager.GPS_PROVIDER); if (l != null && lastFix == 0) { lastLat = l.getLatitude(); lastLon = l.getLongitude(); lastAcc = 999; lastFix = l.getTime(); }
      } else if (!on && probe != null) { m.removeUpdates(probe); probe = null; }
    } catch (Exception ignored) {}
  }
  abstract static class Quiet implements LocationListener {
    @Override public void onStatusChanged(String p, int s, Bundle b) {}
    @Override public void onProviderEnabled(String p) {}
    @Override public void onProviderDisabled(String p) {}
  }

  /* ---------- service ---------- */
  @Override public IBinder onBind(Intent i) { return null; }

  @Override public int onStartCommand(Intent it, int flags, int startId) {
    String act = it == null ? null : it.getAction();
    if ("pause".equals(act) || "resume".equals(act)) { if (live == this) setPaused(this, "pause".equals(act)); else if (!prefs(this).getBoolean("on", false)) { stopSelf(); return START_NOT_STICKY; } }
    if (live == this) return START_STICKY;
    if (!prefs(this).getBoolean("on", false)) { try { startFg("Course terminée", ""); } catch (Exception ignored) {} stopSelf(); return START_NOT_STICKY; }
    calc = new RunCalc();
    try { startFg("🏃 Course en cours", "Recherche du signal GPS…"); }
    catch (Exception e) { lost(); stopSelf(); return START_NOT_STICKY; }   // Android refuse la localisation en arrière-plan : la personne doit rouvrir l'appli
    live = this;
    loadConf(); replay();
    paused = prefs(this).getBoolean("paused", false);
    wl = ((PowerManager) getSystemService(POWER_SERVICE)).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "ofq:run"); wl.setReferenceCounted(false); wl.acquire(12 * 3600 * 1000L);
    th = new HandlerThread("ofq-run"); th.start(); h = new Handler(th.getLooper());
    lm = (LocationManager) getSystemService(LOCATION_SERVICE);
    try { lm.requestLocationUpdates(LocationManager.GPS_PROVIDER, 1000, 0, this, th.getLooper()); }
    catch (Exception e) { lost(); stopSelf(); return START_NOT_STICKY; }
    try { SensorManager sm = (SensorManager) getSystemService(SENSOR_SERVICE); Sensor b = sm.getDefaultSensor(Sensor.TYPE_PRESSURE); if (b != null) sm.registerListener(this, b, 1000000, h); } catch (Exception ignored) {}
    if (voice) initTts();
    h.postDelayed(tick, 1000);
    note(true);
    return START_STICKY;
  }
  @Override public void onDestroy() {
    stopping = true;
    try { if (lm != null) lm.removeUpdates(this); } catch (Exception ignored) {}
    try { ((SensorManager) getSystemService(SENSOR_SERVICE)).unregisterListener(this); } catch (Exception ignored) {}
    if (th != null) th.quitSafely();
    if (wl != null && wl.isHeld()) wl.release();
    if (tts != null) try { tts.shutdown(); } catch (Exception ignored) {}
    if (live == this) live = null;
    super.onDestroy();
  }
  private void loadConf() {
    try { JSONObject o = new JSONObject(prefs(this).getString("conf", "{}")); goal = o.optDouble("goal", 0) * 1000; voice = o.optBoolean("voice", true); liveUrl = o.optString("live", ""); liveKey = o.optString("key", ""); liveOn = liveUrl.startsWith("https://") && !liveKey.isEmpty(); } catch (Exception ignored) {}
    if (voice && h != null) initTts();
  }
  /** Reprise après une coupure : on relit le fichier. */
  private void replay() {
    synchronized (LOCK) {
      try (BufferedReader r = new BufferedReader(new InputStreamReader(new FileInputStream(file(this)), StandardCharsets.UTF_8))) { String l; while ((l = r.readLine()) != null) calc.line(l); } catch (Exception ignored) {}
    }
    saidKm = calc.splits.size(); saidHalf = goal > 0 && calc.dist >= goal / 2; saidGoal = goal > 0 && calc.dist >= goal;
  }
  private final Runnable tick = new Runnable() { @Override public void run() { if (stopping) return; note(false); push(false); h.postDelayed(this, 1000); } };

  @Override public void onLocationChanged(Location l) {
    if (stopping) return;
    remember(l);
    if (paused) return;
    String s = String.format(Locale.US, "%d,%.7f,%.7f,%s,%s,%s,%s", System.currentTimeMillis(), l.getLatitude(), l.getLongitude(),
        l.hasAccuracy() ? String.format(Locale.US, "%.1f", l.getAccuracy()) : "", l.hasAltitude() ? String.format(Locale.US, "%.1f", l.getAltitude()) : "",
        l.hasSpeed() ? String.format(Locale.US, "%.2f", l.getSpeed()) : "", Double.isNaN(baro) ? "" : String.format(Locale.US, "%.2f", baro));
    append(this, s); calc.line(s); talk();
  }
  @Override public void onStatusChanged(String p, int s, Bundle b) {}
  @Override public void onProviderEnabled(String p) {}
  @Override public void onProviderDisabled(String p) { say("Attention, le GPS est coupé"); }
  @Override public void onSensorChanged(SensorEvent e) { double v = SensorManager.getAltitude(SensorManager.PRESSURE_STANDARD_ATMOSPHERE, e.values[0]); baro = Double.isNaN(baro) ? v : baro + (v - baro) * .5; }
  @Override public void onAccuracyChanged(Sensor s, int a) {}

  /* ---------- la voix ---------- */
  static String spoken(double s) { int t = (int) Math.round(s), m = t / 60, x = t % 60; if (m >= 60) return (m / 60) + (m / 60 > 1 ? " heures " : " heure ") + (m % 60 > 0 ? m % 60 : ""); return (m > 0 ? m + (m > 1 ? " minutes " : " minute ") : "") + (x > 0 || m == 0 ? x + (m > 0 ? "" : " secondes") : ""); }
  private void talk() {
    int n = calc.splits.size();
    if (n > saidKm) {
      saidKm = n; String t = n + (n > 1 ? " kilomètres. " : " kilomètre. ") + "Dernier kilomètre, " + spoken(calc.splits.get(n - 1)[0]) + ".";
      if (n > 1) t += " Moyenne, " + spoken(calc.moving / calc.dist * 1000) + ".";
      t += " Temps, " + spoken(calc.moving) + "."; say(t);
    }
    if (goal > 0 && !saidHalf && calc.dist >= goal / 2) { saidHalf = true; say("Mi-parcours. Si tu fais un aller-retour, c'est le moment de faire demi-tour."); }
    if (goal > 0 && !saidGoal && calc.dist >= goal) { saidGoal = true; say("Objectif atteint, bravo !"); }
  }
  private void initTts() {
    if (tts != null) return;
    tts = new TextToSpeech(getApplicationContext(), st -> { ttsOk = st == TextToSpeech.SUCCESS; if (!ttsOk) return; try { tts.setLanguage(Locale.FRANCE); } catch (Exception ignored) {} if (ttsWait != null) { String w = ttsWait; ttsWait = null; say(w); } });
    final AudioManager am = (AudioManager) getSystemService(AUDIO_SERVICE);
    AudioAttributes at = new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ASSISTANCE_NAVIGATION_GUIDANCE).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build();
    try {
      tts.setAudioAttributes(at);
      focus = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK).setAudioAttributes(at).build();   // baisse la musique pendant la phrase
      tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
        @Override public void onStart(String id) {}
        @Override public void onDone(String id) { if (!tts.isSpeaking()) am.abandonAudioFocusRequest(focus); }
        @Override public void onError(String id) { am.abandonAudioFocusRequest(focus); }
      });
    } catch (Exception ignored) {}
  }
  private void say(String t) {
    if (!voice || stopping) return;
    if (tts == null) initTts();
    if (!ttsOk) { ttsWait = t; return; }
    try { ((AudioManager) getSystemService(AUDIO_SERVICE)).requestAudioFocus(focus); tts.speak(t, TextToSpeech.QUEUE_ADD, null, "run" + System.nanoTime()); } catch (Exception ignored) {}
  }

  /* ---------- notification ---------- */
  static String clock(double s) { int t = (int) s; return t >= 3600 ? String.format(Locale.US, "%d:%02d:%02d", t / 3600, t % 3600 / 60, t % 60) : String.format(Locale.US, "%d:%02d", t / 60, t % 60); }
  static String km(double m) { return String.format(Locale.FRANCE, "%.2f km", Math.floor(m / 10) / 100); }
  private void note(boolean now) {
    long t = System.currentTimeMillis(); if (!now && t - noteAt < 5000) return; noteAt = t;
    String title = paused ? "⏸ Course en pause" : "🏃 " + km(calc.dist);
    String txt = calc.t0 < 0 ? "Recherche du signal GPS…" : (paused ? km(calc.dist) + " · " : "") + clock(calc.moving) + (calc.dist > 100 ? " · " + clock(calc.moving / calc.dist * 1000) + " /km" : "") + (liveOn ? " · en direct pour le groupe" : "");
    try { ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).notify(ID, build(title, txt)); } catch (Exception ignored) {}
  }
  private Notification build(String title, String txt) {
    PendingIntent open = PendingIntent.getActivity(this, 2, new Intent(this, MainActivity.class).putExtra("tab", "run").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    PendingIntent pp = PendingIntent.getService(this, 3, new Intent(this, RunService.class).setAction(paused ? "resume" : "pause"), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    Notification.Builder b = new Notification.Builder(this, CH).setSmallIcon(R.drawable.ic_stat).setColor(0xFFC6F19D).setContentTitle(title).setContentText(txt).setContentIntent(open)
        .setOngoing(true).setOnlyAlertOnce(true).setShowWhen(false).setCategory(Notification.CATEGORY_WORKOUT).setVisibility(Notification.VISIBILITY_PUBLIC)
        .addAction(new Notification.Action.Builder(Icon.createWithResource(this, R.drawable.ic_stat), paused ? "Reprendre" : "Pause", pp).build());
    if (Build.VERSION.SDK_INT >= 31) b.setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE);
    return b.build();
  }
  private void startFg(String title, String txt) {
    NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
    NotificationChannel ch = new NotificationChannel(CH, "Course en cours", NotificationManager.IMPORTANCE_LOW); ch.setDescription("Distance et temps pendant que tu cours."); ch.setShowBadge(false); nm.createNotificationChannel(ch);
    if (Build.VERSION.SDK_INT >= 29) startForeground(ID, build(title, txt), ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION); else startForeground(ID, build(title, txt));
  }
  /** Android a coupé l'enregistrement et ne nous laisse pas le relancer seuls : on prévient. */
  private void lost() { try { Notif.show(this, ID + 1, "⚠️ Ta course est interrompue", "Ouvre l'appli pour continuer l'enregistrement. Ce qui est déjà fait est gardé."); } catch (Exception ignored) {} }

  /* ---------- direct pour les potes (seulement si activé avant de partir) ---------- */
  private void push(boolean now) {
    if (!liveOn || calc.t0 < 0 || Double.isNaN(calc.lastLat())) return;
    long t = System.currentTimeMillis(); if (!now && t - liveAt < 20000) return; liveAt = t;
    final String body;
    try { body = new JSONObject().put("lat", calc.lastLat()).put("lon", calc.lastLon()).put("acc", 10).put("until", t + 15 * 60000L).put("run", new JSONObject().put("km", Math.round(calc.dist) / 1000.0).put("s", Math.round(calc.moving)).put("p", paused ? 1 : 0)).toString(); } catch (Exception e) { return; }
    final String url = liveUrl, key = liveKey;
    new Thread(() -> {
      if (stopping) return;
      try {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection(); c.setConnectTimeout(10000); c.setReadTimeout(10000); c.setRequestMethod("POST"); c.setDoOutput(true);
        c.setRequestProperty("Content-Type", "application/json"); c.setRequestProperty("x-ofq-key", key); c.getOutputStream().write(body.getBytes(StandardCharsets.UTF_8)); c.getResponseCode(); c.disconnect();
      } catch (Exception ignored) {}
    }).start();
  }
}
