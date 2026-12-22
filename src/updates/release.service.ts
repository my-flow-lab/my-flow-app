const stable = /^(0|[1-9]\d{0,6})\.(0|[1-9]\d{0,6})\.(0|[1-9]\d{0,6})$/;

export function compareVersions(a: string, b: string) {
  if (!stable.test(a) || !stable.test(b)) throw Error("Invalid release version");
  const parts = b.split(".").map(Number);
  for (const [i, n] of a.split(".").entries()) {
    const difference = Number(n) - parts[i];
    if (difference) return difference;
  }
  return 0;
}

type GithubRelease = {
  draft: boolean;
  prerelease: boolean;
  tag_name: string;
  body: string;
  assets: { name: string; size: number; digest?: string }[];
};

const bytes = (base64: string) => Uint8Array.from(atob(base64), (ch) => ch.charCodeAt(0));

export async function inspectRelease(
  release: GithubRelease,
  publicKey: string,
  repository: string,
  current: string,
  native: string,
) {
  const tag = release.tag_name;
  if (
    release.draft !== false ||
    release.prerelease !== false ||
    !tag.startsWith("v") ||
    compareVersions(tag.slice(1), current) <= 0
  )
    return null;
  const match = release.body?.match(/<!-- potok-v1:([A-Za-z0-9+/=]+)\.([A-Za-z0-9+/=]+) -->/);
  if (!match) throw Error("Missing signature");
  const data = bytes(match[1]);
  const key = await crypto.subtle.importKey(
    "spki",
    bytes(publicKey),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["verify"],
  );
  if (!(await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, bytes(match[2]), data)))
    throw Error("Invalid signature");
  const manifest = JSON.parse(new TextDecoder().decode(data));
  if (
    manifest.repository !== repository ||
    manifest.tag !== tag ||
    !/^[0-9a-f]{64}$/.test(manifest.sha256) ||
    compareVersions(manifest.native, tag.slice(1)) > 0
  )
    throw Error("Invalid release");
  const root = "https://github.com/" + repository + "/releases/";
  const compatibility = compareVersions(manifest.native, native);
  if (compatibility < 0) return null;
  if (compatibility > 0)
    return { kind: "native" as const, url: root + "tag/" + tag, version: tag.slice(1) };
  const zip = release.assets.find((asset) => asset.name === "potok-web.zip");
  if (
    !zip ||
    zip.size <= 0 ||
    zip.size > 30 * 1024 * 1024 ||
    (zip.digest && zip.digest !== "sha256:" + manifest.sha256)
  )
    throw Error("Invalid asset");
  return {
    kind: "web" as const,
    url: root + "download/" + tag + "/potok-web.zip",
    version: tag.slice(1),
    checksum: String(manifest.sha256),
  };
}
