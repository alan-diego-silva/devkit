import { createContext, useContext, useEffect, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { pickCompatible, type ToolValues } from '../lib/share-state';
import type { DataKind } from '../types/tool';

interface ToolStateContextValue {
  /** Values to start from: decoded from a share link or restored from history. */
  initial: ToolValues;
  report: (key: string, value: unknown) => void;
  reportOutput: (kind: DataKind, value: string) => void;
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

/** Offer this tool's current output to other tools through the "Send to…" menu. */
export function useToolOutput(kind: DataKind, value: string): void {
  const ctx = useContext(ToolStateContext);
  useEffect(() => {
    ctx?.reportOutput(kind, value);
    return () => ctx?.reportOutput(kind, '');
  }, [ctx, kind, value]);
}

/**
 * Like useState, but can start from data sent by another tool. Unlike useToolState it is never put
 * into share links or history, so it suits content that may be private (CSV, logs).
 */
export function useLocalInput(key: string, init: string): [string, Dispatch<SetStateAction<string>>] {
  const ctx = useContext(ToolStateContext);
  return useState<string>(() => {
    const v = ctx?.initial[key];
    return typeof v === 'string' ? v : init;
  });
}
