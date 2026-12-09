'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from '@/i18n';
import { translateCountryName } from '@/i18n/translate';
import { PhoneField } from '@/components/account/PhoneField';
import { isAddressFieldRequired } from '@/lib/address-fields';
import { countryCodeToFlagEmoji } from '@/lib/market/country-flag-emoji';
import { getDialCodeForCountry } from '@/lib/phone-dial-codes';
import '@/styles/account.css';

export interface AddressFormValues {
  firstName: string;
  lastName: string;
  companyName: string;
  streetAddress1: string;
  streetAddress2: string;
  city: string;
  postalCode: string;
  countryArea: string;
  country: string;
  phoneDialCode: string;
  phone: string;
}

export const EMPTY_ADDRESS_FORM_VALUES: AddressFormValues = {
  firstName: '',
  lastName: '',
  companyName: '',
  streetAddress1: '',
  streetAddress2: '',
  city: '',
  postalCode: '',
  countryArea: '',
  country: '',
  phoneDialCode: '+43',
  phone: '',
};

interface AddressFormModalProps {
  title: string;
  form: AddressFormValues;
  onChange: (next: AddressFormValues) => void;
  countryOptions: { code: string; nameEn: string }[];
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  saving: boolean;
  error?: string | null;
  /** 字段是否必填；不传则按默认必填项判断 */
  isRequired?: (field: string) => boolean;
  /** 是否显示省/州字段（由 Saleor 地址校验规则决定） */
  showCountryArea?: boolean;
  countryAreaLabel?: string;
}

export function AddressFormModal({
  title,
  form,
  onChange,
  countryOptions,
  onClose,
  onSubmit,
  saving,
  error,
  isRequired,
  showCountryArea = false,
  countryAreaLabel,
}: AddressFormModalProps) {
  const { t, languageCode } = useTranslation();
  const req = (field: string) =>
    isRequired ? isRequired(field) : isAddressFieldRequired(null, field);
  const set = (patch: Partial<AddressFormValues>) => onChange({ ...form, ...patch });
  const setCountry = (country: string) =>
    onChange({
      ...form,
      country,
      phoneDialCode: getDialCodeForCountry(country),
    });
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const scrollY = window.scrollY;
    const prevOverflow = document.body.style.overflow;
    const prevPosition = document.body.style.position;
    const prevTop = document.body.style.top;
    const prevWidth = document.body.style.width;
    document.body.classList.add('acc-modal-open');
    document.body.style.overflow = 'hidden';
    document.body.style.position = 'fixed';
    document.body.style.top = `-${scrollY}px`;
    document.body.style.width = '100%';
    return () => {
      document.body.classList.remove('acc-modal-open');
      document.body.style.overflow = prevOverflow;
      document.body.style.position = prevPosition;
      document.body.style.top = prevTop;
      document.body.style.width = prevWidth;
      window.scrollTo(0, scrollY);
    };
  }, []);

  if (!mounted) return null;

  return createPortal(
    <div className="acc-modal-backdrop" onClick={onClose}>
      <div
        className="acc-modal acc-modal--address"
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <h3>{title}</h3>
        {/* <p className="acc-address-hint">{t('address.exampleHint')}</p> */}
        <form className="acc-address-form" onSubmit={onSubmit}>
          <div className="acc-form-row acc-form-row-3">
            <label>
              {t('address.firstName')}
              <input
                value={form.firstName}
                onChange={(e) => set({ firstName: e.target.value })}
                required={req('firstName')}
                autoComplete="given-name"
              />
            </label>
            <label>
              {t('address.lastName')}
              <input
                value={form.lastName}
                onChange={(e) => set({ lastName: e.target.value })}
                required={req('lastName')}
                autoComplete="family-name"
              />
            </label>
            <PhoneField
              countryCode={form.country}
              localNumber={form.phone}
              availableCountryCodes={countryOptions.map((c) => c.code)}
              required={req('phone')}
              onCountryChange={setCountry}
              onLocalChange={(phone) => set({ phone })}
            />
          </div>

          <label className="acc-form-span-full">
            {t('address.street1')}
            <input
              value={form.streetAddress1}
              onChange={(e) => set({ streetAddress1: e.target.value })}
              required={req('streetAddress1')}
              autoComplete="address-line1"
            />
          </label>

          <div className="acc-form-row acc-form-row-3">
            <label>
              {t('address.street2')}
              <input
                value={form.streetAddress2}
                onChange={(e) => set({ streetAddress2: e.target.value })}
                autoComplete="address-line2"
              />
            </label>
            <label>
              {t('address.city')}
              <input
                value={form.city}
                onChange={(e) => set({ city: e.target.value })}
                required={req('city')}
                autoComplete="address-level2"
              />
            </label>
            <label>
              {t('address.postal')}
              <input
                value={form.postalCode}
                onChange={(e) => set({ postalCode: e.target.value })}
                required={req('postalCode')}
                autoComplete="postal-code"
              />
            </label>
          </div>

          <div className="acc-form-row acc-form-row-3">
            <label>
              {t('address.country')}
              <select
                value={form.country}
                onChange={(e) => setCountry(e.target.value)}
                required
                autoComplete="country"
              >
                <option value="">{t('address.selectCountry')}</option>
                {countryOptions.map((c) => (
                  <option key={c.code} value={c.code}>
                    {countryCodeToFlagEmoji(c.code)}{' '}
                    {translateCountryName(languageCode, c)} ({c.code})
                  </option>
                ))}
              </select>
            </label>
            {showCountryArea ? (
              <label>
                {countryAreaLabel ?? t('address.countryArea')}
                <input
                  value={form.countryArea}
                  onChange={(e) => set({ countryArea: e.target.value })}
                  required={req('countryArea')}
                />
              </label>
            ) : (
              <span className="acc-form-spacer" aria-hidden="true" />
            )}
            <label>
              {t('address.company')}
              <input
                value={form.companyName}
                onChange={(e) => set({ companyName: e.target.value })}
                autoComplete="organization"
              />
            </label>
          </div>

          {error && <p className="acc-form-error">{error}</p>}
          <div className="acc-form-actions">
            <button
              type="button"
              className="acc-btn-secondary"
              onClick={onClose}
              disabled={saving}
            >
              {t('address.cancel')}
            </button>
            <button type="submit" className="acc-btn-primary" disabled={saving}>
              {saving ? t('address.saving') : t('address.save')}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
