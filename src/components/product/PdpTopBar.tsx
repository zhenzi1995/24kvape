'use client';

import Link from 'next/link';
import { useTranslation } from '@/i18n';
import { useLocalizedPath } from '@/hooks/useLocalizedPath';
import { PdpProductNav } from '@/components/product/PdpProductNav';
import { hardenProductTitleDisplay } from '@/lib/catalog/format-product-card-title';

interface PdpTopBarProps {
  productSlug: string;
  productName: string;
  categoryName?: string | null;
  categorySlug?: string | null;
}

/** 对标竞品：左侧面包屑 + 右侧上一件/列表/下一件 */
export function PdpTopBar({
  productSlug,
  productName,
  categoryName,
  categorySlug,
}: PdpTopBarProps) {
  const { t } = useTranslation();
  const { lp } = useLocalizedPath();
  const title = hardenProductTitleDisplay(productName);
  const categoryHref = categorySlug
    ? lp(`/categories/${categorySlug}`)
    : lp('/shop');

  return (
    <div className="page-topbar pdp-topbar">
      <nav className="page-breadcrumb pdp-breadcrumb" aria-label="Breadcrumb">
        <Link href={lp('/')} prefetch={false}>
          {t('nav.home')}
        </Link>
        <span className="page-breadcrumb-sep pdp-breadcrumb-sep" aria-hidden="true">
          /
        </span>
        {categoryName ? (
          <>
            <Link href={categoryHref} prefetch={false}>
              {categoryName}
            </Link>
            <span className="page-breadcrumb-sep pdp-breadcrumb-sep" aria-hidden="true">
              /
            </span>
          </>
        ) : (
          <>
            <Link href={lp('/shop')} prefetch={false}>
              {t('nav.vapeStore')}
            </Link>
            <span className="page-breadcrumb-sep pdp-breadcrumb-sep" aria-hidden="true">
              /
            </span>
          </>
        )}
        <span className="page-breadcrumb-current pdp-breadcrumb-current" title={title}>
          {title}
        </span>
      </nav>

      <PdpProductNav slug={productSlug} />
    </div>
  );
}
