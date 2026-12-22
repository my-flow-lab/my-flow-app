import { useBottomSheet } from "./bottom-sheet.store";

// Keep React Router's key, idx and usr intact. Sheet entries use the same URL.
const marker = "__collegeSheet";
const session = performance.timeOrigin;
let restoring = false;
let pending: Promise<void> | undefined;

export function sheetNavigationDone() {
  return pending ?? Promise.resolve();
}

function retreat(steps: number) {
  pending = new Promise<void>((resolve) => {
    window.addEventListener(
      "popstate",
      () => {
        pending = undefined;
        syncHistory();
        resolve();
      },
      { once: true },
    );
    history.go(-steps);
  });
}

function syncHistory() {
  if (restoring || pending) return;
  const sheet = useBottomSheet.getState();
  const entry = history.state?.[marker];
  const depth = entry?.session === session ? entry.depth : 0;
  const target = sheet.stack.length;
  if (target < depth) {
    retreat(depth - target);
    return;
  }
  for (let i = depth + 1; i <= target; i++) {
    history.pushState({ ...history.state, [marker]: { session, depth: i } }, "");
  }
}

function onPop(event: PopStateEvent) {
  const sheet = useBottomSheet.getState();
  const entry = event.state?.[marker];
  const depth = entry?.session === session ? entry.depth : 0;
  if (!sheet.isOpen) {
    // Forward can revisit an entry after its React content was discarded.
    if (depth && !pending) retreat(depth);
    return;
  }

  // A browser traversal already moved the history cursor.
  restoring = true;
  try {
    if (!depth) sheet.close();
    else {
      for (let i = sheet.stack.length; i > depth; i--) sheet.back();
    }
  } finally {
    restoring = false;
  }
}

export function installSheetHistory() {
  window.addEventListener("popstate", onPop);
  const unsubscribe = useBottomSheet.subscribe(syncHistory);
  return () => {
    unsubscribe();
    window.removeEventListener("popstate", onPop);
  };
}
