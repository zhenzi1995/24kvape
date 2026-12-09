/**
 * 假折扣活动文案：插件里常存中文占位「今日同价」。
 * 这些占位不当作前台展示，改走 i18n；其它自定义文案原样显示。
 */
const I18N_PLACEHOLDER =
  /^(?:今日同价|今日网价|秒杀|闪购|限时秒杀|flash\s*sale|same\s*price\s*today|today'?s\s*(?:web\s*)?price)$/i;

export function resolveFlashSaleLabel(
  raw: string | null | undefined,
  translated: string,
): string {
  const label = (raw ?? '').trim();
  if (!label || I18N_PLACEHOLDER.test(label)) return translated;
  return label;
}
