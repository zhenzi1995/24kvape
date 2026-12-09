'use client';

import { useCallback } from 'react';
import { useLocale } from '@/contexts/LocaleContext';
import { getRegion } from '@/lib/locale';

/**
 * 切站：直接跳转（进站推荐 / 购物车一键切站已明确意图，不再二次确认）。
 * 不清空购物车：错渠道商品在新站置灰。
 * 顶栏语言菜单仍用自己的 RegionSwitchConfirm。
 */
export function useConfirmRegionSwitch() {
  const { regionCode, setRegion } = useLocale();

  const requestSwitch = useCallback(
    (countryCode: string) => {
      const next = getRegion(countryCode);
      if (next.code === regionCode) return;
      setRegion(next.code);
    },
    [regionCode, setRegion],
  );

  return { requestSwitch, confirmDialog: null };
}
