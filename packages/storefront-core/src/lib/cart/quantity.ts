/** 本地渠道（零售）结账起售数量（整单已选件数合计至少这么多） */
export const QTY_MIN = 2;
/** 加购 / 下拉可选最小值（可先加 1 件进车） */
export const QTY_PICK_MIN = 1;
export const QTY_MAX = 100;

export function clampQuantity(
  value: number,
  min: number = QTY_PICK_MIN,
  max: number = QTY_MAX,
): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.floor(value)));
}

/** 数量下拉选项：min…max */
export function qtyOptions(min: number = QTY_PICK_MIN, max: number = QTY_MAX): number[] {
  const lo = Math.max(1, Math.min(min, max));
  const hi = Math.max(lo, max);
  return Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
}

export type OrderMinRules = { retail: number; wholesale: number };

/**
 * 起订件数以 Stock 插件配置为准（storefront-config.orderMin）；
 * 插件没配 / 拉不到时才用上面的默认值。
 */
let runtimeRules: OrderMinRules | null = null;

export function setRuntimeOrderMin(rules?: Partial<OrderMinRules> | null): void {
  const retail = Number(rules?.retail);
  const wholesale = Number(rules?.wholesale);
  runtimeRules =
    Number.isFinite(retail) && retail >= 1 && Number.isFinite(wholesale) && wholesale >= 1
      ? { retail, wholesale }
      : null;
}

/** 所有前台渠道统一走零售起订量 */
export function getOrderMin(_channelSlug?: string | null): number {
  const rules = runtimeRules ?? { retail: QTY_MIN, wholesale: QTY_MIN };
  return rules.retail;
}

export function meetsOrderMin(quantity: number, channelSlug?: string | null): boolean {
  return quantity >= getOrderMin(channelSlug);
}
