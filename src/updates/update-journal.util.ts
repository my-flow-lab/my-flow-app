export const updateEventLabels = {
  update_available: ["Доступна новая версия", "New version available"],
  check_failed: ["Не удалось проверить релизы", "Release check failed"],
  releases_unavailable: ["Релизы недоступны", "Releases unavailable"],
  check_invalid_apk: [
    "Некорректные данные APK в GitHub Release",
    "Invalid APK metadata in GitHub Release",
  ],
  apk_started: ["Начата установка APK", "APK installation started"],
  permission_required: ["Требуется разрешение на установку", "Installation permission required"],
  installer_opened: ["Открыт установщик Android", "Android installer opened"],
  apk_installed: ["Установка завершена", "Installation completed"],
  apk_unconfirmed: ["Предыдущая установка не подтверждена", "Previous installation not confirmed"],
  apk_error: ["Неизвестная ошибка установки APK", "Unknown APK installation error"],
  ota_queued: ["OTA готово к перезапуску", "OTA ready for restart"],
  ota_error: ["Ошибка OTA-обновления", "OTA update failed"],
  APK_INVALID_METADATA: ["Некорректные данные релиза", "Invalid release metadata"],
  APK_DOWNLOAD_FAILED: ["Ошибка скачивания APK", "APK download failed"],
  APK_SIZE_MISMATCH: ["Размер APK не совпадает с релизом", "APK size mismatch"],
  APK_CHECKSUM_MISMATCH: ["Контрольная сумма SHA-256 не совпадает", "SHA-256 checksum mismatch"],
  APK_INVALID: ["Android не распознал APK", "Android could not read APK"],
  APK_PACKAGE_MISMATCH: ["Другой идентификатор приложения", "Application ID mismatch"],
  APK_VERSION_MISMATCH: ["Версия APK не совпадает с тегом", "APK version does not match the tag"],
  APK_VERSION_CODE: ["versionCode не увеличен", "versionCode is not newer"],
  APK_SIGNATURE_MISMATCH: ["APK подписан другим ключом", "APK signing certificate mismatch"],
  APK_VERIFICATION_FAILED: ["Не удалось проверить APK", "APK verification failed"],
  INSTALL_BUSY: ["Установка уже выполняется", "Installation already in progress"],
  INSTALL_UNAVAILABLE: ["Не удалось открыть установщик Android", "Android installer unavailable"],
  INSTALL_CANCELED: [
    "Установка отменена или отклонена Android",
    "Installation canceled or rejected by Android",
  ],
  INSTALL_FAILED: ["Android сообщил об ошибке установки", "Android reported installation failure"],
} as const;

export type UpdateEventCode = keyof typeof updateEventLabels;

const nativeCodes = new Set<string>(
  Object.keys(updateEventLabels).filter(
    (code) => code.startsWith("APK_") || code.startsWith("INSTALL_"),
  ),
);

export function getApkErrorCode(error: unknown): UpdateEventCode {
  if (typeof error === "object" && error !== null && "code" in error) {
    const code = error.code;
    if (typeof code === "string" && nativeCodes.has(code) && isUpdateEventCode(code)) return code;
  }
  return "apk_error";
}

export function isUpdateEventCode(code: string): code is UpdateEventCode {
  return Object.prototype.hasOwnProperty.call(updateEventLabels, code);
}

export function isApkAttemptEvent(code: UpdateEventCode) {
  return (
    nativeCodes.has(code) ||
    [
      "apk_started",
      "installer_opened",
      "apk_installed",
      "apk_unconfirmed",
      "permission_required",
      "apk_error",
    ].includes(code)
  );
}

export function getInterruptedInstallResult(
  latest: { code: UpdateEventCode; target?: string } | undefined,
  installedVersion: string | null,
): UpdateEventCode | null {
  if (!latest || !["apk_started", "installer_opened"].includes(latest.code)) return null;
  return installedVersion !== null && latest.target === installedVersion
    ? "apk_installed"
    : "apk_unconfirmed";
}
