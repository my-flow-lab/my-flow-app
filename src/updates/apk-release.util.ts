import type { Channel } from "./channel.util";
import { compareVersions } from "./release.service";

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function splitVersion(version: string) {
  const [base, beta] = version.split("-beta.");
  return { base, order: beta === undefined ? Infinity : Number(beta) };
}

function compare(left: string, right: string) {
  const a = splitVersion(left);
  const b = splitVersion(right);
  return compareVersions(a.base, b.base) || (a.order === b.order ? 0 : a.order - b.order);
}

export function selectApk(data: unknown, current: string, channel: Channel) {
  if (!Array.isArray(data)) throw Error("Invalid release list");
  let best: { kind: "apk"; version: string; tag: string; checksum: string; size: number } | null =
    null;
  for (const release of data) {
    if (!record(release) || release.draft !== false || typeof release.tag_name !== "string")
      continue;
    const tag = release.tag_name;
    if (!/^v(?:0|[1-9]\d{0,6})(?:\.(?:0|[1-9]\d{0,6})){2}(?:-beta\.\d{1,7})?$/.test(tag)) continue;
    const beta = tag.includes("-beta.");
    if (release.prerelease !== beta || (beta && channel !== "beta")) continue;
    const version = tag.slice(1);
    if (compare(version, best?.version ?? current) <= 0 || !Array.isArray(release.assets)) continue;
    const apk: unknown = release.assets.find(
      (asset: unknown) => record(asset) && asset.name === "Potok.apk",
    );
    if (!apk) continue;
    if (
      !record(apk) ||
      typeof apk.size !== "number" ||
      !Number.isSafeInteger(apk.size) ||
      apk.size <= 0 ||
      apk.size > 250 * 1024 * 1024 ||
      typeof apk.digest !== "string" ||
      !/^sha256:[a-f0-9]{64}$/.test(apk.digest)
    )
      throw Error("Invalid APK metadata");
    best = { kind: "apk", version, tag, size: apk.size, checksum: apk.digest.slice(7) };
  }
  return best;
}
