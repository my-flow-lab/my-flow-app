import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { signingEnvironment } from "./release-signing.mjs";
import { signer } from "./sign-apk.mjs";
import { join } from "node:path";

const cwd = fileURLToPath(new URL("../android/", import.meta.url));
const windows = process.platform === "win32";
const root = fileURLToPath(new URL("../", import.meta.url));
const test = process.env.POTOK_TEST_BUILD === "1";
const env = test ? process.env : signingEnvironment(root);
const tool = test ? null : signer(root, false, env);

const result = windows
  ? spawnSync("cmd.exe", ["/d", "/c", "gradlew.bat", ":app:assembleRelease"], {
      cwd,
      env,
      stdio: "inherit",
    })
  : spawnSync("./gradlew", [":app:assembleRelease"], { cwd, env, stdio: "inherit" });

if (result.error) {
  console.error(result.error.message);
  process.exitCode = 1;
} else {
  process.exitCode = result.status ?? 1;
  if (result.status === 0) {
    const name = test ? "app-release-unsigned.apk" : "app-release.apk";
    tool?.verify(join(cwd, "app/build/outputs/apk/release", name));
    console.log("APK: android/app/build/outputs/apk/release/" + name);
  }
}
