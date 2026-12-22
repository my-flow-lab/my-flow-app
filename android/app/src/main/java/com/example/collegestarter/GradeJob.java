package com.example.collegestarter;

import android.app.*;
import android.app.job.*;
import android.content.*;
import android.os.Build;
import android.os.PersistableBundle;
import androidx.core.app.NotificationCompat;
import java.util.*;
import org.json.JSONObject;

public class GradeJob extends JobService {
    private static final String CHANNEL = "grades";
    private static final int FIRST = 830;
    private static final int SECOND = 831;
    private static final int ALERT = 832;
    // The test notification has a separate ID and never replaces an actual grade alert.
    private static final int TEST = 833;
    private volatile GradeReport running;

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("grade-checks", MODE_PRIVATE);
    }
    static int owner(Context c) {
        return prefs(c).getInt("owner", 0);
    }

    static long nextSlot(Context c) {
        JobScheduler scheduler = c.getSystemService(JobScheduler.class);
        long next = 0;
        for (int id : new int[] {FIRST, SECOND}) {
            JobInfo job = scheduler.getPendingJob(id);
            if (job == null || job.getExtras().getInt("owner") != owner(c))
                continue;
            long slot = job.getExtras().getLong("slot");
            if (slot > next)
                next = slot;
        }
        return next;
    }

    static boolean allowed(Context c) {
        NotificationManager manager = c.getSystemService(NotificationManager.class);
        if (!manager.areNotificationsEnabled())
            return false;
        if (Build.VERSION.SDK_INT < 26)
            return true;
        NotificationChannel channel = manager.getNotificationChannel(CHANNEL);
        return channel == null || channel.getImportance() != NotificationManager.IMPORTANCE_NONE;
    }

    static synchronized void disable(Context c) {
        prefs(c).edit().clear().apply();
        JobScheduler scheduler = c.getSystemService(JobScheduler.class);
        scheduler.cancel(FIRST);
        scheduler.cancel(SECOND);
        c.getSystemService(NotificationManager.class).cancel(ALERT);
        DiaryVaultPlugin.forgetReport(c);
    }

    static synchronized boolean enable(Context c, int id) {
        disable(c);
        ensureChannel(c);
        prefs(c).edit().putInt("owner", id).apply();
        if (schedule(c, FIRST, id))
            return true;
        disable(c);
        return false;
    }

    private static void ensureChannel(Context c) {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel channel = new NotificationChannel(
                    CHANNEL, "Оценки", NotificationManager.IMPORTANCE_DEFAULT);
            channel.setDescription("Новые оценки и исправления в журнале");
            channel.setLockscreenVisibility(Notification.VISIBILITY_PRIVATE);
            c.getSystemService(NotificationManager.class).createNotificationChannel(channel);
        }
    }

    // Alternate job IDs so scheduling the next wall-clock slot never stops this run.
    private static boolean schedule(Context c, int job, int id) {
        long now = System.currentTimeMillis();
        long slot = GradeClock.next(now);
        PersistableBundle extras = new PersistableBundle();
        extras.putLong("slot", slot);
        extras.putInt("owner", id);
        JobInfo info = new JobInfo.Builder(job, new ComponentName(c, GradeJob.class))
                               .setPersisted(true)
                               .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                               .setMinimumLatency(slot - now)
                               .setOverrideDeadline(slot - now + 60000)
                               .setExtras(extras)
                               .build();
        return c.getSystemService(JobScheduler.class).schedule(info) == JobScheduler.RESULT_SUCCESS;
    }

    @Override
    public boolean onStartJob(JobParameters params) {
        int id = params.getExtras().getInt("owner");
        long slot = params.getExtras().getLong("slot");
        synchronized (GradeJob.class) {
            if (id <= 0 || owner(this) != id)
                return false;
            if (!schedule(this, params.getJobId() == FIRST ? SECOND : FIRST, id)) {
                jobFinished(params, true);
                return true;
            }
        }
        long now = System.currentTimeMillis();
        if (now < slot || !GradeClock.open(now) || MainActivity.visible || !allowed(this))
            return false;
        android.net.ConnectivityManager network =
                getSystemService(android.net.ConnectivityManager.class);
        if (network.getActiveNetwork() == null)
            return false;
        GradeReport task = new GradeReport();
        running = task;
        new Thread(() -> {
            try {
                check(task, id);
            } catch (Exception ignored) {
                // Leave the previous baseline intact on session, network or parsing errors.
            } finally {
                new android.os.Handler(getMainLooper()).post(() -> {
                    if (running == task) {
                        running = null;
                        jobFinished(params, false);
                    }
                });
            }
        }, "grade-check").start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters params) {
        GradeReport task = running;
        running = null;
        if (task != null)
            task.cancel();
        return false;
    }

    private void check(GradeReport task, int id) throws Exception {
        JSONObject vault = DiaryVaultPlugin.snapshot(this);
        JSONObject snapshot = new JSONObject(vault.getString("data"));
        JSONObject session = snapshot.getJSONObject("session");
        JSONObject data = snapshot.getJSONObject("data");
        if (session.getInt("id") != id || running != task || owner(this) != id
                || MainActivity.visible)
            return;
        JSONObject previous = DiaryVaultPlugin.report(this);
        boolean recent = previous.optInt("owner") == id
                && previous.optLong("at") > data.optLong("gradeCheckedAt");
        JSONObject report = task.fetch(session, vault.optString("cookies", ""));
        if (report == null)
            return;
        Map<String, String> fresh =
                GradeReport.entries(report.getJSONArray("daysWithMarksForSubject"), false);
        long now = System.currentTimeMillis();
        Calendar local = GradeClock.collegeTime(now);
        String period = local.get(Calendar.YEAR) + "-" + (local.get(Calendar.MONTH) < 8 ? 2 : 1);
        if (recent && period.equals(previous.optString("period"))) {
            fresh.keySet().removeAll(GradeReport
                            .entries(previous.getJSONObject("report").getJSONArray(
                                             "daysWithMarksForSubject"),
                                    false)
                            .keySet());
        } else if (data.has("performance") && period.equals(data.optString("gradePeriod"))) {
            fresh.keySet().removeAll(GradeReport
                            .entries(data.getJSONObject("performance").getJSONArray("subjects"),
                                    true)
                            .keySet());
        } else
            fresh.clear();
        synchronized (GradeJob.class) {
            if (owner(this) != id || running != task || MainActivity.visible || !allowed(this)
                    || !GradeClock.open(System.currentTimeMillis()))
                return;
            DiaryVaultPlugin.saveReport(this,
                    new JSONObject()
                            .put("owner", id)
                            .put("at", now)
                            .put("period", period)
                            .put("report", report));
            if (!fresh.isEmpty())
                show(new ArrayList<>(fresh.values()));
        }
    }

    private void show(List<String> lines) {
        String title =
                lines.size() == 1 ? "Новая оценка" : "Обновления в журнале · " + lines.size();
        post(this, ALERT, CHANNEL, "grade-history", title, lines);
    }

    static void clearTest(Context c) {
        c.getSystemService(NotificationManager.class).cancel(TEST);
    }

    static boolean test(Context c, String kind, String title, String body) {
        String destination = switch (kind) {
            case "grade", "correction" -> "grade-history";
            case "room", "cancel" -> "schedule";
            case "news" -> "test-news";
            default -> throw new IllegalArgumentException("Unknown test");
        };
        NotificationManager manager = c.getSystemService(NotificationManager.class);
        if (!manager.areNotificationsEnabled())
            return false;
        String channel = destination.equals("grade-history") ? CHANNEL : "notification-tests";
        if (Build.VERSION.SDK_INT >= 26) {
            if (channel.equals(CHANNEL))
                ensureChannel(c);
            else
                manager.createNotificationChannel(new NotificationChannel(
                        channel, "Тестовые уведомления", NotificationManager.IMPORTANCE_DEFAULT));
            if (manager.getNotificationChannel(channel).getImportance()
                    == NotificationManager.IMPORTANCE_NONE)
                return false;
        }
        post(c, TEST, channel, destination, title, Collections.singletonList(body));
        return true;
    }

    private static void post(Context c, int id, String channel, String destination, String title,
            List<String> lines) {
        Intent intent =
                new Intent(c, MainActivity.class)
                        .putExtra("potokWidget", destination)
                        .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent open = PendingIntent.getActivity(
                c, id, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        NotificationCompat.Builder builder =
                new NotificationCompat.Builder(c, channel)
                        .setSmallIcon(R.drawable.grade_notification)
                        .setColor(0xff32806c)
                        .setContentTitle(title)
                        .setContentText(lines.get(0))
                        .setContentIntent(open)
                        .setAutoCancel(true)
                        .setNumber(lines.size())
                        .setVisibility(NotificationCompat.VISIBILITY_PRIVATE)
                        .setCategory(NotificationCompat.CATEGORY_STATUS);
        if (lines.size() == 1) {
            builder.setStyle(new NotificationCompat.BigTextStyle().bigText(lines.get(0)));
        } else {
            NotificationCompat.InboxStyle style =
                    new NotificationCompat.InboxStyle().setBigContentTitle(title);
            for (String line : lines.subList(0, Math.min(5, lines.size())))
                style.addLine(line);
            if (lines.size() > 5)
                style.addLine("Ещё в журнале · " + (lines.size() - 5));
            builder.setStyle(style);
        }
        c.getSystemService(NotificationManager.class).notify(id, builder.build());
    }
}
