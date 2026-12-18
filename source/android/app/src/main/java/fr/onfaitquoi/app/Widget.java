package fr.onfaitquoi.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.widget.RemoteViews;
import org.json.JSONObject;

/** Widget d'écran d'accueil : séance du jour, qui est à la salle. Les infos viennent de l'appli (Bridge.setWidget). */
public class Widget extends AppWidgetProvider {
  @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) { render(c, m, ids); }

  static void refresh(Context c) {
    AppWidgetManager m = AppWidgetManager.getInstance(c);
    int[] ids = m.getAppWidgetIds(new ComponentName(c, Widget.class));
    if (ids != null && ids.length > 0) render(c, m, ids);
  }

  static void render(Context c, AppWidgetManager m, int[] ids) {
    String t = "Ouvre l'appli", s = "", h = "", d = "";
    try {
      JSONObject o = new JSONObject(c.getSharedPreferences("ofq-widget", Context.MODE_PRIVATE).getString("w", "{}"));
      t = o.optString("t", t); s = o.optString("s", ""); h = o.optString("h", ""); d = o.optString("d", "");
    } catch (Exception e) {}
    Intent open = new Intent(c, MainActivity.class);
    open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
    PendingIntent pi = PendingIntent.getActivity(c, 7, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    for (int id : ids) {
      RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget);
      v.setTextViewText(R.id.w_title, t); v.setTextViewText(R.id.w_sub, s);
      v.setTextViewText(R.id.w_here, h); v.setTextViewText(R.id.w_done, d);
      v.setOnClickPendingIntent(R.id.w_root, pi);
      m.updateAppWidget(id, v);
    }
  }
}
