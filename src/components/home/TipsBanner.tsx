'use client';

import Link from 'next/link';
import { Fragment, type ReactNode, useState } from 'react';
import { resolveContactMethods } from '@/lib/contact-methods';
import { useStorefrontOps } from '@/hooks/useStorefrontOps';
import { useContactSheetOptional } from '@/contexts/ContactSheetContext';
import { useTranslation } from '@/i18n';
import { useLocalizedPath } from '@/hooks/useLocalizedPath';
import { openChatwoot } from '@/lib/chatwoot';
import { BRAND } from '@/config/brand';

function IconShield() {
  return (
    <svg
      className="tips-icon"
      width={18}
      height={18}
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
    >
      <path
        d="M12 3.2 19.2 5.6v5.1c0 4.6-3 8.1-7.2 9.7-4.2-1.6-7.2-5.1-7.2-9.7V5.6L12 3.2Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d="m9.1 11.6 1.9 1.9 3.9-4"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconHeadset() {
  return (
    <svg
      className="tips-icon"
      width={18}
      height={18}
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
    >
      <path
        d="M5.5 12.5v2.2A2.3 2.3 0 0 0 7.8 17H9v-4.5H7.2A1.7 1.7 0 0 0 5.5 14.2v-1.7Zm13 0v1.7a1.7 1.7 0 0 1-1.7 1.7H15V12.5h1.2a2.3 2.3 0 0 1 2.3 2.3v-2.3Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d="M5.5 12.8a6.5 6.5 0 0 1 13 0"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path
        d="M12 19.2h2.2a1.6 1.6 0 0 0 1.6-1.6V17"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconChevron({ open }: { open?: boolean }) {
  return (
    <svg
      className={`tips-arrow${open ? ' is-open' : ''}`}
      width={16}
      height={16}
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
    >
      <path
        d="m9 6 6 6-6 6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function RichText({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((part, i) => {
        const m = part.match(/^\*\*([^*]+)\*\*$/);
        if (!m) return <Fragment key={i}>{part}</Fragment>;
        const word = m[1];
        const tone =
          word.toLowerCase().includes(BRAND.slug) || /ブランド|品牌/.test(word)
            ? 'brand'
            : /warehouse|倉庫|仓|cod|crypto|仮想|加密/i.test(word)
              ? 'plus'
              : 'service';
        return (
          <mark key={i} className={`tips-mark tips-mark--${tone}`}>
            {word}
          </mark>
        );
      })}
    </>
  );
}

function ChannelLink({
  id,
  children,
}: {
  id: 'chat' | 'telegram' | 'x' | 'facebook' | 'instagram' | 'line';
  children: ReactNode;
}) {
  const { lp } = useLocalizedPath();
  const sheet = useContactSheetOptional();
  const ops = useStorefrontOps();
  const ch = resolveContactMethods(ops.contacts).find((item) => item.id === id);
  if (!ch || !ch.enabled || (ch.kind === 'link' && !ch.href)) {
    return <span className={`tips-ch tips-ch--${id}`}>{children}</span>;
  }
  if (ch.kind === 'chat') {
    return (
      <button
        type="button"
        className={`tips-ch tips-ch--${id}`}
        onClick={() => {
          // 手机：先弹渠道选择；PC：直接在线聊
          if (
            typeof window !== 'undefined' &&
            window.matchMedia('(max-width: 960px)').matches
          ) {
            sheet?.openSheet();
            return;
          }
          void openChatwoot(lp('/contact'));
        }}
      >
        {children}
      </button>
    );
  }
  return (
    <a
      className={`tips-ch tips-ch--${id}`}
      href={ch.href}
      target="_blank"
      rel="noopener noreferrer"
    >
      {children}
    </a>
  );
}

export function TipsBanner() {
  const { t } = useTranslation();
  const { lp } = useLocalizedPath();
  const [guardsOpen, setGuardsOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(true);

  const guards = [
    { href: '/policies/privacy', label: t('tips.privacy') },
    { href: '/policies/payment', label: t('tips.payment') },
    { href: '/policies/after-sales', label: t('tips.afterSales') },
  ];

  return (
    <section className="tips" aria-label={t('tips.sectionLabel')}>
      {/* 桌面：标题 + 三链并排（链不嵌套在 button 里）；手机：点左侧展开面板 */}
      <div className="tips-row tips-row-main">
        <button
          type="button"
          className="tips-row-main-toggle tips-row-btn"
          aria-expanded={guardsOpen}
          aria-controls="tips-guards-panel"
          onClick={() => {
            if (
              typeof window !== 'undefined' &&
              window.matchMedia('(max-width: 768px)').matches
            ) {
              setGuardsOpen((v) => !v);
            }
          }}
        >
          <span className="tips-icon-wrap" aria-hidden="true">
            <IconShield />
          </span>
          <span className="tips-copy">
            <span className="tips-text">{t('tips.whyTitle')}</span>
            <span className="tips-sub">{t('tips.whySub')}</span>
          </span>
          <IconChevron open={guardsOpen} />
        </button>
        <span className="tips-guards tips-guards-inline">
          {guards.map((g) => (
            <Link key={g.href} className="guard" href={lp(g.href)} prefetch={false}>
              {g.label}
            </Link>
          ))}
        </span>
      </div>

      {guardsOpen ? (
        <div
          id="tips-guards-panel"
          className="tips-guards-panel"
          role="region"
          aria-label={t('tips.whySub')}
        >
          {guards.map((g) => (
            <Link
              key={g.href}
              className="tips-guards-panel-item"
              href={lp(g.href)}
              prefetch={false}
            >
              {g.label}
            </Link>
          ))}
        </div>
      ) : null}

      <button
        type="button"
        className="tips-row tips-row-light tips-row-btn"
        aria-expanded={helpOpen}
        onClick={() => setHelpOpen((v) => !v)}
      >
        <span className="tips-icon-wrap" aria-hidden="true">
          <IconHeadset />
        </span>
        <span className="tips-copy">
          <span className="tips-text">{t('tips.support')}</span>
          <span className="tips-link">{t('tips.helpSub')}</span>
        </span>
        <IconChevron open={helpOpen} />
      </button>

      {helpOpen ? (
        <div className="tips-help-panel">
          <p className="tips-help-p">
            <RichText text={t('tips.homeIntro1')} />
          </p>
          <p className="tips-help-p">
            <RichText text={t('tips.homeIntro2')} />
          </p>
          <div className="tips-home-faq">
            <details className="tips-home-faq-item">
              <summary>{t('tips.homeFaq.ship.q')}</summary>
              <p>{t('tips.homeFaq.ship.a')}</p>
            </details>
            <details className="tips-home-faq-item">
              <summary>{t('tips.homeFaq.pay.q')}</summary>
              <p>{t('tips.homeFaq.pay.a')}</p>
            </details>
            <details className="tips-home-faq-item">
              <summary>{t('tips.homeFaq.after.q')}</summary>
              <p>
                {t('tips.homeFaq.after.lead')}{' '}
                <ChannelLink id="chat">{t('float.chat')}</ChannelLink>
                {', '}
                <ChannelLink id="line">LINE</ChannelLink>
                {', '}
                <ChannelLink id="facebook">Facebook</ChannelLink>
                {', '}
                <ChannelLink id="instagram">Instagram</ChannelLink>
                {', '}
                <ChannelLink id="x">X</ChannelLink>
                {', '}
                <ChannelLink id="telegram">Telegram</ChannelLink>
                {t('tips.homeFaq.after.tail')}
              </p>
            </details>
          </div>
        </div>
      ) : null}
    </section>
  );
}
