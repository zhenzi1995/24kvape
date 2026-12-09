'use client';

import { useNavInteractions } from '@/hooks/useNavInteractions';

/** 仅挂载导航/页脚交互，不包裹页面 children，避免流式插入 CLS */
export function SiteChromeEffects() {
  useNavInteractions();
  return null;
}
