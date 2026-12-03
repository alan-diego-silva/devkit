import type { ComponentType, LazyExoticComponent } from 'react';
import type { LucideIcon } from 'lucide-react';

export type CategoryId = 'developer' | 'ai' | 'testing' | 'data' | 'text' | 'security' | 'files';

export interface CategoryMeta {
  id: CategoryId;
  colorVar: string;
  icon: LucideIcon;
}

export interface ToolDefinition {
  id: string;
  category: CategoryId;
  icon: LucideIcon;
  featured?: boolean;
  /** Extra bilingual search aliases for instant search across languages */
  keywords: string[];
  component: LazyExoticComponent<ComponentType>;
}
