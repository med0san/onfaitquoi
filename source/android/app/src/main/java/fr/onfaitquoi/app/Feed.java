package fr.onfaitquoi.app;

import android.content.Context;
import android.content.SharedPreferences;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

/** Lecture du canal de l'équipe en arrière-plan, et relais des rappels vers les iPhone. */
public final class Feed {
  static String get(String u) throws Exception {
    HttpURLConnection c = (HttpURLConnection) new URL(u).openConnection();
    c.setConnectTimeout(6000); c.setReadTimeout(6000);
    try (BufferedReader r = new BufferedReader(new InputStreamReader(c.getInputStream(), StandardCharsets.UTF_8))) {
      StringBuilder sb = new StringBuilder(); String l; while ((l = r.readLine()) != null) sb.append(l).append('\n'); return sb.toString();
    } finally { c.disconnect(); }
  }
  static void post(String topic, JSONObject msg) throws Exception {
    HttpURLConnection c = (HttpURLConnection) new URL("https://ntfy.sh/").openConnection();
    c.setConnectTimeout(6000); c.setReadTimeout(6000); c.setRequestMethod("POST"); c.setDoOutput(true);
    byte[] b = new JSONObject().put("topic", topic).put("message", msg.toString()).toString().getBytes(StandardCharsets.UTF_8);
    try (OutputStream o = c.getOutputStream()) { o.write(b); }
    c.getResponseCode(); c.disconnect();
  }

  /** Vrai la première fois qu'on voit ce message (pour ne pas notifier deux fois). */
  static synchronized boolean firstTime(SharedPreferences p, String id) {
    if (id == null || id.isEmpty()) return true;
    String seen = p.getString("seenIds", "");
    if (seen.contains("|" + id + "|")) return false;
    String nx = (seen.isEmpty() ? "|" : seen) + id + "|";
    if (nx.length() > 1500) nx = nx.substring(nx.indexOf('|', nx.length() - 1200));
    p.edit().putString("seenIds", nx).apply();
    return true;
  }

  static void poll(Context ctx) {
    SharedPreferences p = Notif.prefs(ctx);
    String topic = p.getString("topic", ""), owner = p.getString("owner", ""), me = p.getString("me", "");
    if (topic.isEmpty()) return;
    boolean on = p.getBoolean("on", false);
    String since = p.getString("since", "1h");
    try {
      String body = get("https://ntfy.sh/" + topic + "/json?poll=1&since=" + URLEncoder.encode(since, "UTF-8"));
      String last = null; int shown = 0;
      for (String line : body.split("\n")) {
        if (line.trim().isEmpty()) continue;
        JSONObject m = new JSONObject(line);
        if (!"message".equals(m.optString("event"))) continue;
        last = m.optString("id", last);
        if (!firstTime(p, last)) continue;
        JSONObject d;
        try { d = new JSONObject(m.optString("message")); } catch (Exception e) { continue; }
        if (shown < 3 && !d.optString("n", "").isEmpty()) { Notif.fromMessage(ctx, last, d); shown++; }
      }
      if (last != null) p.edit().putString("since", last).apply();
    } catch (Exception ignored) {}
    relayReminders(ctx, p, topic, owner);
  }

  /** Demande à notre serveur de réveiller les iPhone du groupe (notifications). */
  static void wakeServer(String group, String mid, String key) {
    try {
      HttpURLConnection c = (HttpURLConnection) new URL(Updater.API + "push/" + URLEncoder.encode(group, "UTF-8") + "/" + URLEncoder.encode(mid, "UTF-8")).openConnection();
      c.setConnectTimeout(8000); c.setReadTimeout(8000); c.setRequestMethod("POST"); c.setRequestProperty("x-ofq-key", key); c.setDoOutput(true);
      try (OutputStream o = c.getOutputStream()) { o.write(new byte[0]); }
      c.getResponseCode(); c.disconnect();
    } catch (Exception ignored) {}
  }

  /** Les iPhone ne peuvent pas programmer de rappel : un téléphone Android le publie pour eux. */
  static void relayReminders(Context ctx, SharedPreferences p, String topic, String owner) {
    Updater.load(ctx);
    try {
      JSONArray subs = new JSONArray(p.getString("subs", "[]")), ios = new JSONArray(p.getString("ios", "[]"));
      if (subs.length() == 0) return;
      long now = System.currentTimeMillis();
      for (int i = 0; i < ios.length(); i++) {
        JSONObject r = ios.getJSONObject(i);
        long at = r.getLong("at"); String d = r.getString("d");
        if (now < at || now > at + 3 * 3600000L || p.getBoolean("rem" + d, false)) continue;
        String recent = get("https://ntfy.sh/" + topic + "/json?poll=1&since=4h");
        boolean done = recent.contains("\\\"k\\\":\\\"remind\\\"") && recent.contains("\\\"d\\\":\\\"" + d + "\\\"");
        if (!done) {
          post(topic, new JSONObject().put("k", "remind").put("d", d).put("n", r.getString("n")).put("ios", 1).put("from", owner).put("at", now));
          String g = p.getString("pgroup", ""), mid = p.getString("pmid", ""), wk = p.getString("pkey", "");
          if (!g.isEmpty() && !mid.isEmpty() && wk.length() >= 20) wakeServer(g, mid, wk);
          else for (int k = 0; k < subs.length(); k++) WebPush.send(subs.getJSONObject(k).getString("endpoint"));
        }
        p.edit().putBoolean("rem" + d, true).apply();
      }
    } catch (Exception ignored) {}
  }
}
