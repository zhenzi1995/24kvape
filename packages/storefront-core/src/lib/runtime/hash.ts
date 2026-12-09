/** FNV-1a 32 位稳定哈希：同一输入跨刷新结果一致（秒杀/促销周期种子用） */
export function hashSeed(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash) >>> 0;
}
