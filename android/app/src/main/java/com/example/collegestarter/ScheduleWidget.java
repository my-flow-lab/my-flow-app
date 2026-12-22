package com.example.collegestarter;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.widget.RemoteViews;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;

public class ScheduleWidget extends AppWidgetProvider {
    protected boolean compact() {
        return false;
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        RemoteViews view = new RemoteViews(context.getPackageName(), R.layout.potok_widget);
        Intent launch =
                context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
        if (launch == null)
            return;
        view.setOnClickPendingIntent(R.id.widget_body,
                PendingIntent.getActivity(context, 0, launch, PendingIntent.FLAG_IMMUTABLE));
        try {
            JSONObject snapshot = new JSONObject(
                    context.getSharedPreferences("widgets", 0).getString("data", "{}"));
            if (snapshot.optBoolean("signedOut")) {
                view.setTextViewText(R.id.widget_title, "Поток");
                view.setTextViewText(R.id.widget_text, "Войдите в дневник");
            } else if (snapshot.optBoolean("real")) {
                String key = new SimpleDateFormat("yyyy-MM-dd", Locale.ROOT)
                                     .format(new java.util.Date());
                JSONArray list = snapshot.getJSONObject("timetable").optJSONArray(key);
                StringBuilder body = new StringBuilder();
                if (list != null)
                    for (int n = 0; n < list.length(); n++) {
                        JSONArray lesson = list.getJSONArray(n);
                        if (n > 0)
                            body.append("\n");
                        body.append(lesson.getString(0))
                                .append("  ")
                                .append(lesson.getString(2))
                                .append(" · ")
                                .append(lesson.getString(3));
                    }
                view.setTextViewText(R.id.widget_title, "Поток · Сегодня");
                view.setTextViewText(R.id.widget_text,
                        list == null                 ? "Обновите дневник"
                                : list.length() == 0 ? "Сегодня пар нет"
                                                     : body.toString());
            } else {
                view.setTextViewText(R.id.widget_text, "Войдите в дневник");
            }
        } catch (Exception error) {
            view.setTextViewText(R.id.widget_text, "Откройте расписание в приложении");
        }
        for (int id : ids) {
            Intent refresh =
                    new Intent(context, getClass())
                            .setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE)
                            .putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, new int[] {id});
            view.setOnClickPendingIntent(R.id.widget_refresh,
                    PendingIntent.getBroadcast(context, id, refresh,
                            PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
            manager.updateAppWidget(id, view);
        }
    }
}
