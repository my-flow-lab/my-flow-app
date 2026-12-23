import { execFileSync } from "node:child_process";
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { planVersion } from "./build-apk.mjs";

const stable = /^v(?:0|[1-9]\d{0,6})(?:\.(?:0|[1-9]\d{0,6})){2}$/;

export function tagKind(tag) {
  if (stable.test(tag)) return null;
  const match = /^(major|minor|patch)(?:[-/][A-Za-z0-9][A-Za-z0-9._-]*)?$/.exec(tag);
  if (!match) throw Error("Expected major, minor, patch, minor-001 or vX.Y.Z");
  return match[1];
}

export function prepareTag(cwd, tag, repository, runId) {
  const git = (...args) => execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
  const read = (name) => readFileSync(join(cwd, name), "utf8");
  const config = JSON.parse(read("release.json"));
  const current = JSON.parse(read("package.json")).version;
  const kind = tagKind(tag);
  if (!repository || (config.repository && config.repository !== repository))
    throw Error("Check repository in release.json");
  if (!kind) {
    if (tag !== "v" + current || !stable.test("v" + config.nativeVersion))
      throw Error("Check tag, package.json and nativeVersion");
    if (!config.repository) {
      config.repository = repository;
      writeFileSync(join(cwd, "release.json"), JSON.stringify(config, null, 2) + "\n");
    }
    return { tag, base: "v" + config.nativeVersion, push: false };
  }

  if (!/^\d+$/.test(runId) || !stable.test("v" + current)) throw Error("Invalid release inputs");
  const subject = "Potok release run " + runId;
  // A retry after pushing the version tag must reuse the same commit and version.
  const tags = git(
    "tag",
    "--list",
    "v*",
    "--sort=-version:refname",
    "--format=%(refname:strip=2) %(subject)",
  )
    .split("\n")
    .map((line) => line.split(" ")[0])
    .filter((name) => stable.test(name));
  const previous = tags.find(
    (name) => git("log", "-1", "--format=%s", "refs/tags/" + name) === subject,
  );
  if (previous) {
    if (git("rev-parse", "refs/tags/" + previous + "^") !== git("rev-parse", "HEAD"))
      throw Error("Release run belongs to a different source commit");
    git("checkout", "--detach", "refs/tags/" + previous);
    return { tag: previous, base: previous, push: false };
  }

  const latest = tags[0];
  const version =
    latest && latest.slice(1).localeCompare(current, "en", { numeric: true }) > 0
      ? latest.slice(1)
      : current;
  const code = latest
    ? Number(
        git("show", "refs/tags/" + latest + ":android/app/build.gradle").match(
          /^\s*versionCode\s+(\d+)\b/m,
        )?.[1],
      )
    : 0;
  const plan = planVersion(cwd, kind, { version, code, repository });
  for (const change of plan.changes) writeFileSync(change.file, change.after);
  // Only release metadata goes into this detached commit. The branch is untouched.
  const files = plan.changes.map((change) => relative(cwd, change.file));
  git(
    "-c",
    "user.name=github-actions[bot]",
    "-c",
    "user.email=41898282+github-actions[bot]@users.noreply.github.com",
    "commit",
    "-m",
    subject,
    "--only",
    "--",
    ...files,
  );
  return { tag: "v" + plan.next, base: "v" + plan.next, push: true };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { GITHUB_REF_NAME, GITHUB_REPOSITORY, GITHUB_RUN_ID, GITHUB_ENV } = process.env;
  const result = prepareTag(process.cwd(), GITHUB_REF_NAME, GITHUB_REPOSITORY, GITHUB_RUN_ID);
  console.log(GITHUB_REF_NAME + " → " + result.tag);
  appendFileSync(
    GITHUB_ENV,
    `RELEASE_TAG=${result.tag}\nBASE=${result.base}\nPUSH_TAG=${result.push}\n`,
  );
}
