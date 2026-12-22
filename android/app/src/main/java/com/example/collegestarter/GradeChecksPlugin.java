package com.example.collegestarter;

import android.Manifest;
import android.app.ActivityManager;

import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

@CapacitorPlugin(name = "GradeChecks",
        permissions =
        { @Permission(alias = "alerts", strings = {Manifest.permission.POST_NOTIFICATIONS}) })
public class GradeChecksPlugin extends Plugin {
    @PluginMethod
    public void latest(PluginCall call) {
        JSObject result = new JSObject();
        org.json.JSONObject latest = DiaryVaultPlugin.report(getContext());
        if (latest.optInt("owner", -1) == call.getInt("owner", 0)) {
            result.put("at", latest.optLong("at"));
            result.put("report", latest.optJSONObject("report"));
        }
        call.resolve(result);
    }

    @PluginMethod
    public void status(PluginCall call) {
        JSObject result = new JSObject();
        result.put("enabled", GradeJob.owner(getContext()) > 0);
        result.put("nextSlot", GradeJob.nextSlot(getContext()));
        result.put("lastCheck", DiaryVaultPlugin.report(getContext()).optLong("at"));
        result.put("allowed", GradeJob.allowed(getContext()));
        result.put("restricted",
                Build.VERSION.SDK_INT >= 28
                        && getContext()
                                .getSystemService(ActivityManager.class)
                                .isBackgroundRestricted());
        call.resolve(result);
    }

    @PluginMethod
    public void test(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 33
                && getPermissionState("alerts") != PermissionState.GRANTED) {
            requestPermissionForAlias("alerts", call, "testPermission");
        } else
            testPermission(call);
    }

    @PermissionCallback
    private void testPermission(PluginCall call) {
        try {
            JSObject result = new JSObject();
            result.put("sent",
                    GradeJob.test(getContext(), call.getString("kind", ""),
                            call.getString("title", "Тест"), call.getString("body", "")));
            call.resolve(result);
        } catch (RuntimeException error) {
            call.reject("Cannot post notification");
        }
    }

    @PluginMethod
    public void clearTest(PluginCall call) {
        GradeJob.clearTest(getContext());
        call.resolve();
    }

    @PluginMethod
    public void enable(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 33
                && getPermissionState("alerts") != PermissionState.GRANTED) {
            requestPermissionForAlias("alerts", call, "permissionResult");
        } else
            permissionResult(call);
    }

    @PermissionCallback
    private void permissionResult(PluginCall call) {
        int owner = call.getInt("owner", 0);
        if (GradeJob.allowed(getContext())) {
            if (owner <= 0 || !GradeJob.enable(getContext(), owner)) {
                call.reject("Cannot schedule checks");
                return;
            }
        }
        status(call);
    }

    @PluginMethod
    public void disable(PluginCall call) {
        GradeJob.disable(getContext());
        status(call);
    }

    @PluginMethod
    public void settings(PluginCall call) {
        Intent intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                Uri.parse("package:" + getContext().getPackageName()));
        if (Build.VERSION.SDK_INT >= 26 && !GradeJob.allowed(getContext())) {
            intent = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                             .putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName());
        }
        try {
            getActivity().startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            call.reject("Settings unavailable");
        }
    }
}
