import type { CapacitorConfig } from "@capacitor/cli";

export default {
  appId: "com.example.collegestarter",
  appName: "Мой Поток",
  webDir: "dist",
  loggingBehavior: "none",
  plugins: {
    CapacitorUpdater: {
      autoUpdate: false,
      statsUrl: "",
      updateUrl: "",
      channelUrl: "",
      resetWhenUpdate: true,
      appReadyTimeout: 15000,
    },
  },
} satisfies CapacitorConfig;
