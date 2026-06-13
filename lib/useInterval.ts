import { useEffect, useRef } from 'react';

// Calls `cb` every `delayMs`. Pass null to pause. The latest `cb` is always used
// without resetting the timer, so closures stay fresh.
export function useInterval(cb: () => void, delayMs: number | null): void {
  const saved = useRef(cb);
  useEffect(() => {
    saved.current = cb;
  });
  useEffect(() => {
    if (delayMs == null) return;
    const id = setInterval(() => saved.current(), delayMs);
    return () => clearInterval(id);
  }, [delayMs]);
}
