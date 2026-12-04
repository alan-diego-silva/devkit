/** Pass one tool's output to another tool ("Send to…") through sessionStorage. */
import type { DataKind, ToolDefinition } from '../types/tool';
import type { ToolValues } from './share-state';

const KEY = 'devkit-handoff';

interface Handoff {
  toolId: string;
  values: ToolValues;
}

/** Stored for this tab only and consumed once, so outputs of any size can move between tools. */
export function writeHandoff(toolId: string, values: ToolValues): boolean {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ toolId, values } satisfies Handoff));
    return true;
  } catch {
    return false;
  }
}

export function takeHandoff(toolId: string): ToolValues | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const h = JSON.parse(raw) as Partial<Handoff>;
    if (h.toolId !== toolId || typeof h.values !== 'object' || h.values === null) return null;
    sessionStorage.removeItem(KEY);
    return h.values;
  } catch {
    return null;
  }
}

export interface SendTarget {
  tool: ToolDefinition;
  kind: DataKind;
  values: ToolValues;
}

/** Tools that accept any of the given output kinds, excluding the current tool. */
export function sendTargets(tools: ToolDefinition[], outputs: Partial<Record<DataKind, string>>, currentId: string): SendTarget[] {
  const targets: SendTarget[] = [];
  for (const tool of tools) {
    if (tool.id === currentId) continue;
    for (const accept of tool.accepts ?? []) {
      const value = outputs[accept.kind];
      if (value) targets.push({ tool, kind: accept.kind, values: { ...accept.values, [accept.key]: value } });
    }
  }
  return targets;
}
