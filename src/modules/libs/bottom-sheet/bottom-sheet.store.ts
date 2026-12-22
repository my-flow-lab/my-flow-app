import type { ReactNode } from "react";
import { create } from "zustand";

/** Numbers are CSS pixels. Percentages use the visible viewport height. */
export type SheetSize = number | `${number}%` | `${number}px` | "auto";

export interface SheetPageOptions {
  element: ReactNode;
  label?: string;
  sizes?: readonly SheetSize[];
  initialIndex?: number;
  indicator?: boolean;
  backButton?: boolean;
  closeButton?: boolean;
  overlay?: boolean;
  closeOnOverlay?: boolean;
  closeOnSwipe?: boolean;
  closeOnEscape?: boolean;
  className?: string;
}

export interface BottomSheetOptions extends SheetPageOptions {
  /** Called once for the whole dialog, including when another open replaces it. */
  onClose?: () => void;
}

export interface SheetPage {
  readonly key: number;
  readonly options: BottomSheetOptions;
  readonly index: number;
}

type Action = "open" | "push" | "replace" | "back";

interface SheetState {
  id: number;
  stack: readonly SheetPage[];
  options: BottomSheetOptions | null;
  action: Action;
  canGoBack: boolean;
  isOpen: boolean;
  open: (options: BottomSheetOptions) => void;
  push: (page: SheetPageOptions) => void;
  replace: (page: SheetPageOptions) => void;
  back: () => void;
  close: () => void;
  setSizeIndex: (index: number) => void;
}

let nextKey = 0;

function page(options: BottomSheetOptions): SheetPage {
  return { key: ++nextKey, options, index: options.initialIndex ?? 0 };
}

function historyState(stack: readonly SheetPage[], action: Action) {
  return {
    stack,
    action,
    canGoBack: stack.length > 1,
    options: stack.at(-1)?.options ?? null,
  };
}

export const useBottomSheet = create<SheetState>((set, get) => {
  function navigate(action: "push" | "replace", input: SheetPageOptions) {
    const { stack, isOpen } = get();
    if (!isOpen) return;
    const current = stack[stack.length - 1];
    const options = {
      ...current.options,
      ...input,
      label: input.label,
      initialIndex: input.initialIndex ?? (input.sizes ? 0 : current.index),
      onClose: current.options.onClose,
    };
    const previous = action === "replace" ? stack.slice(0, -1) : stack;
    set(historyState([...previous, page(options)], action));
  }

  return {
    id: 0,
    ...historyState([], "open"),
    isOpen: false,
    open: (options) => {
      const previous = get();
      set({
        ...historyState([page(options)], "open"),
        id: previous.id + 1,
        isOpen: true,
      });
      if (previous.isOpen) previous.options?.onClose?.();
    },
    push: (input) => navigate("push", input),
    replace: (input) => navigate("replace", input),
    back: () => {
      const { stack, isOpen, canGoBack } = get();
      if (isOpen && canGoBack) set(historyState(stack.slice(0, -1), "back"));
    },
    setSizeIndex: (index) => {
      const { stack, isOpen } = get();
      if (!isOpen) return;
      const current = stack[stack.length - 1];
      set({ stack: [...stack.slice(0, -1), { ...current, index }] });
    },
    close: () => {
      const current = get();
      if (!current.isOpen) return;
      set({ ...historyState([], "open"), isOpen: false });
      current.options?.onClose?.();
    },
  };
});

export const { open, push, replace, back, close } = useBottomSheet.getState();
