package com.example.collegestarter;

import android.content.Context;
import java.io.*;
import java.util.*;
import java.text.SimpleDateFormat;
import org.json.*;

final class WidgetSchedule {
    final int[] load = new int[7], dates = new int[7];
    final int today;
    int previous, total, present, sum, until, remaining, duration, subject;
    String title = "", current = "", when = "", hours = "", range, start = "";
    private static int minutes(String time) {
        return Integer.parseInt(time.substring(0, 2)) * 60 + Integer.parseInt(time.substring(3));
    }

    String lessonType = "", teacher = "";
    boolean hasWeek = true;
    WidgetSchedule(Context c, Calendar now, JSONObject snapshot) throws Exception {
        JSONObject live = snapshot.optJSONObject("timetable");
        SimpleDateFormat iso = new SimpleDateFormat("yyyy-MM-dd", Locale.ROOT);
        if (live == null)
            live = new JSONObject();
        today = (now.get(Calendar.DAY_OF_WEEK) + 5) % 7;
        int time = now.get(Calendar.HOUR_OF_DAY) * 60 + now.get(Calendar.MINUTE);
        Calendar date = (Calendar) now.clone();
        SimpleDateFormat shortDate = new SimpleDateFormat("d MMM", Locale.forLanguageTag("ru"));
        date.add(Calendar.DATE, -today);
        String first = shortDate.format(date.getTime());
        date.add(Calendar.DATE, 6);
        range = first + " – " + shortDate.format(date.getTime());
        date.add(Calendar.DATE, -27);
        for (int index = -21; index <= today + 7; index++, date.add(Calendar.DATE, 1)) {
            int offset = index - today;
            String key = iso.format(date.getTime());
            if (index >= 0 && index < 7 && !live.has(key))
                hasWeek = false;
            JSONArray lessons = live.optJSONArray(key);
            if (lessons == null)
                lessons = new JSONArray();
            if (index >= 0 && index < 7)
                dates[index] = date.get(Calendar.DAY_OF_MONTH);
            for (int slot = 0; slot < lessons.length(); slot++) {
                JSONArray row = lessons.getJSONArray(slot);
                String room = row.getString(3);
                if (index >= 0 && index < 7) {
                    load[index]++;
                    sum++;
                }
                JSONArray bell = row;
                int from = minutes(bell.getString(0)), to = minutes(bell.getString(1));
                if (offset < 0 || (offset == 0 && to <= time)) {
                    if (offset == 0)
                        previous = to;
                    total++;
                    if (!row.optBoolean(6))
                        present++;
                } else if (offset == 0 && from <= time) {
                    current = row.getString(2);
                    remaining = to - time;
                    duration = to - from;
                } else if (title.isEmpty()) {
                    title = row.getString(2);
                    lessonType = row.optString(4);
                    teacher = row.optString(5);
                    until = offset * 1440 + from - time;
                    if (previous > 0 && offset == 0 && remaining == 0)
                        duration = from - previous;
                    start = bell.getString(0);
                    hours = start + "–" + bell.getString(1) + "   ·   "
                            + (room.matches("[0-9]+") ? "каб. " : "") + room;
                    when = offset == 0 ? "через " + until + " мин"
                                       : shortDate.format(date.getTime());
                }
            }
        }
    }
}
