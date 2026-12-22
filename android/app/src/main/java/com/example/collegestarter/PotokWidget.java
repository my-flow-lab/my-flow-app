package com.example.collegestarter;

import android.app.*;
import android.appwidget.*;
import android.content.*;
import android.os.Bundle;
import android.widget.RemoteViews;
import java.util.Calendar;
import org.json.JSONObject;

public class PotokWidget extends AppWidgetProvider {
    public static class timer extends PotokWidget {}
    public static class score extends PotokWidget {}
    public static class post extends PotokWidget {}
    public static class week extends PotokWidget {}
    public static class attendance extends PotokWidget {}
    public static class debts extends PotokWidget {}
    static final Class<?>[] types = {NextLessonWidget.class, timer.class, score.class, post.class,
            week.class, attendance.class, debts.class};
    static String kind(Class<?> type) {
        return type == NextLessonWidget.class ? "next" : type.getSimpleName();
    }

    private static final String TICK = "com.example.collegestarter.WIDGET_TICK";
    private PendingIntent tick(Context c) {
        return PendingIntent.getBroadcast(
                c, 0, new Intent(c, getClass()).setAction(TICK), PendingIntent.FLAG_IMMUTABLE);
    }
    static void refresh(Context c, Class<?> type) {
        int[] ids = AppWidgetManager.getInstance(c).getAppWidgetIds(new ComponentName(c, type));
        if (ids.length > 0)
            c.sendBroadcast(new Intent(c, type)
                            .setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE)
                            .putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids));
    }
    @Override
    public void onReceive(Context c, Intent i) {
        String action = i.getAction();
        if (TICK.equals(action) || Intent.ACTION_TIME_CHANGED.equals(action)
                || Intent.ACTION_TIMEZONE_CHANGED.equals(action)
                || Intent.ACTION_DATE_CHANGED.equals(action)
                || Intent.ACTION_CONFIGURATION_CHANGED.equals(action))
            refresh(c, getClass());
        else
            super.onReceive(c, i);
    }
    @Override
    public void onDisabled(Context c) {
        c.getSystemService(AlarmManager.class).cancel(tick(c));
    }
    @Override
    public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle options) {
        onUpdate(c, m, new int[] {id});
    }
    @Override
    public void onUpdate(Context c, AppWidgetManager manager, int[] ids) {
        String kind = kind(getClass());
        Intent intent =
                new Intent(c, MainActivity.class)
                        .putExtra("potokWidget", kind)
                        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent open = PendingIntent.getActivity(c, kind.hashCode(), intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        try {
            JSONObject data =
                    new JSONObject(c.getSharedPreferences("widgets", 0).getString("data", "{}"));
            WidgetSchedule schedule = new WidgetSchedule(c, Calendar.getInstance(), data);
            for (int id : ids) {
                RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.potok_card);
                WidgetArt art = new WidgetArt(c, manager.getAppWidgetOptions(id), data, kind);
                v.setImageViewBitmap(R.id.potok_card, art.draw(schedule));
                v.setContentDescription(R.id.potok_card, art.description.toString());
                v.setOnClickPendingIntent(R.id.potok_card, open);
                manager.updateAppWidget(id, v);
            }
            if ((kind.equals("timer") || kind.equals("next")) && !schedule.title.isEmpty()
                    || (kind.equals("timer") && schedule.remaining > 0)) {
                long now = System.currentTimeMillis();
                long next = (now / 60000 + 1) * 60000;
                if (schedule.until > 60 && schedule.remaining == 0)
                    next += (schedule.until - 60L) * 60000;
                // Do not wake the device or require exact alarm permission.
                c.getSystemService(AlarmManager.class).set(AlarmManager.RTC, next, tick(c));
            }
        } catch (Exception e) {
            android.util.Log.e("Potok", "Widget update failed: " + kind, e);
        }
    }
}
