"use client";

import { useCallback, useRef, type RefObject } from "react";

/**
 * A number that goes up whenever another chat or page is opened. Work started
 * earlier checks its number first, so a late answer never lands in the wrong chat.
 * Opening another view also stops the answer still being written.
 */
export function useViewTicket(running: RefObject<AbortController | null>) {
  const current = useRef(0);
  const nextView = useCallback(() => {
    running.current?.abort();
    return ++current.current;
  }, [running]);
  const currentView = useCallback(() => current.current, []);
  return { nextView, currentView };
}
