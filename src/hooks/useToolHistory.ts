import { useCallback, useState } from 'react';
import { addHistoryEntry, parseHistory, type HistoryEntry, type ToolValues } from '../lib/share-state';

const keyFor = (toolId: string) => `devkit-history:${toolId}`;

function read(toolId: string): HistoryEntry[] {
  try {
    return parseHistory(localStorage.getItem(keyFor(toolId)));
  } catch {
    return [];
  }
}

function write(toolId: string, entries: HistoryEntry[]) {
  try {
    if (entries.length) localStorage.setItem(keyFor(toolId), JSON.stringify(entries));
    else localStorage.removeItem(keyFor(toolId));
  } catch {
    // Storage full or blocked: history is a convenience, so drop it silently.
  }
}

export function useToolHistory(toolId: string) {
  const [entries, setEntries] = useState<HistoryEntry[]>(() => read(toolId));

  const record = useCallback(
    (values: ToolValues) => {
      setEntries((prev) => {
        const next = addHistoryEntry(prev, values, Date.now());
        if (next !== prev) write(toolId, next);
        return next;
      });
    },
    [toolId],
  );

  const clear = useCallback(() => {
    setEntries([]);
    write(toolId, []);
  }, [toolId]);

  return { entries, record, clear };
}
