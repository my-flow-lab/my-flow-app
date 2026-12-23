import { expect, test } from "bun:test";
import {
  getApkErrorCode,
  getInterruptedInstallResult,
  isApkAttemptEvent,
} from "../src/updates/update-journal.util";
import { shouldOfferUpdate } from "../src/updates/update-prompt.util";

test("offer an available update only once per version and wait for other sheets", () => {
  const state = {
    isAndroid: true,
    isAvailable: true,
    candidateVersion: "1.1.2",
    offeredVersion: null,
    isSheetOpen: false,
  };
  expect(shouldOfferUpdate(state)).toBe(true);
  expect(shouldOfferUpdate({ ...state, offeredVersion: "1.1.2" })).toBe(false);
  expect(shouldOfferUpdate({ ...state, offeredVersion: "1.1.1" })).toBe(true);
  expect(shouldOfferUpdate({ ...state, isSheetOpen: true })).toBe(false);
  expect(shouldOfferUpdate({ ...state, isAndroid: false })).toBe(false);
  expect(shouldOfferUpdate({ ...state, isAvailable: false })).toBe(false);
  expect(shouldOfferUpdate({ ...state, candidateVersion: null })).toBe(false);
});

test("keep recognized installer error codes but never store raw error messages", () => {
  expect(getApkErrorCode({ code: "APK_SIGNATURE_MISMATCH", message: "private detail" })).toBe(
    "APK_SIGNATURE_MISMATCH",
  );
  expect(getApkErrorCode({ code: "INSTALL_CANCELED" })).toBe("INSTALL_CANCELED");
  expect(getApkErrorCode({ code: "arbitrary text" })).toBe("apk_error");
  expect(getApkErrorCode(new Error("private detail"))).toBe("apk_error");
  expect(getApkErrorCode({ code: "apk_installed" })).toBe("apk_error");
});

test("reconcile interrupted APK installation only against native version", () => {
  const attempt = { code: "installer_opened", target: "1.1.2" };
  expect(getInterruptedInstallResult(attempt, "1.1.2")).toBe("apk_installed");
  expect(getInterruptedInstallResult(attempt, "1.1.1")).toBe("apk_unconfirmed");
  expect(getInterruptedInstallResult(attempt, null)).toBe("apk_unconfirmed");
  expect(getInterruptedInstallResult({ ...attempt, code: "INSTALL_CANCELED" }, "1.1.1")).toBeNull();
  expect(getInterruptedInstallResult(undefined, "1.1.1")).toBeNull();
  expect(isApkAttemptEvent("update_available")).toBe(false);
  expect(isApkAttemptEvent("APK_VERSION_CODE")).toBe(true);
  expect(isApkAttemptEvent("permission_required")).toBe(true);
});
