interface UpdatePromptState {
  isAndroid: boolean;
  isAvailable: boolean;
  candidateVersion: string | null;
  offeredVersion: string | null;
  isSheetOpen: boolean;
}

export function shouldOfferUpdate(state: UpdatePromptState) {
  return (
    state.isAndroid &&
    state.isAvailable &&
    !!state.candidateVersion &&
    state.candidateVersion !== state.offeredVersion &&
    !state.isSheetOpen
  );
}
