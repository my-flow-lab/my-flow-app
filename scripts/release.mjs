import { readFileSync, writeFileSync } from "node:fs";
import { createHash, createPrivateKey, createPublicKey, sign } from "node:crypto";

const { repository, nativeVersion: native } = JSON.parse(readFileSync("release.json"));
const { version } = JSON.parse(readFileSync("package.json"));
const tag = "v" + version;

if (
  !/^v(0|[1-9]\d{0,6})(\.(0|[1-9]\d{0,6})){2}$/.test(tag) ||
  (process.env.RELEASE_TAG ?? process.env.GITHUB_REF_NAME) !== tag ||
  repository !== process.env.GITHUB_REPOSITORY ||
  !readFileSync("android/app/build.gradle", "utf8").includes('versionName "' + native + '"')
)
  throw Error("Check release.json, package.json, repository, tag and Android versionName");

const key = createPrivateKey(process.env.OTA_PRIVATE_KEY);
const publicKey = createPublicKey(key).export({ format: "der", type: "spki" }).toString("base64");

if (
  key.asymmetricKeyType !== "rsa" ||
  key.asymmetricKeyDetails.modulusLength < 2048 ||
  publicKey !== process.env.PUBLIC_OTA_KEY
)
  throw Error("OTA keys do not match");

const zip = readFileSync("potok-web.zip");
if (!zip.length || zip.length > 30 * 1024 * 1024) throw Error("Check bundle size");
const sha256 = createHash("sha256").update(zip).digest("hex");
const message = Buffer.from(JSON.stringify({ repository, tag, native, sha256 }));
const signature = sign("sha256", message, key).toString("base64");

writeFileSync(
  "notes.md",
  [
    "Мой Поток " + version,
    "",
    "[Скачать APK для Android](https://github.com/" +
      repository +
      "/releases/download/v" +
      native +
      "/Potok.apk)",
    "",
    "Веб-обновление для установленной версии Android-приложения " + native + ".",
    "",
    "<!-- potok-v1:" + message.toString("base64") + "." + signature + " -->",
  ].join("\n"),
);
