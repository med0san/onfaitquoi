package fr.onfaitquoi.app;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import org.json.JSONObject;
import java.util.Iterator;

/** Notifications locales, alarmes (rappels, fin du repos) et réglages partagés. */
public final class Notif {
  static final String CH = "ofq";
  static final int FEED_REQ = 9000;

  static SharedPreferences prefs(Context c) { return c.getSharedPreferences("ofq", Context.MODE_PRIVATE); }

  static boolean allowed(Context c) {
    if (Build.VERSION.SDK_INT >= 33 && c.checkSelfPermission("android.permission.POST_NOTIFICATIONS") != PackageManager.PERMISSION_GRANTED) return false;
    NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
    return nm == null || nm.areNotificationsEnabled();
  }

  static void channel(Context c) {
    NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
    if (nm != null && nm.getNotificationChannel(CH) == null) {
      NotificationChannel ch = new NotificationChannel(CH, "Séances et équipe", NotificationManager.IMPORTANCE_HIGH);
      ch.setDescription("Rappels, fin du repos, séances et records de l'équipe");
      ch.enableVibration(true);
      ch.setVibrationPattern(new long[]{0, 250, 120, 250});
      nm.createNotificationChannel(ch);
    }
  }

  static void show(Context c, int id, String title, String body) { show(c, id, title, body, ""); }
  static void show(Context c, int id, String title, String body, String tab) {
    if (!allowed(c)) return;
    channel(c);
    Intent open = new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
    if (tab != null && !tab.isEmpty()) open.putExtra("tab", tab);
    PendingIntent pi = PendingIntent.getActivity(c, id, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    Notification n = new Notification.Builder(c, CH)
        .setSmallIcon(R.drawable.ic_stat)
        .setColor(0xFFC6F19D)
        .setContentTitle(title)
        .setContentText(body)
        .setStyle(new Notification.BigTextStyle().bigText(body))
        .setAutoCancel(true)
        .setContentIntent(pi)
        .setCategory(Notification.CATEGORY_REMINDER)
        .build();
    NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
    if (nm != null) nm.notify(id, n);
  }

  /** Réglages envoyés par l'appli web (Ne pas déranger, mentions seulement…). */
  static org.json.JSONObject conf(Context c) {
    try { return new org.json.JSONObject(prefs(c).getString("conf", "{}")); } catch (Exception e) { return new org.json.JSONObject(); }
  }
  static boolean quietNow(org.json.JSONObject cf) {
    long now = System.currentTimeMillis();
    if (cf.optLong("dndUntil", 0) > now) return true;
    org.json.JSONArray q = cf.optJSONArray("quiet");
    if (q != null && q.length() == 2) {
      java.util.Calendar cal = java.util.Calendar.getInstance();
      int m = cal.get(java.util.Calendar.HOUR_OF_DAY) * 60 + cal.get(java.util.Calendar.MINUTE), a = q.optInt(0), b = q.optInt(1);
      if (a != b && (a < b ? (m >= a && m < b) : (m >= a || m < b))) return true;
    }
    return false;
  }

  /** Décide s'il faut notifier un message du canal, et comment. Les règles viennent du message lui-même
   *  (to, nx, mn, tt, tm, tab, nid, grp, imp) et des réglages de l'appli web (conf) : pas besoin de nouvel APK.
   *  Comme Discord : une seule notification par conversation, mise à jour sans resonner. */
  static void fromMessage(Context c, String msgId, org.json.JSONObject d) {
    SharedPreferences p = prefs(c);
    if (!p.getBoolean("on", false) || LiveService.appVisible) return;
    String n = d.optString("n", ""), owner = p.getString("owner", ""), me = p.getString("me", "");
    if (n.isEmpty() || d.optInt("ios", 0) == 1 || owner.equals(d.optString("from"))) return;
    String to = d.optString("to", "");
    if (!to.isEmpty() && !("," + to + ",").contains("," + me + ",")) return;
    String nx = d.optString("nx", "");
    if (!nx.isEmpty() && ("," + nx + ",").contains("," + me + ",")) return;
    boolean mentioned = false;
    org.json.JSONArray mn = d.optJSONArray("mn");
    if (mn != null) for (int i = 0; i < mn.length(); i++) { String x = mn.optString(i); if (x.equals(me) || x.equals("all")) mentioned = true; }
    String k = d.optString("k");
    boolean important = mentioned || "dm".equals(k) || d.optInt("imp", 0) == 1;
    org.json.JSONObject cf = conf(c);
    if (cf.optBoolean("off", false) || quietNow(cf)) return;                 // Ne pas déranger
    if (cf.optBoolean("only", false) && !important) return;                  // mentions et privés seulement
    if ("chat".equals(k) && cf.optBoolean("muteTeam", false) && !mentioned) return;
    String title = mentioned && !d.optString("tm").isEmpty() ? d.optString("tm")
        : !d.optString("tt").isEmpty() ? d.optString("tt")
        : "chat".equals(k) ? "💬 Tchat de l'équipe" : d.optBoolean("pr") ? "Nouveau record 🔥" : "On fait quoi ?";
    String grp = !d.optString("grp").isEmpty() ? d.optString("grp") : mentioned ? "ping" : "chat".equals(k) ? "team" : "dm".equals(k) ? "dm:" + d.optString("from") : "evt";
    int id = d.has("nid") ? d.optInt("nid") : 4900 + (grp.hashCode() & 0x3ff);
    showGrouped(c, id, grp, title, n, d.optString("tab", "chat".equals(k) || "dm".equals(k) ? "chat" : ""));
  }

  /** Une notification par conversation : les nouveaux messages s'ajoutent dedans, sans resonner. */
  static void showGrouped(Context c, int id, String grp, String title, String line, String tab) {
    if (!allowed(c)) return;
    channel(c);
    SharedPreferences p = prefs(c);
    org.json.JSONArray lines;
    try { lines = new org.json.JSONArray(p.getString("lines_" + grp, "[]")); } catch (Exception e) { lines = new org.json.JSONArray(); }
    lines.put(line);
    while (lines.length() > 7) lines.remove(0);
    int total = p.getInt("count_" + grp, 0) + 1;
    String ids = p.getString("nids", "");
    if (!("," + ids + ",").contains("," + id + ",")) ids = ids.isEmpty() ? String.valueOf(id) : ids + "," + id;
    p.edit().putString("lines_" + grp, lines.toString()).putInt("count_" + grp, total).putString("nids", ids).apply();
    Intent open = new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
    if (tab != null && !tab.isEmpty()) open.putExtra("tab", tab);
    PendingIntent pi = PendingIntent.getActivity(c, id, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    Intent del = new Intent(c, AlarmReceiver.class).setAction("fr.onfaitquoi.CLEAR").putExtra("grp", grp);
    PendingIntent dpi = PendingIntent.getBroadcast(c, 70000 + (id & 0xffff), del, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    Notification.InboxStyle st = new Notification.InboxStyle();
    for (int i = 0; i < lines.length(); i++) st.addLine(lines.optString(i));
    if (total > lines.length()) st.setSummaryText("+" + (total - lines.length()) + " autres");
    String head = total > 1 ? title + " · " + total + " messages" : title;
    st.setBigContentTitle(head);
    Notification n = new Notification.Builder(c, CH)
        .setSmallIcon(R.drawable.ic_stat).setColor(0xFFC6F19D)
        .setContentTitle(head).setContentText(line).setStyle(st)
        .setNumber(total).setOnlyAlertOnce(true).setAutoCancel(true)
        .setContentIntent(pi).setDeleteIntent(dpi).setWhen(System.currentTimeMillis()).setShowWhen(true)
        .setCategory(Notification.CATEGORY_MESSAGE).build();
    NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
    if (nm != null) nm.notify(id, n);
  }
  static void clearGroup(Context c, String grp) { prefs(c).edit().remove("lines_" + grp).remove("count_" + grp).apply(); }
  /** L'appli est ouverte : on retire les notifications de messages et on remet les compteurs à zéro. */
  static void clearAll(Context c) {
    SharedPreferences p = prefs(c);
    NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
    for (String s : p.getString("nids", "").split(",")) { try { if (nm != null && !s.isEmpty()) nm.cancel(Integer.parseInt(s)); } catch (Exception ignored) {} }
    SharedPreferences.Editor e = p.edit().putString("nids", "");
    for (String key : p.getAll().keySet()) if (key.startsWith("lines_") || key.startsWith("count_")) e.remove(key);
    e.apply();
  }

  static PendingIntent alarmIntent(Context c, int id, String title, String body) {
    Intent i = new Intent(c, AlarmReceiver.class).setAction("fr.onfaitquoi.ALARM." + id)
        .putExtra("id", id).putExtra("title", title).putExtra("body", body);
    return PendingIntent.getBroadcast(c, id, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
  }

  static void schedule(Context c, int id, long at, String title, String body, boolean store) {
    AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
    if (am == null) return;
    PendingIntent pi = alarmIntent(c, id, title, body);
    if (Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
    else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
    if (store) {
      try {
        SharedPreferences p = prefs(c);
        JSONObject all = new JSONObject(p.getString("alarms", "{}"));
        all.put(String.valueOf(id), new JSONObject().put("at", at).put("title", title).put("body", body));
        p.edit().putString("alarms", all.toString()).apply();
      } catch (Exception ignored) {}
    }
  }

  static void cancel(Context c, int id) {
    AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
    if (am != null) am.cancel(alarmIntent(c, id, "", ""));
    forget(c, id);
  }

  static void forget(Context c, int id) {
    try {
      SharedPreferences p = prefs(c);
      JSONObject all = new JSONObject(p.getString("alarms", "{}"));
      all.remove(String.valueOf(id));
      p.edit().putString("alarms", all.toString()).apply();
    } catch (Exception ignored) {}
  }

  /** Après un redémarrage du téléphone : on remet les alarmes encore à venir. */
  static void restore(Context c) {
    try {
      JSONObject all = new JSONObject(prefs(c).getString("alarms", "{}"));
      long now = System.currentTimeMillis();
      for (Iterator<String> it = all.keys(); it.hasNext(); ) {
        String k = it.next(); JSONObject a = all.getJSONObject(k);
        if (a.getLong("at") > now) schedule(c, Integer.parseInt(k), a.getLong("at"), a.getString("title"), a.getString("body"), false);
      }
    } catch (Exception ignored) {}
    feedAlarm(c);
  }

  /** Toutes les ~2 min : on regarde le canal de l'équipe (tchat, séances, records).
   *  Alarme exacte enchaînée ; en veille profonde, Android l'espace tout seul (~9 min). */
  static void feedAlarm(Context c) { feedAlarm(c, 5 * 60000L); }   // filet de sécurité (le direct passe par LiveService)
  static void feedAlarm(Context c, long in) {
    AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
    if (am == null) return;
    Intent i = new Intent(c, AlarmReceiver.class).setAction("fr.onfaitquoi.FEED");
    PendingIntent pi = PendingIntent.getBroadcast(c, FEED_REQ, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    long at = System.currentTimeMillis() + in;
    try {
      if (Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
      else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
    } catch (Exception e) {
      am.setInexactRepeating(AlarmManager.RTC_WAKEUP, at, AlarmManager.INTERVAL_FIFTEEN_MINUTES, pi);
    }
  }
}
