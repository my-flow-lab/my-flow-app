const usage = "bun run build:apk [--version patch|minor|major|merge] [--test] [--dry-run]";

// Старые команды используют merge как синоним major. Оставляем совместимость с ними.
export function parseArgs(args) {
  let version,
    dryRun = false,
    test = false;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--dry-run") dryRun = true;
    else if (arg === "--test") test = true;
    else if (arg === "--version" || arg.startsWith("--version=")) {
      if (version) throw Error(usage);
      version = arg === "--version" ? args[++i] : arg.slice(10);
      if (!["patch", "minor", "major", "merge"].includes(version)) throw Error(usage);
    } else throw Error(usage);
  }
  return { version: version === "merge" ? "major" : (version ?? "patch"), dryRun, test };
}

export function bump(current, kind) {
  if (!/^(0|[1-9]\d{0,6})(\.(0|[1-9]\d{0,6})){2}$/.test(current))
    throw Error("Некорректная версия в package.json");
  const parts = current.split(".").map(Number);
  const index = ["major", "minor", "patch"].indexOf(kind);
  if (index < 0 || ++parts[index] > 9999999) throw Error(usage);
  return parts.fill(0, index + 1).join(".");
}
