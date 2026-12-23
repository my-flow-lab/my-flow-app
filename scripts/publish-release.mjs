import { execFileSync } from "node:child_process";

const [kind = "patch", ...extra] = process.argv.slice(2);
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();

if (!["patch", "minor", "major"].includes(kind) || extra.length) {
  throw Error("Usage: bun run release [patch|minor|major]");
}

if (git("branch", "--show-current") !== "main" || git("status", "--porcelain")) {
  throw Error("Commit your changes on main before publishing.");
}

const commit = git("rev-parse", "HEAD");
const tag = kind + "-" + commit.slice(0, 12);
execFileSync(
  "git",
  ["push", "--atomic", "origin", commit + ":refs/heads/main", commit + ":refs/tags/" + tag],
  { stdio: "inherit" },
);
console.log("Release tag: " + tag + ". For retries, re-run the workflow in GitHub Actions.");
