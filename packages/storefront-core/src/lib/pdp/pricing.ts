/** 划线原价 = 销售价 ÷ (1 - 折扣)，向上取整 */
export function calcFlashSaleOriginPrice(
  saleAmount: number,
  discountPercent: number,
): number {
  if (saleAmount <= 0) return 0;
  const rate = 1 - discountPercent / 100;
  if (rate <= 0) return saleAmount;
  return Math.ceil(saleAmount / rate);
}
