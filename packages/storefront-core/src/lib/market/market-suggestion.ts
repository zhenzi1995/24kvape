/**
 * 国际站「推荐切到本地站」的记忆标记。
 * 用户点「留在国际站」/关闭，或手动切回国际站后，不再弹出；推荐不是强制跳转。
 */
export const MARKET_SUGGEST_KEY = '24kvape_market_suggest_v1';

export function isMarketSuggestionDismissed(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return window.localStorage.getItem(MARKET_SUGGEST_KEY) === '1';
  } catch {
    // 存储不可用（隐私模式等）时不打扰用户
    return true;
  }
}

export function dismissMarketSuggestion(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MARKET_SUGGEST_KEY, '1');
  } catch {
    /* ignore */
  }
}
