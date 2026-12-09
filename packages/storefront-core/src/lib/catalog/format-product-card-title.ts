/** 普通连字符会成为断行点；改成不断行连字符，避免 4-in-1 被拆成「4-」「in-1」 */
export function hardenProductTitleDisplay(name: string | null | undefined): string {
  if (!name) return '';
  return name.replace(/(\d)\s*[-‐‑‒–—]\s*(in)\s*[-‐‑‒–—]\s*(\d)/gi, '$1\u2011$2\u2011$3');
}
