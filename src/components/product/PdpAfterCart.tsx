'use client';

import { PdpBuyerAssures } from '@/components/product/PdpBuyerAssures';

interface PdpAfterCartProps {
  freeShippingLabel: string;
}

/** 加购按钮下方：免邮 / 支付 / 订单售后 */
export function PdpAfterCart({ freeShippingLabel }: PdpAfterCartProps) {
  return (
    <div className="pdp-after-cart">
      <PdpBuyerAssures freeShippingLabel={freeShippingLabel} />
    </div>
  );
}
