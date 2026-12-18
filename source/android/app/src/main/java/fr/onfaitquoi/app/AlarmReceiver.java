package fr.onfaitquoi.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class AlarmReceiver extends BroadcastReceiver {
  @Override public void onReceive(Context c, Intent i) {
    String a = i.getAction() == null ? "" : i.getAction();
    if (a.equals(Intent.ACTION_BOOT_COMPLETED) || a.equals("android.intent.action.MY_PACKAGE_REPLACED")) { Notif.restore(c); LiveService.sync(c); return; }
    if (a.equals("fr.onfaitquoi.CLEAR")) { Notif.clearGroup(c, i.getStringExtra("grp") == null ? "" : i.getStringExtra("grp")); return; }
    if (a.equals("fr.onfaitquoi.FEED")) {
      final PendingResult pr = goAsync();
      LiveService.sync(c.getApplicationContext());   // relance la connexion directe si Android l'a coupée
      new Thread(() -> { try { Feed.poll(c.getApplicationContext()); } finally { Notif.feedAlarm(c.getApplicationContext()); pr.finish(); } }).start();
      return;
    }
    int id = i.getIntExtra("id", 0);
    Notif.forget(c, id);
    Notif.show(c, id, i.getStringExtra("title"), i.getStringExtra("body"));
  }
}
