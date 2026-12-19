package fr.onfaitquoi.app;

import android.app.job.JobParameters;
import android.app.job.JobService;

/** Toutes les heures : relit Santé Connect et envoie au groupe. */
public class HealthJob extends JobService {
  @Override public boolean onStartJob(JobParameters p) {
    new Thread(() -> { try { Health.sync(getApplicationContext()); } catch (Throwable ignored) {} jobFinished(p, false); }).start();
    return true;
  }
  @Override public boolean onStopJob(JobParameters p) { return true; }
}
