import { Capacitor, registerPlugin } from "@capacitor/core";
import type { PerformanceCurrent } from "../api/contracts";

export type Status = {
  enabled: boolean;
  allowed: boolean;
  restricted: boolean;
  nextSlot?: number;
  lastCheck?: number;
};

export const checks = registerPlugin<{
  latest(args: { owner: number }): Promise<{ at?: number; report?: PerformanceCurrent }>;
  status(): Promise<Status>;
  test(options: {
    kind: import("../notifications/notification-tests.store").TestKind;
    title: string;
    body: string;
  }): Promise<{ sent: boolean }>;
  clearTest(): Promise<void>;
  enable(options: { owner: number }): Promise<Status>;
  disable(): Promise<Status>;
  settings(): Promise<void>;
}>("GradeChecks");

export const hasGradeChecks = () =>
  Capacitor.getPlatform() === "android" && Capacitor.isPluginAvailable("GradeChecks");

export async function disableChecks() {
  if (hasGradeChecks()) await checks.disable();
}
