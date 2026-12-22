import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";

// Node imports the proxy before Rsbuild creates the client bundle. Bun loads .env itself.
if (!process.versions.bun && existsSync(".env")) loadEnvFile(".env");
