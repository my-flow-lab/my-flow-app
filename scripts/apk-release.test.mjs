import { expect, test } from "bun:test";
import { selectApk } from "../src/updates/apk-release.util";
import welcome from "../android/app/src/main/assets/welcome.json";

const asset = { name: "Potok.apk", size: 12500000, digest: "sha256:" + "a".repeat(64) };
const stable = { draft: false, prerelease: false, tag_name: "v1.10.0", assets: [asset] };
const beta = { ...stable, prerelease: true, tag_name: "v1.11.0-beta.2" };

test("select the newest eligible APK even when a web release is first", () => {
  const data = [
    { ...stable, tag_name: "v2.0.0", assets: [] },
    beta,
    stable,
    { ...stable, draft: true, tag_name: "v3.0.0" },
  ];
  expect(selectApk(data, "1.9.9", "stable")?.tag).toBe("v1.10.0");
  expect(selectApk(data, "1.9.9", "beta")?.tag).toBe(beta.tag_name);
  expect(selectApk(data, "1.11.0", "beta")).toBeNull();
  expect(selectApk([stable], "1.10.0-beta.3", "stable")?.tag).toBe(stable.tag_name);
});
test("reject malformed assets and unexpected tags", () => {
  for (const bad of [{ digest: "" }, { size: 0 }, { size: 300000000 }, { size: 1.5 }]) {
    expect(() =>
      selectApk([{ ...stable, assets: [{ ...asset, ...bad }] }], "1.0.0", "stable"),
    ).toThrow();
  }
  expect(selectApk([{ ...stable, tag_name: "v1.10.0/../apk" }], "1.0.0", "stable")).toBeNull();
});
test("welcome animation has valid parent references and bezier handles", () => {
  expect(welcome.op / welcome.fr).toBe(1.6);
  for (const layer of welcome.layers) {
    if (layer.parent) expect(welcome.layers.some((item) => item.ind === layer.parent)).toBe(true);
    for (const shape of layer.shapes.filter((shape) => shape.ty === "sh")) {
      const { v, i, o } = shape.ks.k;
      expect(v.length).toBe(i.length);
      expect(v.length).toBe(o.length);
    }
  }
});
