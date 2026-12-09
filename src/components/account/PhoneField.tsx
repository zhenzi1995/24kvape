'use client';

import { useMemo } from 'react';
import { useTranslation } from '@/i18n';
import { DialCodeSelect } from '@/components/account/DialCodeSelect';
import { getDialCodeOptions, getPhoneExampleForCountry } from '@/lib/phone-dial-codes';

interface PhoneFieldProps {
  countryCode: string;
  localNumber: string;
  availableCountryCodes: string[];
  required?: boolean;
  onCountryChange: (countryCode: string) => void;
  onLocalChange: (local: string) => void;
}

export function PhoneField({
  countryCode,
  localNumber,
  availableCountryCodes,
  required = false,
  onCountryChange,
  onLocalChange,
}: PhoneFieldProps) {
  const { t } = useTranslation();

  const dialOptions = useMemo(
    () => getDialCodeOptions(availableCountryCodes),
    [availableCountryCodes],
  );

  return (
    <label className="acc-phone-label">
      {t('address.phone')}
      <div className="acc-phone-field">
        <DialCodeSelect
          countryCode={countryCode}
          options={dialOptions}
          onChange={onCountryChange}
        />
        <input
          className="acc-phone-number"
          type="tel"
          value={localNumber}
          onChange={(e) => onLocalChange(e.target.value.replace(/[^\d\s]/g, ''))}
          required={required}
          autoComplete="tel-national"
          inputMode="numeric"
          placeholder={getPhoneExampleForCountry(countryCode)}
        />
      </div>
    </label>
  );
}
