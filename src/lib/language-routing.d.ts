export type UrlLanguage = 'zh-Hant' | 'zh-Hans' | 'en' | 'ja' | 'ko' | 'hi' | 'th' | 'id' | 'vi' | 'fil';
export const LANGUAGES: UrlLanguage[];
export const LANGUAGE_PREFIXES: Record<UrlLanguage, string>;
export const OG_LOCALES: Record<UrlLanguage, string>;
export function ogLocaleFor(language: string): string;
export function openGraphLocale(language: string): string;
export function parseLanguagePath(pathname: string): { language: UrlLanguage; rest: string };
export function languagePath(path: string, language: string): string;
export function seoPath(path: string): string;
export function languageAlternates(path: string, origin: string): { language: string; href: string }[];
export function createLanguageRewrite(getLanguage: () => string): {
  input: (options: {url: URL}) => URL;
  output: (options: {url: URL}) => URL;
};

export const HOME_TOPICS: ReadonlyArray<{ route: string; id: string }>;
export function canonicalRoute(path: string): string;
