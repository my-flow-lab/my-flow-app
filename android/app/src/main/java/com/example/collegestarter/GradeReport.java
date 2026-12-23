package com.example.collegestarter;

import java.util.*;
import java.util.concurrent.TimeUnit;
import okhttp3.*;
import org.json.*;

final class GradeReport {
    private static final String ORIGIN = BuildConfig.DIARY_ORIGIN;
    // Keep the worker's session isolated from WebView and never follow a login redirect.
    private final OkHttpClient http = new OkHttpClient.Builder()
                                              .followRedirects(false)
                                              .callTimeout(20, TimeUnit.SECONDS)
                                              .retryOnConnectionFailure(false)
                                              .build();

    void cancel() {
        http.dispatcher().cancelAll();
    }

    JSONObject fetch(JSONObject session, String cookies) throws Exception {
        int owner = session.getInt("id");
        Request.Builder request =
                new Request.Builder()
                        .url(ORIGIN + "/services/reports/current/performance/" + owner)
                        .header("Referer", ORIGIN + "/");
        if (!cookies.isEmpty()) {
            try (Response response =
                            http.newCall(request.header("Cookie", cookies).build()).execute()) {
                if (response.isSuccessful()) {
                    String text = response.body().string().trim();
                    if (text.startsWith("{"))
                        return new JSONObject(text);
                } else if (response.code() != 401 && response.code() != 403
                        && !response.isRedirect())
                    return null;
            }
        }
        JSONObject login = new JSONObject()
                                   .put("login", session.getString("login"))
                                   .put("password", session.getString("digest"))
                                   .put("isRemember", false);
        Request renew = new Request.Builder()
                                .url(ORIGIN + "/services/security/login")
                                .header("Referer", ORIGIN + "/")
                                .post(RequestBody.create(login.toString(),
                                        MediaType.get("application/json;charset=UTF-8")))
                                .build();
        List<String> jar = new ArrayList<>();
        try (Response response = http.newCall(renew).execute()) {
            if (!response.isSuccessful())
                return null;
            JSONObject auth = new JSONObject(response.body().string());
            JSONObject tenant = auth.getJSONObject("tenants")
                    .getJSONObject(auth.getString("tenantName"));
            boolean found = false;
            for (String key : new String[] {"studentRole", "parentRole"}) {
                JSONObject role = tenant.optJSONObject(key);
                JSONArray students = role == null ? null : role.optJSONArray("students");
                if (students == null) continue;
                for (int i = 0; i < students.length(); i++) {
                    JSONObject student = students.optJSONObject(i);
                    if (student != null && student.optLong("id", -1) == owner) {
                        found = true;
                        break;
                    }
                }
                if (found) break;
            }
            if (!found)
                return null;
            for (Cookie cookie : Cookie.parseAll(renew.url(), response.headers()))
                if (cookie.matches(request.build().url()))
                    jar.add(cookie.name() + "=" + cookie.value());
        }
        if (jar.isEmpty())
            return null;
        try (Response response = http
                        .newCall(request.header("Cookie", android.text.TextUtils.join("; ", jar))
                                        .build())
                        .execute()) {
            return response.isSuccessful() ? new JSONObject(response.body().string()) : null;
        }
    }

    private static String value(Object raw) {
        if (raw instanceof JSONObject obj)
            return value(obj.opt("value"));
        return switch (String.valueOf(raw)) {
            case "Five", "5" -> "5";
            case "Four", "4" -> "4";
            case "Three", "3" -> "3";
            case "Two", "2" -> "2";
            case "Success", "Зч" -> "Зч";
            case "Fail", "Failure", "Нз" -> "Нз";
            default -> "";
        };
    }

    // One entry per occurrence, including two identical grades on the same day.
    static Map<String, String> entries(JSONArray groups, boolean cached) throws Exception {
        Map<String, String> result = new LinkedHashMap<>();
        Map<String, Integer> counts = new HashMap<>();
        for (int i = 0; i < groups.length(); i++) {
            JSONObject group = groups.getJSONObject(i);
            String name = group.getString(cached ? "name" : "subjectName").trim();
            JSONArray rows = group.optJSONArray(cached ? "marks" : "daysWithMarks");
            if (rows == null)
                continue;
            for (int j = 0; j < rows.length(); j++) {
                JSONObject row = rows.getJSONObject(j);
                String date = row.optString("day", "");
                if (date.length() < 10)
                    continue;
                JSONArray marks = cached ? new JSONArray().put(row.opt("mark"))
                                         : row.optJSONArray("markValues");
                if (marks == null)
                    continue;
                for (int k = 0; k < marks.length(); k++) {
                    String mark = value(marks.opt(k));
                    if (mark.isEmpty())
                        continue;
                    String key = date.substring(0, 10) + "|" + name.toLowerCase(Locale.ROOT) + "|"
                            + mark;
                    int count = counts.merge(key, 1, Integer::sum);
                    result.put(key + "|" + count,
                            mark + "  ·  " + name + "  ·  " + date.substring(8, 10) + "."
                                    + date.substring(5, 7));
                }
            }
        }
        return result;
    }
}
