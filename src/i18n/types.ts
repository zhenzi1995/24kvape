import type { LanguageCode } from '@/config/store.config';

/** UI 语言与 LanguageCode 一致；无翻译时回退英语 */
export type UiLanguage = LanguageCode;

export type MessageDict = Record<string, string>;
