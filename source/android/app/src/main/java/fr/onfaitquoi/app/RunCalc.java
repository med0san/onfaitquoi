package fr.onfaitquoi.app;

import java.util.ArrayList;

/**
 * Calcul d'une course à partir des points GPS bruts. Aucune dépendance Android.
 * IMPORTANT : le même calcul existe en JavaScript (src/run.js, RunCalc). Toute modification se fait des deux côtés,
 * et tests/runcalc.mjs vérifie qu'ils donnent le même résultat.
 */
final class RunCalc {
  static final double Q = .2;   // accélération « normale » d'un coureur (filtre)
  static final double K = 6371008.8 * Math.PI / 180;
  double dist = 0, moving = 0, gain = 0;       // mètres, secondes, mètres
  long t0 = -1, tEnd = 0; double pausedS = 0;  // début, dernier point, pauses manuelles (s)
  boolean paused = false; private long pauseAt = 0;
  final ArrayList<double[]> track = new ArrayList<>();   // lat, lon, t (s depuis le départ), en mouvement (s), distance (m), altitude
  final ArrayList<double[]> splits = new ArrayList<>();  // par km : secondes en mouvement
  private double lat0, lon0, cos0, x, y, vx, vy, p00, p01, p11; private long tf = -1; private boolean init = false;
  private double ax, ay, sd = 0, rD = 0, rS = 0; private boolean sOk = true; private long at; private int bad = 0; private double splitM = 0;
  private double alt = Double.NaN, ref = Double.NaN; private int altSrc = 0; private long altT = 0;

  /** Une ligne du fichier : « t,lat,lon,précision,altitude,vitesse,baromètre », ou « P,t » / « R,t ». */
  void line(String s) {
    if (s == null || s.length() < 3) return;
    String[] c = s.split(",", -1);
    try {
      if (c[0].equals("P")) { pause(Long.parseLong(c[1])); return; }
      if (c[0].equals("R")) { resume(Long.parseLong(c[1])); return; }
      if (c.length < 7) return;
      point(Long.parseLong(c[0]), num(c[1]), num(c[2]), num(c[3]), num(c[4]), num(c[5]), num(c[6]));
    } catch (NumberFormatException ignored) {}
  }
  private static double num(String s) { return s.isEmpty() ? Double.NaN : Double.parseDouble(s); }

  void pause(long t) { if (paused) return; paused = true; pauseAt = t; }
  void resume(long t) { if (!paused) return; paused = false; if (t0 >= 0) pausedS += Math.max(0, (t - Math.max(pauseAt, t0)) / 1000.0); init = false; }

  void point(long t, double la, double lo, double acc, double al, double spd, double baro) {
    if (paused || Double.isNaN(la) || Double.isNaN(lo) || Math.abs(la) > 90 || Math.abs(lo) > 180) return;
    if (Double.isNaN(acc) || acc <= 0) acc = 15;
    if (acc > 35 || t <= tf) return;
    if (t0 < 0) { t0 = t; lat0 = la; lon0 = lo; cos0 = Math.cos(la * Math.PI / 180); }
    double zx = (lo - lon0) * cos0 * K, zy = (la - lat0) * K, r = Math.max(acc, 3); r = r * r;
    if (!init) { start(t, zx, zy, r); altitude(t, al, baro); push(t); return; }
    double dt = (t - tf) / 1000.0;
    if (dt > 10) { gap(t, zx, zy, r); altitude(t, al, baro); return; }
    // filtre de Kalman à vitesse constante (une covariance pour les deux axes)
    double px = x + vx * dt, py = y + vy * dt, q = Q, d2 = dt * dt;
    double a00 = p00 + dt * (2 * p01 + dt * p11) + q * d2 * d2 / 4, a01 = p01 + dt * p11 + q * d2 * dt / 2, a11 = p11 + q * d2;
    double s = a00 + r, ix = zx - px, iy = zy - py;
    if (Math.sqrt(ix * ix + iy * iy) > Math.max(30, 4 * Math.sqrt(s))) { if (++bad >= 5) gap(t, zx, zy, r); return; }   // point aberrant
    bad = 0;
    double k0 = a00 / s, k1 = a01 / s;
    x = px + k0 * ix; y = py + k0 * iy; vx += k1 * ix; vy += k1 * iy;
    p00 = (1 - k0) * a00; p01 = (1 - k0) * a01; p11 = a11 - k1 * a01; tf = t; tEnd = t;
    altitude(t, al, baro);
    if (Double.isNaN(spd) || spd < 0) sOk = false; else sd += spd * dt;
    step(t, spd);
  }
  private void start(long t, double zx, double zy, double r) { x = zx; y = zy; vx = 0; vy = 0; p00 = r; p01 = 0; p11 = 9; tf = t; tEnd = t; init = true; bad = 0; ax = x; ay = y; at = t; sd = 0; sOk = true; }
  /** Trou dans le signal (tunnel, écran éteint sur iPhone…) : ligne droite si la vitesse est plausible. */
  private void gap(long t, double zx, double zy, double r) {
    double d = len(zx - ax, zy - ay, zy), s = (t - at) / 1000.0;
    boolean ok = d >= 8 && s > 0 && d / s < 7; long a0 = at;
    start(t, zx, zy, r);
    if (ok) commit(t, d, (t - a0) / 1000.0);
  }
  private double len(double dx, double dy, double yy) { double c = Math.cos((lat0 + yy / K) * Math.PI / 180) / cos0; return Math.sqrt(dx * dx * c * c + dy * dy); }
  private void step(long t, double spd) {
    double d = len(x - ax, y - ay, y), s = (t - at) / 1000.0;
    if (!Double.isNaN(spd) && spd >= 0 && spd < .35 && d < 25) return;   // à l'arrêt : le GPS « flotte », on ne compte rien
    if (d < (s <= 8 ? 5 : 8)) return;
    // la vitesse du GPS (effet Doppler) est plus juste que la différence entre deux positions : on s'appuie surtout dessus
    // (à condition que les deux soient d'accord sur les ~100 derniers mètres : certains téléphones donnent une vitesse fausse)
    if (sOk && s <= 8) { rD = rD * .95 + d; rS = rS * .95 + sd; if (rS > rD * .85 && rS < rD * 1.12) d = .2 * d + .8 * sd; }
    ax = x; ay = y; at = t; sd = 0; sOk = true;
    commit(t, d, s);
  }
  private void commit(long t, double d, double s) {
    double m = d / s < .6 ? Math.min(s, d / 1.2) : s, d0 = dist, m0 = moving;
    dist += d; moving += m;
    for (int k = splits.size() + 1; dist >= k * 1000.0; k++) { double mm = m0 + m * (k * 1000.0 - d0) / d; splits.add(new double[]{ mm - splitM }); splitM = mm; }
    push(t);
  }
  private void push(long t) { track.add(new double[]{ lat0 + y / K, lon0 + x / (cos0 * K), (t - t0) / 1000.0, moving, dist, Double.isNaN(alt) ? 0 : alt }); }
  private void altitude(long t, double al, double baro) {
    int src = !Double.isNaN(baro) ? 2 : !Double.isNaN(al) ? 1 : 0; if (src == 0 || (altSrc == 2 && src == 1)) return;
    double v = src == 2 ? baro : al;
    if (src != altSrc || Double.isNaN(alt)) { altSrc = src; alt = v; ref = v; altT = t; return; }
    double tau = src == 2 ? 6 : 60, dt = Math.max(0, (t - altT) / 1000.0); altT = t;
    alt += (v - alt) * (1 - Math.exp(-dt / tau));
    double h = src == 2 ? 2 : 10;
    if (alt >= ref + h) { gain += alt - ref; ref = alt; } else if (alt <= ref - h) ref = alt;
  }
  /** Secondes par km sur les 30 dernières secondes de course (0 = à l'arrêt). */
  double pace(long now) {
    int n = track.size(); if (n < 2 || paused) return 0;
    double[] b = track.get(n - 1); double tn = (now - t0) / 1000.0; if (tn - b[2] > 9) return 0;
    int i = n - 1; while (i > 0 && b[2] - track.get(i)[2] < 30) i--;
    double[] a = track.get(i); double d = b[4] - a[4], s = b[3] - a[3];
    return d < 10 || s <= 0 ? 0 : s / d * 1000;
  }
  double lastLat() { return track.isEmpty() ? Double.NaN : lat0 + y / K; }
  double lastLon() { return track.isEmpty() ? Double.NaN : lon0 + x / (cos0 * K); }
}
