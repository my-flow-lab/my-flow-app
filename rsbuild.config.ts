import "./server/load-env";
import { serveVk } from "./server/vk.service";
import { diaryProxy } from "./server/diary.service";
import { defineConfig } from "@rsbuild/core";
import { pluginReact } from "@rsbuild/plugin-react";

export default defineConfig({
  server: {
    setup({ server }) {
      server.middlewares.use((req, res, next) => {
        if (!serveVk(req, res)) next();
      });
      server.middlewares.use(diaryProxy);
    },
  },
  source: {
    entry: { index: "./src/main.tsx" },
    define: {
      "import.meta.env.PUBLIC_OTA_KEY": JSON.stringify(process.env.PUBLIC_OTA_KEY ?? ""),
      "import.meta.env.PUBLIC_OTA_REPO": JSON.stringify(process.env.PUBLIC_OTA_REPO ?? ""),
      "process.env.PUBLIC_DIARY_ORIGIN": JSON.stringify(process.env.PUBLIC_DIARY_ORIGIN ?? ""),
      "process.env.PUBLIC_COLLEGE_TIMEZONE": JSON.stringify(
        process.env.PUBLIC_COLLEGE_TIMEZONE ?? "UTC",
      ),
      "process.env.PUBLIC_VK_GROUP_URL": JSON.stringify(process.env.PUBLIC_VK_GROUP_URL ?? ""),
      "process.env.PUBLIC_VK_OWNER_ID": JSON.stringify(process.env.PUBLIC_VK_OWNER_ID ?? ""),
    },
  },
  plugins: [pluginReact()],
  html: { template: "./index.html" },
});
