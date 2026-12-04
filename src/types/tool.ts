import type { ComponentType, LazyExoticComponent } from 'react';
import type { LucideIcon } from 'lucide-react';

export type CategoryId = 'developer' | 'ai' | 'testing' | 'data' | 'text' | 'security' | 'files';

export interface CategoryMeta {
  id: CategoryId;
  colorVar: string;
  icon: LucideIcon;
}

/** Kinds of data a tool can hand to another tool. */
export type DataKind = 'json' | 'csv' | 'yaml' | 'xml' | 'sql' | 'curl' | 'text';

export interface ToolAccept {
  kind: DataKind;
  /** useToolState key that receives the data. */
  key: string;
  /** Other inputs to set at the same time, e.g. a conversion direction. */
  values?: Record<string, unknown>;
}

export interface ToolDefinition {
  id: string;
  category: CategoryId;
  icon: LucideIcon;
  featured?: boolean;
  /** Extra bilingual search aliases for instant search across languages */
  keywords: string[];
  component: LazyExoticComponent<ComponentType>;
  /** Data this tool can receive from "Send to…". */
  accepts?: ToolAccept[];
}
