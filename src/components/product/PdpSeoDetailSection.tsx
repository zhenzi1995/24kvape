'use client';

import { useState, type Ref } from 'react';
import { useTranslation } from '@/i18n';

type PdpSeoDetailSectionProps = {
  html: string;
  id?: string;
  sectionRef?: Ref<HTMLDivElement>;
};

/** Specs 下方详细描述：标题带图标；内容半露 + 底部渐隐；外侧居中 Read more */
export function PdpSeoDetailSection({
  html,
  id = 'pdp-details',
  sectionRef,
}: PdpSeoDetailSectionProps) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="pdp-seo-detail-block" id={id} ref={sectionRef}>
      <div className="specs-head">
        <span className="specs-label">
          <svg viewBox="0 0 1024 1024" aria-hidden="true">
            <path d="M298.7 128h426.6c35.3 0 64 28.7 64 64v640c0 35.3-28.7 64-64 64H298.7c-35.3 0-64-28.7-64-64V192c0-35.3 28.7-64 64-64z m0 64v640h426.6V192H298.7z m85.3 128h256v64H384V320z m0 128h256v64H384V448z m0 128h170.7v64H384V576z" />
          </svg>
          {t('productDetail.details')}
        </span>
        <span className="color-line" />
      </div>

      <div
        className={`pdp-seo-detail-clip${expanded ? ' is-expanded' : ''}`}
      >
        <div
          className="pdp-seo-detail"
          dangerouslySetInnerHTML={{ __html: html }}
        />
        {!expanded ? <div className="pdp-seo-detail-fade" aria-hidden /> : null}
      </div>

      <button
        type="button"
        className={`pdp-seo-detail-more${expanded ? ' is-expanded' : ''}`}
        aria-expanded={expanded}
        onClick={() => setExpanded((v) => !v)}
      >
        {expanded ? t('productDetail.readLess') : t('productDetail.readMore')}
      </button>
    </div>
  );
}
