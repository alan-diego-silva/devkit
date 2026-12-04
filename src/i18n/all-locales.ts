/** Every language loaded eagerly. For tests and build scripts only; the app loads them on demand. */
import { en } from './locales/en';
import { fr } from './locales/fr';
import { de } from './locales/de';
import { es } from './locales/es';
import { pt } from './locales/pt';
import type { LocaleCode, LocaleMessages } from './types';

export const ALL_LOCALES: Record<LocaleCode, LocaleMessages> = { en, fr, de, es, pt };
