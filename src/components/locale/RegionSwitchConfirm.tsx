'use client';

import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import type { ChannelConfig } from '@/config/store.config';
import type { RegionOption } from '@/lib/locale';
import { useTranslation } from '@/i18n';

interface RegionSwitchConfirmProps {
  region: RegionOption | null;
  channel: ChannelConfig | null;
  channelWillChange: boolean;
  hasCartItems: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

function nativeRegionLabel(region: RegionOption): string {
  if (region.code === 'GLOBAL') return 'Worldwide';
  return region.nameNative || region.nameEn || region.name;
}

export function RegionSwitchConfirm({
  region,
  channel,
  channelWillChange,
  hasCartItems,
  onConfirm,
  onCancel,
}: RegionSwitchConfirmProps) {
  const { t } = useTranslation();

  useEffect(() => {
    if (!region) return;
    document.body.classList.add('nav-locked');
    // 不关侧栏：确认状态在 LanguageMenu 里，关抽屉会卸载菜单导致弹窗闪没
    // 确认框已 portal 到 body 且 z-index 高于侧栏，盖在菜单上即可
    return () => document.body.classList.remove('nav-locked');
  }, [region]);

  if (!region || typeof document === 'undefined') return null;

  const regionLabel = nativeRegionLabel(region);

  return createPortal(
    <div className="locale-modal-backdrop locale-modal-backdrop--switch" onClick={onCancel}>
      <div
        className="locale-modal locale-switch-confirm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="region-switch-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="locale-modal-close locale-confirm-close"
          aria-label={t('common.close')}
          onClick={onCancel}
        >
          ×
        </button>

        <div className="locale-confirm">
          <h2 id="region-switch-title">
            {t('locale.switchTitle', { region: regionLabel })}
          </h2>
          <p className="locale-confirm-warn">
            {t('locale.switchWarn')}
            {hasCartItems ? t('locale.switchCart') : ''}
            {channelWillChange && channel && (
              <>
                <br />
                {t('locale.switchChannel', {
                  site: channel.siteLabel,
                  slug: channel.slug,
                })}
              </>
            )}
          </p>
          {region.code === 'GLOBAL' ? (
            <p className="locale-confirm-hint">{t('locale.internationalHint')}</p>
          ) : (
            <p className="locale-confirm-hint">{t('locale.switchChannelHint')}</p>
          )}
          <div className="locale-confirm-actions">
            <button
              type="button"
              className="locale-btn-primary"
              onClick={onConfirm}
            >
              {t('locale.switchConfirm', { region: regionLabel })}
            </button>
            <button
              type="button"
              className="locale-btn-secondary"
              onClick={onCancel}
            >
              {t('locale.cancel')}
            </button>
          </div>
          <p className="locale-confirm-legal">{t('locale.switchLegal')}</p>
        </div>
      </div>
    </div>,
    document.body,
  );
}
