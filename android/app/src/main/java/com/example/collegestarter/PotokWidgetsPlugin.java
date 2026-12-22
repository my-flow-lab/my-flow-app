package com.example.collegestarter;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Intent;
import android.os.Build;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "PotokWidgets")
public class PotokWidgetsPlugin extends Plugin {
    @PluginMethod
    public void sync(PluginCall call) {
        String data = call.getString("data");
        var prefs = getContext().getSharedPreferences("widgets", 0);
        if (data != null && !data.equals(prefs.getString("data", ""))) {
            prefs.edit().putString("data", data).apply();
            PotokWidget.refresh(getContext(), ScheduleWidget.class);
            for (Class<?> type : PotokWidget.types) {
                PotokWidget.refresh(getContext(), type);
            }
        }
        call.resolve();
    }

    @PluginMethod
    public void pin(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            boolean ok = false;
            AppWidgetManager manager = AppWidgetManager.getInstance(getContext());
            if (Build.VERSION.SDK_INT >= 26 && manager.isRequestPinAppWidgetSupported()) {
                for (Class<?> type : PotokWidget.types) {
                    if (PotokWidget.kind(type).equals(call.getString("kind"))) {
                        ok = manager.requestPinAppWidget(
                                new ComponentName(getContext(), type), null, null);
                        break;
                    }
                }
            }
            JSObject result = new JSObject();
            result.put("supported", ok);
            call.resolve(result);
        });
    }

    @PluginMethod
    public void destination(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            Intent intent = getActivity().getIntent();
            String kind = intent.getStringExtra("potokWidget");
            JSObject result = new JSObject();
            if (kind != null) {
                intent.removeExtra("potokWidget");
                result.put("route", switch (kind) {
                    case "grade-history" -> "/grades/history";
                    case "test-news" -> "/news";
                    case "post" -> "/notifications";
                    case "score", "attendance", "debts" -> "/grades";
                    default -> "/schedule";
                });
            }
            call.resolve(result);
        });
    }
}
