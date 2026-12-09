function hashString(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

/** 列表卡片已售：稳定随机基数 + 每卖出 1 份 +10（排序等旧逻辑仍用） */
export function getListCardSoldCount(productId: string, unitsSold = 0): number {
  const seed = hashString(productId);
  const base = 180 + (seed % 12_820);
  return base + Math.max(0, unitsSold) * 10;
}
