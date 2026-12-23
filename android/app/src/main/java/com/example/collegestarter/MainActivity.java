package com.example.collegestarter;

import android.os.Bundle;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    static volatile boolean visible;
    @Override
    public void onStart() {
        super.onStart();
        visible = true;
    }
    @Override
    public void onStop() {
        visible = false;
        super.onStop();
    }

    @Override
    protected void onNewIntent(android.content.Intent intent) {
        setIntent(intent);
        super.onNewIntent(intent);
        if (getBridge() != null)
            getBridge().triggerWindowJSEvent("potok-widget");
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(GradeChecksPlugin.class);
        registerPlugin(PotokWidgetsPlugin.class);
        registerPlugin(DiaryVaultPlugin.class);
        registerPlugin(LauncherIconPlugin.class);
        registerPlugin(ApkInstallerPlugin.class);
        super.onCreate(savedInstanceState);
        if (getBridge() == null)
            return;

        WebView webView = getBridge().getWebView();
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (webView.canGoBack()) {
                    webView.goBack();
                    return;
                }
                setEnabled(false);
                try {
                    getOnBackPressedDispatcher().onBackPressed();
                } finally {
                    setEnabled(true);
                }
            }
        });
    }
}
