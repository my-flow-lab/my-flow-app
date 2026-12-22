package com.example.collegestarter;

import android.appwidget.AppWidgetManager;
import android.content.Context;
import android.content.res.Configuration;
import android.graphics.*;
import android.graphics.drawable.Drawable;
import android.os.Bundle;
import org.json.*;

final class WidgetArt {
    private final Context context;
    private final JSONObject data;
    private final String kind;
    private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
    private final boolean light;
    private final int ink, sub, mint, track, surface;
    private Canvas c;
    final StringBuilder description = new StringBuilder();

    WidgetArt(Context context, Bundle options, JSONObject data, String kind) {
        this.context = context;
        this.data = data;
        this.kind = kind;
        Configuration config = context.getResources().getConfiguration();
        light = switch (data.optString("theme", "system")) {
            case "light" -> true;
            case "dark" -> false;
            default ->
                (config.uiMode & Configuration.UI_MODE_NIGHT_MASK)
                        == Configuration.UI_MODE_NIGHT_NO;
        };
        ink = light ? 0xff1d2022 : 0xfffafafa;
        sub = light ? 0xff595c5d : 0xffafafaf;
        mint = light ? 0xff50cc96 : 0xff68dfac;
        track = light ? 0xffe2e3df : 0xff383839;
        surface = light ? 0xfff6f6f3 : 0xff151516;
        this.options = options;
    }
    private final Bundle options;

    Bitmap draw(WidgetSchedule s) {
        int w = 160, h = 160;
        switch (kind) {
            case "next" -> {
                w = 340;
                h = 130;
            }
            case "week" -> {
                w = 340;
                h = 180;
            }
            case "post" -> {
                w = 340;
                h = 144;
            }
        }
        boolean landscape = context.getResources().getConfiguration().orientation
                == Configuration.ORIENTATION_LANDSCAPE;
        int width = options.getInt(landscape ? AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH
                                             : AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH,
                w);
        int height = options.getInt(landscape ? AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT
                                              : AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT,
                h);
        if (width <= 0 || height <= 0) {
            width = w;
            height = h;
        }
        float density = Math.min(
                context.getResources().getDisplayMetrics().density, 900f / Math.max(width, height));
        Bitmap bitmap = Bitmap.createBitmap(Math.max(1, Math.round(width * density)),
                Math.max(1, Math.round(height * density)), Bitmap.Config.ARGB_8888);
        c = new Canvas(bitmap);
        float scale = Math.min((float) bitmap.getWidth() / w, (float) bitmap.getHeight() / h);
        c.scale(scale, scale);
        float dx = (bitmap.getWidth() / scale - w) / 2, dy = (bitmap.getHeight() / scale - h) / 2;
        c.translate(dx, dy);
        Path clip = new Path();
        clip.addRoundRect(new RectF(-dx, -dy, w + dx, h + dy), 19, 19, Path.Direction.CW);
        c.clipPath(clip);
        c.drawColor(surface);
        if (data.optBoolean("signedOut") || !data.optBoolean("real")) {
            center("Откройте Поток", w / 2f, h / 2f + 5, 16, ink, w - 24);
            return bitmap;
        }
        if (data.optBoolean("real")
                && ((kind.equals("week") && !s.hasWeek)
                        || (kind.equals("attendance") && !data.optBoolean("ready"))
                        || (kind.equals("next") && s.title.isEmpty())
                        || (kind.equals("timer") && s.title.isEmpty() && s.remaining == 0))) {
            center("Нет данных", w / 2f, h / 2f, 16, ink, w - 24);
            return bitmap;
        }
        switch (kind) {
            case "next" -> next(s);
            case "timer" -> timer(s);
            case "score" -> score();
            case "post" -> post();
            case "week" -> week(s);
            case "attendance" -> attendance(s);
            case "debts" -> debts();
        }
        return bitmap;
    }

    private void text(
            String str, float x, float y, float size, int color, float max, boolean bold) {
        description.append(str).append(" ");
        p.setColor(color);
        p.setTypeface(bold ? Typeface.DEFAULT_BOLD : Typeface.DEFAULT);
        p.setTextSize(size);
        float length = p.measureText(str);
        if (length > max)
            p.setTextSize(size * max / length);
        c.drawText(str, x, y, p);
    }
    private void center(String str, float x, float y, float size, int color, float max) {
        p.setTextAlign(Paint.Align.CENTER);
        text(str, x, y, size, color, max, true);
        p.setTextAlign(Paint.Align.LEFT);
    }
    private void box(float x, float y, float w, float h, float r, int color) {
        p.setColor(color);
        c.drawRoundRect(x, y, x + w, y + h, r, r, p);
    }
    private void line(int color, float width) {
        p.setColor(color);
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(width);
        p.setStrokeCap(Paint.Cap.ROUND);
    }
    private void mascot(int x, int y, int size) {
        Drawable d = context.getDrawable(R.drawable.widget_mascot);
        d.setBounds(x, y, x + size, y + size);
        d.draw(c);
    }

    private void next(WidgetSchedule s) {
        c.save();
        c.rotate(-18, 313, 94);
        line(light ? 0x19000000 : 0x19ffffff, 7);
        c.drawOval(281, 64, 351, 90, p);
        for (int y = 77; y < 145; y += 23) {
            c.drawLine(281, y, 281, y + 23, p);
            c.drawLine(351, y, 351, y + 23, p);
            c.drawArc(281, y + 10, 351, y + 36, 0, 180, false, p);
        }
        p.setStyle(Paint.Style.FILL);
        c.restore();
        text("Следующая пара", 16, 24, 14, sub, 180, false);
        box(228, 9, 97, 23, 8, 0xff234335);
        center(s.when, 276, 25, 13, Color.WHITE, 88);
        text(s.title, 16, 56, 23, ink, 248, true);
        text(s.hours, 16, 81, 15, sub, 252, false);
        JSONArray entry = new JSONArray().put(s.lessonType).put(s.teacher);
        if (entry != null) {
            box(16, 96, 88, 23, 7, light ? 0xff4b7554 : 0xff344d38);
            center(entry.optString(0), 60, 112, 13, Color.WHITE, 80);
            text(entry.optString(1), 111, 112, 13, sub, 173, false);
        }
    }

    private void timer(WidgetSchedule s) {
        boolean active = s.remaining > 0;
        text(active ? "До звонка" : "До пары", 14, 23, 14, sub, 132, false);
        line(track, 5);
        c.drawCircle(80, 81, 41, p);
        p.setColor(mint);
        if (s.duration > 0)
            c.drawArc(39, 40, 121, 122, -90,
                    360f * (1 - (float) (active ? s.remaining : s.until) / s.duration), false, p);
        p.setStyle(Paint.Style.FILL);
        boolean date = !active && !s.when.startsWith("через");
        center(date ? s.start : String.valueOf(active ? s.remaining : s.until), 80, 83, 29, ink,
                67);
        center(date ? s.when : "мин", 80, 102, 13, sub, 61);
        center(active ? s.current : s.title, 80, 147, 15, ink, 137);
    }

    private void score() {
        text("Средний балл", 14, 23, 14, sub, 134, false);
        text(data.optString("score", "—"), 14, 62, 34, ink, 130, true);
        JSONArray values = data.optJSONArray("values");
        if (values == null || values.length() < 2)
            return;
        box(14, 72, 72, 22, 8, light ? 0xffc7ead9 : 0xff1b372d);
        center(data.optString("change"), 50, 87, 14, light ? 0xff20563d : mint, 64);
        Path path = new Path();
        float x = 12, y = 0;
        for (int i = 0; i < values.length(); i++) {
            float nx = 12 + 136f * i / (values.length() - 1);
            float ny = 147 - 32 * ((float) values.optDouble(i, 4) - 3.5f);
            if (i == 0)
                path.moveTo(nx, ny);
            else
                path.cubicTo((x + nx) / 2, y, (x + nx) / 2, ny, nx, ny);
            x = nx;
            y = ny;
        }
        line(ink, 2);
        c.drawPath(path, p);
        p.setStyle(Paint.Style.FILL);
        c.drawCircle(x, y, 4, p);
    }

    private void post() {
        text(data.optString("author"), 16, 31, 14, sub, 305, false);
        String headline = data.optString("title");
        int splitAt = headline.length() > 27 ? headline.lastIndexOf(' ', 27) : -1;
        text(splitAt < 0 ? headline : headline.substring(0, splitAt), 16, 67, 19, ink, 307, true);
        if (splitAt >= 0)
            text(headline.substring(splitAt + 1), 16, 94, 19, ink, 307, true);
    }

    private void week(WidgetSchedule s) {
        mascot(17, 12, 25);
        text("Моя неделя", 49, 32, 19, ink, 146, true);
        text(s.range, 212, 31, 14, sub, 115, false);
        String[] days = {"Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"};
        for (int i = 0; i < 7; i++) {
            boolean current = i == s.today;
            int x = 38 + 44 * i;
            if (current)
                box(x - 18, 49, 36, 45, 10, ink);
            center(days[i], x, 66, 12, current ? surface : sub, 32);
            center(String.valueOf(s.dates[i]), x, 86, 16, current ? surface : ink, 32);
            int h = s.load[i] * 8;
            if (h == 0)
                box(x - 3, 131, 6, 6, 3, sub);
            else
                box(x - 7, 137 - h, 14, h, 3, current ? mint : sub);
        }
        text(s.sum + " пар за неделю", 17, 166, 14, ink, 280, true);
    }

    private void attendance(WidgetSchedule s) {
        text("Посещаемость", 14, 23, 14, sub, 135, false);
        float rate = s.total == 0 ? 0 : (float) s.present / s.total;
        text(s.total == 0 ? "—" : Math.round(rate * 100) + "%", 14, 59, 32, ink, 130, true);
        for (int i = 0; i < 24; i++)
            box(15 + i % 6 * 18, 69 + i / 6 * 15, 13, 11, 3,
                    i < Math.round(rate * 24) ? mint : track);
        text("За 4 недели", 14, 146, 13, sub, 132, false);
    }

    private void debts() {
        text("Двойки", 14, 23, 14, sub, 136, false);
        JSONArray list = data.optJSONArray("pending");
        if (list == null) {
            text("Нет данных", 14, 59, 15, sub, 130, false);
            return;
        }
        text(String.valueOf(list.length()), 14, 59, 32, ink, 80, true);
        if (list.length() == 0)
            text("Нет двоек", 14, 96, 15, sub, 130, false);
        else
            box(39, 44, 9, 9, 5, 0xffff8383);
        for (int i = 0; i < Math.min(3, list.length()); i++) {
            line(sub, 1.3f);
            c.drawCircle(21, 80 + 27 * i, 6, p);
            p.setStyle(Paint.Style.FILL);
            text(list.optString(i), 34, 85 + 27 * i, 13, ink, 117, false);
        }
    }
}
