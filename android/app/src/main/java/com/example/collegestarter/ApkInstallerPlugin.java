package com.example.collegestarter;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.activity.result.ActivityResult;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.ActivityCallback;
import java.io.*;
import java.net.URL;
import java.security.MessageDigest;
import java.util.Arrays;
import java.util.concurrent.atomic.AtomicBoolean;
import javax.net.ssl.HttpsURLConnection;

@CapacitorPlugin(name = "ApkInstaller")
public class ApkInstallerPlugin extends Plugin {
    private static final AtomicBoolean busy = new AtomicBoolean();
    private static final long LIMIT = 250L * 1024 * 1024;

    private static class InstallFailure extends IOException {
        final String code;

        InstallFailure(String code) {
            this.code = code;
        }
    }

    @PluginMethod
    public void getInstalledVersion(PluginCall call) {
        try {
            PackageInfo info = getContext().getPackageManager().getPackageInfo(getContext().getPackageName(), 0);
            JSObject result = new JSObject();
            result.put("version", info.versionName);
            call.resolve(result);
        } catch (PackageManager.NameNotFoundException error) {
            call.reject("Installed version unavailable");
        }
    }

    private HttpsURLConnection connect(String tag) throws IOException {
        URL url = new URL("https://github.com/" + BuildConfig.RELEASE_REPO
                + "/releases/download/" + tag + "/Potok.apk");
        for (int attempt = 0; attempt < 5; attempt++) {
            String host = url.getHost();
            if (!"https".equals(url.getProtocol()) || !(host.equals("github.com")
                    || host.equals("release-assets.githubusercontent.com")
                    || host.equals("objects.githubusercontent.com"))) throw new IOException();
            HttpsURLConnection connection = (HttpsURLConnection) url.openConnection();
            connection.setInstanceFollowRedirects(false);
            connection.setConnectTimeout(12000);
            connection.setReadTimeout(30000);
            connection.setRequestProperty("Accept-Encoding", "identity");
            try {
                int status = connection.getResponseCode();
                if (status == 200) return connection;
                String location = connection.getHeaderField("Location");
                if (status < 300 || status >= 400 || location == null) throw new IOException();
                url = new URL(url, location);
            } catch (IOException error) {
                connection.disconnect();
                throw error;
            }
            connection.disconnect();
        }
        throw new IOException();
    }

    private void download(File file, String tag, long expected) throws IOException {
        HttpsURLConnection connection = connect(tag);
        try (InputStream input = connection.getInputStream();
             FileOutputStream output = new FileOutputStream(file)) {
            byte[] buffer = new byte[65536];
            long total = 0;
            int previous = -1;
            for (int count; (count = input.read(buffer)) != -1;) {
                total += count;
                if (total > expected) throw new InstallFailure("APK_SIZE_MISMATCH");
                output.write(buffer, 0, count);
                int progress = (int) (total * 100 / expected);
                if (progress != previous) {
                    JSObject event = new JSObject();
                    event.put("percent", progress);
                    notifyListeners("progress", event);
                    previous = progress;
                }
            }
            if (total != expected) throw new InstallFailure("APK_SIZE_MISMATCH");
        } finally {
            connection.disconnect();
        }
    }

    @SuppressWarnings("deprecation")
    private String verificationError(File file, String version, String checksum) throws Exception {
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        try (InputStream input = new FileInputStream(file)) {
            byte[] buffer = new byte[65536];
            for (int count; (count = input.read(buffer)) != -1;) digest.update(buffer, 0, count);
        }
        StringBuilder hex = new StringBuilder();
        for (byte value : digest.digest()) hex.append(String.format("%02x", value & 255));
        if (!checksum.contentEquals(hex)) return "APK_CHECKSUM_MISMATCH";

        PackageManager manager = getContext().getPackageManager();
        String id = getContext().getPackageName();
        int flags = Build.VERSION.SDK_INT >= 28 ? PackageManager.GET_SIGNING_CERTIFICATES
                : PackageManager.GET_SIGNATURES;
        PackageInfo apk = manager.getPackageArchiveInfo(file.getPath(), flags);
        PackageInfo current = manager.getPackageInfo(id, flags);
        if (apk == null) return "APK_INVALID";
        if (!id.equals(apk.packageName)) return "APK_PACKAGE_MISMATCH";
        if (!version.equals(apk.versionName)) return "APK_VERSION_MISMATCH";
        if (Build.VERSION.SDK_INT >= 28) {
            if (apk.getLongVersionCode() <= current.getLongVersionCode()) return "APK_VERSION_CODE";
            if (apk.signingInfo == null || current.signingInfo == null
                    || apk.signingInfo.getApkContentsSigners().length == 0
                    || !Arrays.equals(current.signingInfo.getApkContentsSigners(),
                            apk.signingInfo.getApkContentsSigners())) return "APK_SIGNATURE_MISMATCH";
        } else {
            if (apk.versionCode <= current.versionCode) return "APK_VERSION_CODE";
            if (apk.signatures == null || apk.signatures.length == 0
                    || !Arrays.equals(current.signatures, apk.signatures)) return "APK_SIGNATURE_MISMATCH";
        }
        return null;
    }

    @PluginMethod
    public void install(PluginCall call) {
        String tag = call.getString("tag", "");
        String checksum = call.getString("checksum", "");
        long size = call.getInt("size", 0);
        if (!tag.matches("v[0-9]{1,7}(\\.[0-9]{1,7}){2}(-beta\\.[0-9]{1,7})?")
                || !checksum.matches("[a-f0-9]{64}") || size <= 0 || size > LIMIT) {
            call.reject("Invalid release", "APK_INVALID_METADATA");
            return;
        }
        if (!busy.compareAndSet(false, true)) {
            call.reject("Busy", "INSTALL_BUSY");
            return;
        }
        new Thread(() -> {
            File directory = new File(getContext().getCacheDir(), "updates");
            File apk = new File(directory, "Potok.apk");
            try {
                if (!directory.isDirectory() && !directory.mkdirs()) {
                    throw new InstallFailure("APK_DOWNLOAD_FAILED");
                }
                String version = tag.substring(1);
                if (apk.length() != size || verificationError(apk, version, checksum) != null) {
                    try {
                        download(apk, tag, size);
                    } catch (InstallFailure error) {
                        throw error;
                    } catch (IOException error) {
                        throw new InstallFailure("APK_DOWNLOAD_FAILED");
                    }
                    String error = verificationError(apk, version, checksum);
                    if (error != null) throw new InstallFailure(error);
                }
                getActivity().runOnUiThread(() -> launch(call, apk));
            } catch (Exception error) {
                apk.delete();
                busy.set(false);
                String code = error instanceof InstallFailure
                        ? ((InstallFailure) error).code : "APK_VERIFICATION_FAILED";
                call.reject("Download or verification failed", code);
            }
        }, "Potok-APK").start();
    }

    @SuppressWarnings("deprecation")
    private void launch(PluginCall call, File apk) {
        try {
            String id = getContext().getPackageName();
            boolean permission = Build.VERSION.SDK_INT >= 26
                    && !getContext().getPackageManager().canRequestPackageInstalls();
            if (permission) {
                Intent intent = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + id));
                getActivity().startActivity(intent);
                JSObject result = new JSObject();
                result.put("permission", true);
                call.resolve(result);
                busy.set(false);
            } else {
                Uri uri = FileProvider.getUriForFile(getContext(), id + ".fileprovider", apk);
                // Request the result from the system installer instead of assuming launch means success.
                Intent intent = new Intent(Intent.ACTION_INSTALL_PACKAGE)
                        .setData(uri)
                        .putExtra(Intent.EXTRA_RETURN_RESULT, true)
                        .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                startActivityForResult(call, intent, "installationResult");
                notifyListeners("installerOpened", new JSObject());
            }
        } catch (RuntimeException error) {
            busy.set(false);
            call.reject("Installer unavailable", "INSTALL_UNAVAILABLE");
        }
    }

    @ActivityCallback
    private void installationResult(PluginCall call, ActivityResult result) {
        busy.set(false);
        if (call == null) return;
        if (result.getResultCode() == Activity.RESULT_OK) {
            JSObject response = new JSObject();
            response.put("permission", false);
            response.put("installed", true);
            call.resolve(response);
        } else if (result.getResultCode() == Activity.RESULT_CANCELED) {
            call.reject("Installation canceled or rejected", "INSTALL_CANCELED");
        } else {
            call.reject("Android installation failed", "INSTALL_FAILED");
        }
    }
}
