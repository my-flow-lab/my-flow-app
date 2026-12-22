package com.example.collegestarter;

import org.json.JSONArray;
import org.junit.Test;
import static org.junit.Assert.*;

public class GradeReportTest {
    @Test
    public void comparesServerValuesWithLocalMarks() throws Exception {
        JSONArray baseline = new JSONArray("""
            [{"name":"Math","marks":[{"day":"2026-12-11","mark":5},{"day":"2026-12-11","mark":"Зч"}]}]
            """);
        JSONArray response = new JSONArray("""
            [{"subjectName":"Math","daysWithMarks":[
              {"day":"2026-12-11T00:00:00","markValues":["Success","Five",{"value":5},""]},
              {"day":"2026-11-02","markValues":["Three"]}
            ]}]
            """);
        var added = GradeReport.entries(response,false);
        added.keySet().removeAll(GradeReport.entries(baseline,true).keySet());
        assertEquals(2,added.size());
        assertTrue(added.containsValue("5  ·  Math  ·  11.12"));
        assertTrue(added.containsValue("3  ·  Math  ·  02.11"));
        added.keySet().removeAll(GradeReport.entries(response,false).keySet());
        assertTrue(added.isEmpty());
    }
}
