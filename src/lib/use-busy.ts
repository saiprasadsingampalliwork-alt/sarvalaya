import { useCallback, useRef, useState, useTransition } from "react";

/**
 * Runs one server action at a time from button clicks. While it runs, `busy` names the button that
 * started it (for its spinner) and `pending` is true (to disable the others). Taps that arrive
 * while it is running are ignored, even two taps in the same instant.
 */
export function useBusy() {
  const [pending, startTransition] = useTransition();
  const [key, setKey] = useState<string | null>(null);
  const running = useRef(false);

  const run = useCallback((name: string, task: () => Promise<unknown> | unknown) => {
    if (running.current) return;
    running.current = true;
    setKey(name);
    startTransition(async () => {
      try {
        await task();
      } finally {
        running.current = false;
      }
    });
  }, []);

  return {
    pending,
    /** Which button's action is running, or null. */
    busy: pending ? key : null,
    run,
  };
}
