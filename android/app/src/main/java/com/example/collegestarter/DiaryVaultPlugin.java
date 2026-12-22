package com.example.collegestarter;

import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.AtomicFile;
import android.webkit.CookieManager;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import org.json.JSONObject;

@CapacitorPlugin(name = "DiaryVault")
public class DiaryVaultPlugin extends Plugin {
    private static final String ALIAS = "potok.diary.v1";
    private static final String ORIGIN = BuildConfig.DIARY_ORIGIN;
    private static final String URL = ORIGIN + "/services/security/account-settings";
    private AtomicFile file() {
        return new AtomicFile(new File(getContext().getNoBackupFilesDir(), ALIAS));
    }
    private static KeyStore store() throws Exception {
        KeyStore ks = KeyStore.getInstance("AndroidKeyStore");
        ks.load(null);
        return ks;
    }
    private static SecretKey key() throws Exception {
        SecretKey existing = (SecretKey) store().getKey(ALIAS, null);
        if (existing != null)
            return existing;
        KeyGenerator generator = KeyGenerator.getInstance("AES", "AndroidKeyStore");
        generator.init(new KeyGenParameterSpec
                        .Builder(ALIAS,
                                KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                        .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                        .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                        .build());
        return generator.generateKey();
    }
    @PluginMethod
    public void write(PluginCall call) {
        synchronized (DiaryVaultPlugin.class) {
            writeLocked(call);
        }
    }
    private void writeLocked(PluginCall call) {
        try {
            JSONObject payload = new JSONObject();
            payload.put("data", call.getString("data"));
            payload.put("cookies", CookieManager.getInstance().getCookie(URL));
            encrypt(file(), payload);
            call.resolve();
        } catch (Exception e) {
            call.reject("Vault write failed");
        }
    }
    private static void encrypt(AtomicFile target, JSONObject payload) throws Exception {
        FileOutputStream stream = null;
        try {
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.ENCRYPT_MODE, key());
            byte[] data = cipher.doFinal(payload.toString().getBytes(StandardCharsets.UTF_8));
            stream = target.startWrite();
            stream.write(cipher.getIV());
            stream.write(data);
            target.finishWrite(stream);
        } catch (Exception e) {
            if (stream != null)
                target.failWrite(stream);
            throw e;
        }
    }
    static synchronized JSONObject snapshot(android.content.Context context) throws Exception {
        AtomicFile target = new AtomicFile(new File(context.getNoBackupFilesDir(), ALIAS));
        return decrypt(target);
    }
    private static AtomicFile grades(android.content.Context context) {
        return new AtomicFile(new File(context.getNoBackupFilesDir(), ALIAS + ".grades"));
    }
    static synchronized void saveReport(android.content.Context context, JSONObject report)
            throws Exception {
        encrypt(grades(context), report);
    }
    static synchronized JSONObject report(android.content.Context context) {
        try {
            return decrypt(grades(context));
        } catch (Exception missing) {
            return new JSONObject();
        }
    }
    static synchronized void forgetReport(android.content.Context context) {
        grades(context).delete();
    }

    private static JSONObject decrypt(AtomicFile target) throws Exception {
        byte[] data = target.readFully();
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.DECRYPT_MODE, key(), new GCMParameterSpec(128, data, 0, 12));
        return new JSONObject(
                new String(cipher.doFinal(data, 12, data.length - 12), StandardCharsets.UTF_8));
    }
    @PluginMethod
    public void read(PluginCall call) {
        try {
            JSONObject payload;
            try {
                payload = snapshot(getContext());
            } catch (java.io.FileNotFoundException empty) {
                call.resolve(new JSObject());
                return;
            }
            CookieManager jar = CookieManager.getInstance();
            String current = jar.getCookie(URL);
            for (String cookie : payload.optString("cookies", "").split(";\\s*")) {
                int i = cookie.indexOf('=');
                if (i <= 0)
                    continue;
                String name = cookie.substring(0, i + 1);
                if (current == null || !("; " + current).contains("; " + name))
                    jar.setCookie(ORIGIN, cookie + "; Path=/; Secure; HttpOnly");
            }
            JSObject result = new JSObject();
            result.put("data", payload.getString("data"));
            call.resolve(result);
        } catch (Exception e) {
            call.reject("Vault read failed");
        }
    }
    @PluginMethod
    public void clear(PluginCall call) {
        GradeJob.disable(getContext());
        GradeJob.clearTest(getContext());
        synchronized (DiaryVaultPlugin.class) {
            clearLocked(call);
        }
    }
    private void clearLocked(PluginCall call) {
        try {
            file().delete();
            store().deleteEntry(ALIAS);
            call.resolve();
        } catch (Exception e) {
            call.reject("Vault cleanup failed");
        }
    }
}
