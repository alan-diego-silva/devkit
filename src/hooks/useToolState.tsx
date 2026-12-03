import { createContext, useContext, useEffect, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { pickCompatible, type ToolValues } from '../lib/share-state';

interface ToolStateContextValue {
  /** Values to start from: decoded from a share link or restored from history. */
  initial: ToolValues;
  report: (key: string, value: unknown) => void;
}

const ToolStateContext = createContext<ToolStateContextValue | null>(null);

export function ToolStateProvider({ value, children }: { value: ToolStateContextValue; children: ReactNode }) {
  return <ToolStateContext.Provider value={value}>{children}</ToolStateContext.Provider>;
}

/**
 * Drop-in replacement for `useState` for a tool input that should be included in share links and
 * history. Keep secrets (passphrases, keys) in plain `useState`.
 */
export function useToolState<T>(key: string, init: T | (() => T)): [T, Dispatch<SetStateAction<T>>] {
  const ctx = useContext(ToolStateContext);
  const [value, setValue] = useState<T>(() => {
    const fallback = typeof init === 'function' ? (init as () => T)() : init;
    return ctx && key in ctx.initial ? pickCompatible(ctx.initial[key], fallback) : fallback;
  });

  useEffect(() => {
    ctx?.report(key, value);
  }, [ctx, key, value]);

  return [value, setValue];
}
