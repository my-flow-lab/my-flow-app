import { execFileSync } from "node:child_process";
import {
  constants,
  copyFileSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
} from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { signingEnvironment } from "./release-signing.mjs";

const script = fileURLToPath(import.meta.url);
const root = fileURLToPath(new URL("../", import.meta.url));

export function signer(cwd, test, env = process.env) {
  const properties = join(cwd, "android/local.properties");
  const local =
    existsSync(properties) &&
    readFileSync(properties, "utf8")
      .match(/^sdk\.dir=(.+)$/m)?.[1]
      .trim()
      .replace(/\\([\\:])/g, "$1");
  const sdk = local || env.ANDROID_HOME || env.ANDROID_SDK_ROOT;
  if (!sdk) throw Error("Укажи ANDROID_HOME или sdk.dir в android/local.properties");
  const tools = join(sdk, "build-tools");
  const jar = readdirSync(tools)
    .filter((v) => /^\d+\.\d+\.\d+$/.test(v))
    .sort((a, b) => b.localeCompare(a, "en", { numeric: true }))
    .map((v) => join(tools, v, "lib", "apksigner.jar"))
    .find((file) => existsSync(file));
  if (!jar) throw Error("Установи Android SDK Build-Tools");
  const java = env.JAVA_HOME ? join(env.JAVA_HOME, "bin", "java") : "java";
  const store = test ? join(homedir(), ".android", "debug.keystore") : env.POTOK_KEYSTORE;
  if (!store || !existsSync(store))
    throw Error(test ? "Не найден ~/.android/debug.keystore" : "Укажи POTOK_KEYSTORE");
  const alias = test ? "androiddebugkey" : env.POTOK_KEY_ALIAS;
  if (!test && (!alias || !env.POTOK_STORE_PASSWORD || !env.POTOK_KEY_PASSWORD))
    throw Error("Нужны POTOK_KEY_ALIAS, POTOK_STORE_PASSWORD и POTOK_KEY_PASSWORD");
  const run = (args) => execFileSync(java, ["-jar", jar, ...args], { env, stdio: "inherit" });
  const verify = (file) => run(["verify", "--print-certs", file]);
  return {
    verify,
    sign(input, output) {
      const dir = mkdtempSync(join(tmpdir(), "potok-sign-"));
      try {
        const signed = join(dir, "signed.apk");
        run([
          "sign",
          "--ks",
          store,
          "--ks-key-alias",
          alias,
          "--ks-pass",
          test ? "pass:android" : "env:POTOK_STORE_PASSWORD",
          "--key-pass",
          test ? "pass:android" : "env:POTOK_KEY_PASSWORD",
          "--out",
          signed,
          input,
        ]);
        verify(signed);
        copyFileSync(signed, output, constants.COPYFILE_EXCL);
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    },
  };
}

if (process.argv[1] && resolve(process.argv[1]) === script) {
  try {
    const args = process.argv.slice(2);
    if (args.some((arg) => !["--test", "--dry-run"].includes(arg)))
      throw Error("bun run sign:apk [--test] [--dry-run]");
    const test = args.includes("--test");
    const { version } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
    const base = join(root, "release-output", "Potok-" + version);
    const input = base + "-unsigned.apk";
    const output = base + (test ? "-test.apk" : ".apk");
    if (!existsSync(input)) throw Error("Нет файла " + input);
    if (existsSync(output)) throw Error("Файл уже существует: " + output);
    const tool = signer(root, test, test ? process.env : signingEnvironment(root));
    console.log(test ? "Тестовая подпись, только для разработки" : "Релизная подпись");
    console.log(input + " → " + output);
    if (!args.includes("--dry-run")) {
      tool.sign(input, output);
      console.log("Подпись проверена:", output);
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
