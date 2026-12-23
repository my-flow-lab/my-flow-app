import { useEffect } from "react";
import { useBottomSheet } from "../modules/libs/bottom-sheet";
import { useText } from "../modules/stores/preferences.store";
import { android, useUpdates } from "./update.store";
import { openInstallerSheet } from "./UpdatePanel";
import { shouldOfferUpdate } from "./update-prompt.util";

export function UpdatePrompt() {
  const t = useText();
  const status = useUpdates((state) => state.status);
  const candidate = useUpdates((state) => state.candidate);
  const offeredVersion = useUpdates((state) => state.offeredVersion);
  const isSheetOpen = useBottomSheet((state) => state.isOpen);

  useEffect(() => {
    // Effects can replay in StrictMode before the subscribed render catches up.
    const current = useUpdates.getState();
    if (
      !shouldOfferUpdate({
        isAndroid: android,
        isAvailable: current.status === "available",
        candidateVersion: current.candidate?.version ?? null,
        offeredVersion: current.offeredVersion,
        isSheetOpen: useBottomSheet.getState().isOpen,
      })
    )
      return;
    openInstallerSheet(t("Обновление приложения", "App update"));
  }, [status, candidate, offeredVersion, isSheetOpen, t]);

  return null;
}
