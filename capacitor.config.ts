import type { CapacitorConfig } from "@capacitor/cli";

export default {
  appId: "com.example.collegestarter",
  appName: "Мой Поток",
  webDir: "dist",
  loggingBehavior: "none",
  plugins: {
    AnimatedSplash: {
      lottieFile: "welcome.json",
      backgroundColor: "#101114",
      autoHide: true,
      loopUntilDismiss: false,
      fadeOutDuration: 180,
      soundEnabled: false,
    },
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
