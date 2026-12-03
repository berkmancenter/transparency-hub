'use client';
import { RefObject, useEffect } from "react";

// Closes a popup menu when the visitor clicks or taps outside `container`,
// presses Escape (returning focus to `trigger`), or tabs focus out of it
export function useDismiss(
  open: boolean,
  close: () => void,
  container: RefObject<HTMLElement | null>,
  trigger: RefObject<HTMLElement | null>,
) {
  useEffect(() => {
    if (!open) return;
    const root = container.current;

    function onPointerDown(e: PointerEvent) {
      if (root && !root.contains(e.target as Node)) close();
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      close();
      trigger.current?.focus();
    }
    function onFocusOut(e: FocusEvent) {
      if (root && e.relatedTarget && !root.contains(e.relatedTarget as Node)) close();
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    root?.addEventListener("focusout", onFocusOut);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
      root?.removeEventListener("focusout", onFocusOut);
    };
  }, [open, close, container, trigger]);
}
