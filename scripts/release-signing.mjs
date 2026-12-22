import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { isAbsolute, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(import.meta.url);
const root = fileURLToPath(new URL("../", import.meta.url));
const fields = ["POTOK_KEYSTORE", "POTOK_KEY_ALIAS", "POTOK_STORE_PASSWORD", "POTOK_KEY_PASSWORD"];

export function signingEnvironment(cwd, env = process.env) {
  if (fields.some((key) => env[key])) {
    if (
      !fields.every((key) => env[key]) ||
      !isAbsolute(env.POTOK_KEYSTORE) ||
      !existsSync(env.POTOK_KEYSTORE)
    )
      throw Error("Проверьте все четыре переменные POTOK_* и абсолютный путь к хранилищу.");
    return env;
  }

  const dir = join(cwd, ".local", "signing");
  const store = join(dir, "potok-release.jks");
  const sealed = join(dir, "passwords.dpapi");
  if (process.platform !== "win32" || !existsSync(store) || !existsSync(sealed))
    throw Error("Нет ключа релиза. Настройте POTOK_* по RELEASE.md или используйте --test.");

  // The decrypted values go through a private pipe, never through command line arguments.
  const powershell = join(
    process.env.SystemRoot,
    "System32",
    "WindowsPowerShell",
    "v1.0",
    "powershell.exe",
  );
  const decode = [
    "$ErrorActionPreference='Stop'",
    "Add-Type -AssemblyName System.Security",
    "$data=[IO.File]::ReadAllBytes($env:POTOK_DPAPI_FILE)",
    "$bytes=[Security.Cryptography.ProtectedData]::Unprotect($data,$null,'CurrentUser')",
    "[Console]::Write([Text.Encoding]::UTF8.GetString($bytes))",
  ].join("; ");
  let passwords;
  try {
    passwords = execFileSync(powershell, ["-NoProfile", "-NonInteractive", "-Command", decode], {
      env: { ...env, POTOK_DPAPI_FILE: sealed },
      encoding: "utf8",
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"],
    }).split("\n");
  } catch {
    throw Error(
      "Не удалось открыть пароли подписи. Используйте исходный профиль Windows или резервную копию.",
    );
  }
  if (passwords.length !== 2 || passwords.some((value) => !value))
    throw Error("Повреждены данные подписи.");
  return {
    ...env,
    POTOK_KEYSTORE: store,
    POTOK_KEY_ALIAS: "potok-release",
    POTOK_STORE_PASSWORD: passwords[0],
    POTOK_KEY_PASSWORD: passwords[1],
  };
}

export function signingSecrets(env) {
  return {
    ANDROID_STORE_PASSWORD: env.POTOK_STORE_PASSWORD,
    ANDROID_KEY_ALIAS: env.POTOK_KEY_ALIAS,
    ANDROID_KEY_PASSWORD: env.POTOK_KEY_PASSWORD,
    ANDROID_KEYSTORE_BASE64: readFileSync(env.POTOK_KEYSTORE, "base64"),
  };
}

function copySecret(name, env) {
  if (process.platform !== "win32") throw Error("Копирование доступно в Windows.");
  const values = signingSecrets(env);
  if (!Object.hasOwn(values, name))
    throw Error("Укажите одно из имён " + Object.keys(values).join(", "));
  const powershell = join(
    process.env.SystemRoot,
    "System32",
    "WindowsPowerShell",
    "v1.0",
    "powershell.exe",
  );
  // Only the requested value goes to stdin. Exclude it from Windows history and cloud sync.
  const copy = [
    "$ErrorActionPreference='Stop'",
    "Add-Type -AssemblyName System.Windows.Forms",
    "$data=New-Object Windows.Forms.DataObject",
    "$data.SetText([Console]::In.ReadToEnd())",
    "$data.SetData('ExcludeClipboardContentFromMonitorProcessing', [IO.MemoryStream]::new([byte[]](1,0,0,0)))",
    "[Windows.Forms.Clipboard]::SetDataObject($data,$true,5,100)",
  ].join("; ");
  execFileSync(powershell, ["-NoProfile", "-NonInteractive", "-STA", "-Command", copy], {
    input: values[name],
    windowsHide: true,
    stdio: ["pipe", "ignore", "inherit"],
  });
  console.log(name + " скопирован. Вставьте в поле Secret.");
}

function upload(repository, env) {
  if (!/^[a-zA-Z0-9-]+\/[a-zA-Z0-9_.-]+$/.test(repository))
    throw Error("Укажите репозиторий в формате owner/repo.");
  const target = ["--repo", "github.com/" + repository, "--env", "release"];
  for (const [name, input] of Object.entries(signingSecrets(env))) {
    execFileSync("gh", ["secret", "set", name, ...target], {
      input,
      stdio: ["pipe", "ignore", "inherit"],
    });
    console.log("Загружен", name);
  }
}

function backup(destination, env) {
  if (!destination || !isAbsolute(destination) || existsSync(destination))
    throw Error("Укажите новый абсолютный путь для резервной копии .p12.");
  // keytool asks for a new portable password on the user's own terminal.
  execFileSync(
    "keytool",
    [
      "-importkeystore",
      "-srckeystore",
      env.POTOK_KEYSTORE,
      "-srcstorepass:env",
      "POTOK_STORE_PASSWORD",
      "-srckeypass:env",
      "POTOK_KEY_PASSWORD",
      "-srcalias",
      env.POTOK_KEY_ALIAS,
      "-deststoretype",
      "PKCS12",
      "-destkeystore",
      destination,
    ],
    { env, stdio: "inherit" },
  );
}

if (process.argv[1] && resolve(process.argv[1]) === script) {
  try {
    const [action, target] = process.argv.slice(2);
    const env = signingEnvironment(root);
    if (action === "github") upload(target ?? "", env);
    else if (action === "copy") copySecret(target, env);
    else if (action === "backup") backup(target, env);
    else throw Error("Укажите copy <имя секрета>, github owner/repo или backup <путь к .p12>.");
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
