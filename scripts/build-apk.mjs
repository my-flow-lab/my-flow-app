import { parseArgs, bump } from "./apk-version.mjs";
import { spawnSync } from "node:child_process";
import { constants, copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { signer } from "./sign-apk.mjs";
import { signingEnvironment } from "./release-signing.mjs";

export { parseArgs, bump } from "./apk-version.mjs";
const script = fileURLToPath(import.meta.url);
const root = fileURLToPath(new URL("../", import.meta.url));

function assemble(cwd, test) {
  const win = process.platform === "win32";
  const env = { ...process.env };
  if (test) {
    env.POTOK_TEST_BUILD = "1";
    for (const key of [
      "POTOK_KEYSTORE",
      "POTOK_KEY_ALIAS",
      "POTOK_STORE_PASSWORD",
      "POTOK_KEY_PASSWORD",
    ])
      delete env[key];
  } else delete env.POTOK_TEST_BUILD;
  const result = spawnSync(
    win ? "cmd.exe" : "npm",
    [...(win ? ["/d", "/c", "npm.cmd"] : []), "run", "android:apk"],
    { cwd, env, stdio: "inherit" },
  );
  if (result.error) throw result.error;
  if (result.status !== 0) throw Error("Ошибка сборки Android");
}

// Сначала проверяем все файлы. Неверный versionCode не должен менять версию в package.json.
export function planVersion(cwd, version, baseline = {}) {
  const changes = [];
  function edit(name, transform) {
    const file = join(cwd, name);
    const before = readFileSync(file, "utf8");
    const after = transform(before);
    changes.push({ file, before, after });
  }
  const json = (src, value) =>
    JSON.stringify(value, null, 2).replaceAll("\n", src.includes("\r\n") ? "\r\n" : "\n") +
    (src.match(/\r?\n$/)?.[0] ?? "");
  const current = JSON.parse(readFileSync(join(cwd, "package.json"), "utf8")).version;
  const next = bump(baseline.version ?? current, version);
  edit("package.json", (src) => json(src, { ...JSON.parse(src), version: next }));
  edit("package-lock.json", (src) => {
    const lock = JSON.parse(src);
    lock.version = lock.packages[""].version = next;
    return json(src, lock);
  });
  edit("release.json", (src) => {
    const config = JSON.parse(src);
    if (baseline.repository) config.repository = baseline.repository;
    return json(src, { ...config, nativeVersion: next });
  });
  let code;
  edit("android/app/build.gradle", (src) => {
    const codeField = /^(\s*versionCode\s+)(\d+)\b/m;
    const nameField = /^(\s*versionName\s+)"[^"]+"/m;
    code = Math.max(Number(src.match(codeField)?.[2]), baseline.code ?? 0);
    if (!Number.isInteger(code) || code < 1 || code >= 2100000000 || !nameField.test(src))
      throw Error("Проверь versionCode и versionName в android/app/build.gradle");
    return src
      .replace(codeField, (_, prefix) => prefix + (code + 1))
      .replace(nameField, (_, prefix) => prefix + '"' + next + '"');
  });
  return { changes, current, next, code };
}

export function buildApk(args, cwd = root, run = assemble) {
  const { version, dryRun, test } = parseArgs(args);
  const { changes, current, next, code } = planVersion(cwd, version);
  const suffix = test ? "-unsigned" : "";
  const output = join(cwd, "release-output", "Potok-" + next + (test ? "-test" : "") + ".apk");
  if (test) console.warn("Тестовая подпись Android. Не публикуй этот APK.");
  else if (run === assemble) signingEnvironment(cwd);
  console.log(current + " → " + next + "  ·  versionCode " + code + " → " + (code + 1));
  console.log(output);
  if (dryRun) return;
  const tool = test ? signer(cwd, true) : null;
  const written = [];
  try {
    for (const change of changes) {
      writeFileSync(change.file, change.after);
      written.push(change);
    }
    run(cwd, test);
    mkdirSync(join(cwd, "release-output"), { recursive: true });
    const input = join(
      cwd,
      "android/app/build/outputs/apk/release",
      "app-release" + suffix + ".apk",
    );
    if (tool) tool.sign(input, output);
    else copyFileSync(input, output, constants.COPYFILE_EXCL);
  } catch (error) {
    // При откате сохраняем ручные правки, сделанные во время сборки.
    for (const { file, before, after } of written.reverse()) {
      if (readFileSync(file, "utf8") === after) writeFileSync(file, before);
      else console.warn("Файл изменился во время сборки, проверь версию:", file);
    }
    throw error;
  }
  console.log("Готово:", output);
}

if (process.argv[1] && resolve(process.argv[1]) === script) {
  try {
    buildApk(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
