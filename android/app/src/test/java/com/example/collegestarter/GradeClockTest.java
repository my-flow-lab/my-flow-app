package com.example.collegestarter;

import java.time.LocalDateTime;
import java.time.ZoneId;
import org.junit.Test;
import static org.junit.Assert.*;

public class GradeClockTest {
    private static long at(String time) {
        return LocalDateTime.parse(time).atZone(ZoneId.of(BuildConfig.COLLEGE_TIMEZONE)).toInstant().toEpochMilli();
    }

    @Test
    public void weekdaySlotsAreAnchoredToCollegeTime() {
        long first = at("2026-12-21T08:30");
        assertFalse(GradeClock.open(first - 1));
        assertEquals(first, GradeClock.next(first - 1));
        for (int i = 0; i < 10; i++) {
            long slot = first + i * 3600000L;
            assertTrue(GradeClock.open(slot));
            assertEquals(slot, GradeClock.next(slot - 300000));
        }
        assertEquals(at("2026-12-21T10:30"), GradeClock.next(at("2026-12-21T09:52")));
        assertFalse(GradeClock.open(at("2026-12-21T18:00")));
        assertEquals(at("2026-12-22T08:30"), GradeClock.next(at("2026-12-21T17:30")));
    }

    @Test
    public void skipsWeekends() {
        assertFalse(GradeClock.open(at("2026-12-19T13:00")));
        assertFalse(GradeClock.open(at("2026-12-20T13:00")));
        assertEquals(at("2026-12-21T08:30"), GradeClock.next(at("2026-12-18T17:30")));
    }
}
