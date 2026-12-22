package com.example.collegestarter;

import java.util.Calendar;
import java.util.TimeZone;

final class GradeClock {
    private static final String ZONE = BuildConfig.COLLEGE_TIMEZONE;
    private static final int FIRST_CHECK_MINUTE = 8 * 60 + 30;
    private static final int END_MINUTE = 18 * 60;
    private static final int CHECK_AT_MINUTE = 30;

    // Привязываем расписание к колледжу, даже если телефон находится в другом часовом поясе.
    static Calendar collegeTime(long time) {
        Calendar calendar = Calendar.getInstance(TimeZone.getTimeZone(ZONE));
        calendar.setTimeInMillis(time);
        return calendar;
    }

    static boolean open(long time) {
        Calendar calendar = collegeTime(time);
        int day = calendar.get(Calendar.DAY_OF_WEEK);
        int minute = calendar.get(Calendar.HOUR_OF_DAY) * 60 + calendar.get(Calendar.MINUTE);
        return day >= Calendar.MONDAY && day <= Calendar.FRIDAY && minute >= FIRST_CHECK_MINUTE
                && minute < END_MINUTE;
    }

    static long next(long time) {
        Calendar calendar = collegeTime(time);
        calendar.set(Calendar.SECOND, 0);
        calendar.set(Calendar.MILLISECOND, 0);
        calendar.set(Calendar.MINUTE, CHECK_AT_MINUTE);
        if (calendar.getTimeInMillis() <= time)
            calendar.add(Calendar.HOUR_OF_DAY, 1);
        while (!open(calendar.getTimeInMillis()))
            calendar.add(Calendar.HOUR_OF_DAY, 1);
        return calendar.getTimeInMillis();
    }
}
