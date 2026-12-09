'use client';

import {
  useCallback,
  useState,
  type FormEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { useTranslation } from '@/i18n';
import { useLocale } from '@/contexts/LocaleContext';
import { localizePath } from '@/lib/market/market-path';
import {
  contactLabel,
  footerContactMethods,
  resolveContactMethods,
} from '@/lib/contact-methods';
import { useStorefrontOps } from '@/hooks/useStorefrontOps';
import { ContactChannelIcon, WhatsAppIcon } from '@/components/ui/ContactIcons';

const NEWSLETTER_KEY = '24kvape_newsletter_email';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** 整页跳转，避免被客户端拦截后「点了没反应」 */
function FooterLink({ href, children }: { href: string; children: ReactNode }) {
  const onClick = useCallback(
    (e: MouseEvent<HTMLAnchorElement>) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      window.location.assign(href);
    },
    [href],
  );

  return (
    <a href={href} onClick={onClick}>
      {children}
    </a>
  );
}

/** 页脚：左链接 + 右订阅 / WhatsApp */
export function Footer({ market }: { market: string }) {
  const { t } = useTranslation();
  const ops = useStorefrontOps();
  const { channelSlug } = useLocale();
  const lp = (path: string) => localizePath(path, market);
  const [email, setEmail] = useState('');
  const [newsletterMsg, setNewsletterMsg] = useState('');
  const [newsletterOk, setNewsletterOk] = useState(false);

  const onNewsletter = useCallback(
    (e: FormEvent) => {
      e.preventDefault();
      const value = email.trim();
      if (!EMAIL_RE.test(value)) {
        setNewsletterOk(false);
        setNewsletterMsg(t('footer.newsletterInvalid'));
        return;
      }
      try {
        window.localStorage.setItem(NEWSLETTER_KEY, value);
      } catch {
        /* ignore */
      }
      setNewsletterOk(true);
      setNewsletterMsg(t('footer.newsletterDone'));
      setEmail('');
    },
    [email, t],
  );

  const socials = footerContactMethods(resolveContactMethods(ops.contacts));
  const whatsapp = socials.find((item) => item.icon === 'whatsapp' || item.id === 'whatsapp');

  return (
    <footer className="footer">
      <div className="footer-split">
        <div className="footer-links">
          <div className="footer-cols">
            <div className="footer-col">
              <p className="footer-heading">{t('footer.company')}</p>
              <FooterLink href={lp('/stores')}>{t('nav.stores')}</FooterLink>
              <FooterLink href={lp('/wholesale')}>{t('nav.wholesale')}</FooterLink>
              <FooterLink href={lp('/about')}>{t('footer.link.about')}</FooterLink>
              <FooterLink href={lp('/policies/affiliate')}>
                {t('footer.link.affiliate')}
              </FooterLink>
              <FooterLink href={lp('/policies/careers')}>
                {t('footer.link.careers')}
              </FooterLink>
              <FooterLink href={lp('/policies/news')}>{t('footer.link.news')}</FooterLink>
            </div>
            <div className="footer-col">
              <p className="footer-heading">{t('footer.support')}</p>
              <FooterLink href={lp('/trust')}>{t('trust.title')}</FooterLink>
              <FooterLink href={lp('/support')}>{t('nav.supportPage')}</FooterLink>
              <FooterLink href={lp('/policies/returns')}>
                {t('footer.link.returns')}
              </FooterLink>
              <FooterLink href={lp('/policies/ip')}>{t('footer.link.ip')}</FooterLink>
              <FooterLink href={lp('/policies/shipping')}>
                {t('footer.link.shipping')}
              </FooterLink>
              <FooterLink href={lp('/policies/recall')}>
                {t('footer.link.recall')}
              </FooterLink>
              <FooterLink href={lp('/policies/prohibited')}>
                {t('footer.link.prohibited')}
              </FooterLink>
            </div>
            <div className="footer-col">
              <p className="footer-heading">{t('footer.help')}</p>
              <FooterLink href={lp('/support')}>
                {t('footer.link.helpCenter')}
              </FooterLink>
              <FooterLink href={lp('/policies/security')}>
                {t('footer.link.security')}
              </FooterLink>
              <FooterLink href={lp('/policies/buyer-protection')}>
                {t('footer.link.buyerProtection')}
              </FooterLink>
              <FooterLink href={lp('/policies/how-to-order')}>
                {t('footer.link.howToOrder')}
              </FooterLink>
            </div>
          </div>

          <div className="footer-links-meta">
            <p className="footer-heading footer-heading--soft">{t('footer.contact')}</p>
            <div className="socials">
              {socials.map((c) => (
                <a
                  key={c.id}
                  href={c.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={contactLabel(c, t)}
                  className="socials-link"
                >
                  <ContactChannelIcon icon={c.icon} iconUrl={c.iconUrl} />
                </a>
              ))}
            </div>
          </div>
        </div>

        <aside className="footer-aside">
          <div className="footer-newsletter">
            <p className="footer-newsletter-title">{t('footer.newsletterTitle')}</p>
            <p className="footer-newsletter-sub">{t('footer.newsletterSub')}</p>
            <form className="footer-newsletter-form" onSubmit={onNewsletter}>
              <input
                type="email"
                name="email"
                autoComplete="email"
                className="footer-newsletter-input"
                placeholder={t('footer.newsletterEmail')}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (newsletterMsg) setNewsletterMsg('');
                }}
                aria-label={t('footer.newsletterEmail')}
              />
              <button type="submit" className="footer-newsletter-btn">
                {t('footer.newsletterSubmit')}
              </button>
            </form>
            {newsletterMsg ? (
              <p
                className={`footer-newsletter-msg${newsletterOk ? ' is-ok' : ' is-err'}`}
                role="status"
              >
                {newsletterMsg}
              </p>
            ) : null}
          </div>

          {whatsapp ? (
          <div className="footer-newsletter-or" aria-hidden="true">
            <span>{t('footer.newsletterOr')}</span>
          </div>
          ) : null}

          {whatsapp ? (
          <a
            className="footer-wa-card"
            href={whatsapp.href}
            target="_blank"
            rel="noopener noreferrer"
          >
            <div className="footer-wa-copy">
              <span className="footer-wa-title">
                <WhatsAppIcon />
                {t('footer.whatsappTitle')}
              </span>
              <span className="footer-wa-desc">{t('footer.whatsappDesc')}</span>
            </div>
            <picture>
              <source srcSet="/whatsapp-qr.webp" type="image/webp" />
              <img
                className="footer-wa-qr"
                src="/whatsapp-qr.png"
                alt=""
                width={88}
                height={88}
                loading="lazy"
                decoding="async"
              />
            </picture>
          </a>
          ) : null}

          <p className="footer-newsletter-note">{t('footer.newsletterNote')}</p>
        </aside>
      </div>

      <div className="footer-legal">
        <div className="footer-legal-inner">
          <div className="footer-warning">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 2.4 1.8 20.1c-.4.7.1 1.5.9 1.5h18.6c.8 0 1.3-.8.9-1.5L12 2.4zm0 5.2c.6 0 1 .4 1 1v5.6c0 .6-.4 1-1 1s-1-.4-1-1V8.6c0-.6.4-1 1-1zm0 11c-.7 0-1.2-.5-1.2-1.2s.5-1.2 1.2-1.2 1.2.5 1.2 1.2-.5 1.2-1.2 1.2z" />
            </svg>
            <span className="footer-warning-text">{t('footer.warning')}</span>
          </div>
          <p className="footer-market-hint">{t('locale.switchChannelHint')}</p>
          {channelSlug === 'hub-market' ? (
            <p className="footer-market-hint footer-market-hint--intl">
              {t('locale.internationalHint')}
            </p>
          ) : null}
          <div className="footer-bottom">
            <span>{t('footer.copyright')}</span>
            <FooterLink href={lp('/policies/terms')}>{t('footer.terms')}</FooterLink>
            <FooterLink href={lp('/policies/privacy')}>{t('footer.privacy')}</FooterLink>
            <FooterLink href={lp('/policies/health-privacy')}>
              {t('footer.healthPrivacy')}
            </FooterLink>
          </div>
        </div>
      </div>
    </footer>
  );
}
