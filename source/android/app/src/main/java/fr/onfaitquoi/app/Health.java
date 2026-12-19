package fr.onfaitquoi.app;

import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.health.connect.AggregateRecordsGroupedByPeriodResponse;
import android.health.connect.AggregateRecordsRequest;
import android.health.connect.AggregateRecordsResponse;
import android.health.connect.HealthConnectException;
import android.health.connect.HealthConnectManager;
import android.health.connect.LocalTimeRangeFilter;
import android.health.connect.ReadRecordsRequestUsingFilters;
import android.health.connect.ReadRecordsResponse;
import android.health.connect.TimeInstantRangeFilter;
import android.health.connect.datatypes.ActiveCaloriesBurnedRecord;
import android.health.connect.datatypes.DistanceRecord;
import android.health.connect.datatypes.ExerciseSessionRecord;
import android.health.connect.datatypes.ExerciseSessionType;
import android.health.connect.datatypes.Record;
import android.health.connect.datatypes.RestingHeartRateRecord;
import android.health.connect.datatypes.SleepSessionRecord;
import android.health.connect.datatypes.StepsRecord;
import android.health.connect.datatypes.WeightRecord;
import android.health.connect.datatypes.units.Energy;
import android.health.connect.datatypes.units.Length;
import android.os.Build;
import android.os.OutcomeReceiver;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.OutputStream;
import java.lang.reflect.Field;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.Period;
import java.time.ZoneId;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executor;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;

/**
 * Santé Connect, directement dans l'appli (Android 14 et plus) :
 * lit les pas, calories, poids, sommeil, cardio au repos et les activités (Strava, Fit, Samsung, montre…)
 * puis les envoie au serveur du groupe avec le lien santé perso.
 */
public class Health {
  public static final String[] PERMS = {
    "android.permission.health.READ_STEPS",
    "android.permission.health.READ_ACTIVE_CALORIES_BURNED",
    "android.permission.health.READ_WEIGHT",
    "android.permission.health.READ_SLEEP",
    "android.permission.health.READ_RESTING_HEART_RATE",
    "android.permission.health.READ_EXERCISE",
    "android.permission.health.READ_DISTANCE",
  };
  public static final String BG = "android.permission.health.READ_HEALTH_DATA_IN_BACKGROUND";
  private static final Executor EX = Executors.newSingleThreadExecutor();

  static SharedPreferences prefs(Context c) { return c.getSharedPreferences("ofq-health", Context.MODE_PRIVATE); }

  /** « unsupported » (avant Android 14), « need » (autorisations à donner), « ok ». */
  public static String status(Context c) {
    if (Build.VERSION.SDK_INT < 34) return "unsupported";
    try { if (c.getSystemService(HealthConnectManager.class) == null) return "unsupported"; } catch (Throwable t) { return "unsupported"; }
    for (String p : PERMS) if (c.checkSelfPermission(p) != PackageManager.PERMISSION_GRANTED && !p.endsWith("DISTANCE")) return "need";
    return "ok";
  }
  static boolean granted(Context c, String p) { return c.checkSelfPermission(p) == PackageManager.PERMISSION_GRANTED; }

  private static <T> T await(java.util.function.Consumer<OutcomeReceiver<T, HealthConnectException>> call) throws Exception {
    final CountDownLatch l = new CountDownLatch(1);
    final AtomicReference<T> res = new AtomicReference<>();
    final AtomicReference<Exception> err = new AtomicReference<>();
    call.accept(new OutcomeReceiver<T, HealthConnectException>() {
      @Override public void onResult(T r) { res.set(r); l.countDown(); }
      @Override public void onError(HealthConnectException e) { err.set(e); l.countDown(); }
    });
    if (!l.await(20, TimeUnit.SECONDS)) throw new Exception("timeout");
    if (err.get() != null) throw err.get();
    return res.get();
  }

  private static String exName(int t) {
    try { for (Field f : ExerciseSessionType.class.getFields()) if (f.getType() == int.class && f.getInt(null) == t && f.getName().startsWith("EXERCISE_SESSION_TYPE_")) return f.getName().substring(22).toLowerCase(); } catch (Exception ignored) {}
    return "activite";
  }

  /** Lit les 7 derniers jours et renvoie le JSON au format « daily » compris par le serveur. */
  public static JSONObject read(Context c) throws Exception {
    final HealthConnectManager hc = c.getSystemService(HealthConnectManager.class);
    final ZoneId z = ZoneId.systemDefault();
    final LocalDate today = LocalDate.now(z);
    final LocalDateTime from = today.minusDays(6).atStartOfDay(), to = LocalDateTime.now(z);
    Map<String, JSONObject> days = new HashMap<>();
    java.util.function.Function<String, JSONObject> day = d -> { JSONObject o = days.get(d); if (o == null) { o = new JSONObject(); try { o.put("date", d); } catch (Exception ignored) {} days.put(d, o); } return o; };

    // pas et calories actives, jour par jour (Santé Connect retire les doublons entre applis)
    if (granted(c, PERMS[0])) {
      List<AggregateRecordsGroupedByPeriodResponse<Long>> st = await(cb -> hc.aggregateGroupByPeriod(new AggregateRecordsRequest.Builder<Long>(new LocalTimeRangeFilter.Builder().setStartTime(from).setEndTime(to).build()).addAggregationType(StepsRecord.STEPS_COUNT_TOTAL).build(), Period.ofDays(1), EX, cb));
      for (AggregateRecordsGroupedByPeriodResponse<Long> r : st) { Long v = r.get(StepsRecord.STEPS_COUNT_TOTAL); if (v != null) day.apply(r.getStartTime().toLocalDate().toString()).put("steps", v); }
    }
    if (granted(c, PERMS[1])) {
      List<AggregateRecordsGroupedByPeriodResponse<Energy>> kc = await(cb -> hc.aggregateGroupByPeriod(new AggregateRecordsRequest.Builder<Energy>(new LocalTimeRangeFilter.Builder().setStartTime(from).setEndTime(to).build()).addAggregationType(ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL).build(), Period.ofDays(1), EX, cb));
      for (AggregateRecordsGroupedByPeriodResponse<Energy> r : kc) { Energy e = r.get(ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL); if (e != null) { double v = e.getInCalories() / 1000.0; day.apply(r.getStartTime().toLocalDate().toString()).put("kcal", Math.round(v)); } }
    }
    final Instant iFrom = from.atZone(z).toInstant(), iTo = Instant.now();
    TimeInstantRangeFilter span = new TimeInstantRangeFilter.Builder().setStartTime(iFrom.minusSeconds(86400)).setEndTime(iTo).build();
    // poids (le plus récent de chaque jour)
    if (granted(c, PERMS[2])) {
      ReadRecordsResponse<WeightRecord> w = await(cb -> hc.readRecords(new ReadRecordsRequestUsingFilters.Builder<>(WeightRecord.class).setTimeRangeFilter(new TimeInstantRangeFilter.Builder().setStartTime(iTo.minusSeconds(30L * 86400)).setEndTime(iTo).build()).setPageSize(200).build(), EX, cb));
      for (WeightRecord r : w.getRecords()) { String d = r.getTime().atZone(z).toLocalDate().toString(); day.apply(d).put("weight", Math.round(r.getWeight().getInGrams() / 100.0) / 10.0); }
    }
    // sommeil (en heures, compté le jour du réveil)
    if (granted(c, PERMS[3])) {
      ReadRecordsResponse<SleepSessionRecord> s = await(cb -> hc.readRecords(new ReadRecordsRequestUsingFilters.Builder<>(SleepSessionRecord.class).setTimeRangeFilter(span).setPageSize(100).build(), EX, cb));
      Map<String, Double> sl = new HashMap<>();
      for (SleepSessionRecord r : s.getRecords()) { String d = r.getEndTime().atZone(z).toLocalDate().toString(); double h = (r.getEndTime().getEpochSecond() - r.getStartTime().getEpochSecond()) / 3600.0; sl.put(d, (sl.containsKey(d) ? sl.get(d) : 0) + h); }
      for (Map.Entry<String, Double> e : sl.entrySet()) day.apply(e.getKey()).put("sleep", Math.round(e.getValue() * 10) / 10.0);
    }
    // cardio au repos
    if (granted(c, PERMS[4])) {
      ReadRecordsResponse<RestingHeartRateRecord> h = await(cb -> hc.readRecords(new ReadRecordsRequestUsingFilters.Builder<>(RestingHeartRateRecord.class).setTimeRangeFilter(span).setPageSize(200).build(), EX, cb));
      for (RestingHeartRateRecord r : h.getRecords()) day.apply(r.getTime().atZone(z).toLocalDate().toString()).put("rhr", r.getBeatsPerMinute());
    }
    // activités : course, vélo, muscu… (Strava, Fit, Samsung, montre)
    JSONArray ex = new JSONArray();
    if (granted(c, PERMS[5])) {
      ReadRecordsResponse<ExerciseSessionRecord> es = await(cb -> hc.readRecords(new ReadRecordsRequestUsingFilters.Builder<>(ExerciseSessionRecord.class).setTimeRangeFilter(span).setPageSize(50).build(), EX, cb));
      for (ExerciseSessionRecord r : es.getRecords()) {
        JSONObject o = new JSONObject();
        o.put("type", exName(r.getExerciseType())); o.put("start_time", r.getStartTime().toString()); o.put("end_time", r.getEndTime().toString());
        o.put("duration_seconds", r.getEndTime().getEpochSecond() - r.getStartTime().getEpochSecond());
        if (r.getTitle() != null) o.put("title", r.getTitle().toString());
        if (granted(c, PERMS[6])) try {
          AggregateRecordsResponse<Length> dist = await(cb -> hc.aggregate(new AggregateRecordsRequest.Builder<Length>(new TimeInstantRangeFilter.Builder().setStartTime(r.getStartTime()).setEndTime(r.getEndTime()).build()).addAggregationType(DistanceRecord.DISTANCE_TOTAL).build(), EX, cb));
          Length L = dist.get(DistanceRecord.DISTANCE_TOTAL); if (L != null && L.getInMeters() > 0) o.put("distance_meters", Math.round(L.getInMeters()));
        } catch (Exception ignored) {}
        ex.put(o);
      }
    }
    JSONObject out = new JSONObject();
    JSONArray daily = new JSONArray(); for (JSONObject o : days.values()) daily.put(o);
    out.put("daily", daily); out.put("exercise", ex); out.put("source", "app-android");
    return out;
  }

  /** Lit Santé Connect et envoie au serveur. Renvoie un petit résumé pour l'appli. */
  public static String sync(Context c) {
    String url = prefs(c).getString("url", "");
    if (url.isEmpty()) return "{\"ok\":false,\"error\":\"nourl\"}";
    if (!"ok".equals(status(c))) return "{\"ok\":false,\"error\":\"perm\"}";
    try {
      JSONObject body = read(c);
      HttpURLConnection h = (HttpURLConnection) new URL(url).openConnection();
      h.setRequestMethod("POST"); h.setDoOutput(true); h.setConnectTimeout(15000); h.setReadTimeout(20000);
      h.setRequestProperty("Content-Type", "application/json; charset=utf-8");
      try (OutputStream o = h.getOutputStream()) { o.write(body.toString().getBytes(StandardCharsets.UTF_8)); }
      int code = h.getResponseCode();
      prefs(c).edit().putLong("last", System.currentTimeMillis()).putInt("code", code).apply();
      return "{\"ok\":" + (code == 200) + ",\"code\":" + code + ",\"days\":" + body.getJSONArray("daily").length() + "}";
    } catch (Exception e) {
      return "{\"ok\":false,\"error\":" + JSONObject.quote(String.valueOf(e.getMessage())) + "}";
    }
  }

  /** Synchro en arrière-plan toutes les heures (si Android l'autorise). */
  public static void schedule(Context c) {
    try {
      android.app.job.JobScheduler js = c.getSystemService(android.app.job.JobScheduler.class);
      if (js == null) return;
      android.app.job.JobInfo ji = new android.app.job.JobInfo.Builder(4242, new android.content.ComponentName(c, HealthJob.class))
        .setPeriodic(60 * 60 * 1000L).setRequiredNetworkType(android.app.job.JobInfo.NETWORK_TYPE_ANY).setPersisted(true).build();
      js.schedule(ji);
    } catch (Throwable ignored) {}
  }
}
