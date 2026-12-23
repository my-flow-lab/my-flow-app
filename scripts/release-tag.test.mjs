import { expect, test } from "bun:test";
import { tagKind } from "./release-tag.mjs";
import { planVersion } from "./build-apk.mjs";

test("release tags select the version increment", () => {
  expect(tagKind("minor-003")).toBe("minor");
  expect(tagKind("patch-123abcdef")).toBe("patch");
  expect(tagKind("major-001")).toBe("major");
  expect(tagKind("v1.2.0")).toBeNull();
  expect(() => tagKind("minor-")).toThrow();
});

test("a new release advances the tagged version and Android code", () => {
  const plan = planVersion(process.cwd(), "minor", { version: "2.3.4", code: 1000000 });
  expect(plan.next).toBe("2.4.0");
  expect(plan.changes.some(({ after }) => after.includes("versionCode 1000001"))).toBe(true);
});
