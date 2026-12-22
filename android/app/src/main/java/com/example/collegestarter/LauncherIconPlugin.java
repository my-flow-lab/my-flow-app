package com.example.collegestarter;

import android.content.ComponentName;
import android.content.pm.PackageManager;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.Locale;

@CapacitorPlugin(name = "LauncherIcon")
public class LauncherIconPlugin extends Plugin {
    private static final int LAST_ICON = 40;

    private ComponentName alias(int index) {
        return new ComponentName(getContext(),
                MainActivity.class.getPackage().getName()
                        + String.format(Locale.ROOT, ".Launcher%02d", index));
    }

    @PluginMethod
    public void select(PluginCall call) {
        int index = call.getInt("index", -1);
        if (index < 0 || index > LAST_ICON) {
            call.reject("Unknown icon");
            return;
        }
        PackageManager pm = getContext().getPackageManager();
        try {
            pm.setComponentEnabledSetting(alias(index),
                    PackageManager.COMPONENT_ENABLED_STATE_ENABLED, PackageManager.DONT_KILL_APP);
            for (int i = 0; i <= LAST_ICON; i++) {
                if (i == index)
                    continue;
                ComponentName other = alias(i);
                int state = pm.getComponentEnabledSetting(other);
                if (state == PackageManager.COMPONENT_ENABLED_STATE_ENABLED
                        || (i == 0 && state == PackageManager.COMPONENT_ENABLED_STATE_DEFAULT)) {
                    pm.setComponentEnabledSetting(other,
                            PackageManager.COMPONENT_ENABLED_STATE_DISABLED,
                            PackageManager.DONT_KILL_APP);
                }
            }
            call.resolve();
        } catch (RuntimeException error) {
            call.reject("Cannot switch launcher icon", error);
        }
    }
}
