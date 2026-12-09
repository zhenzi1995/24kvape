'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { getCountry } from '@/config/store.config';
import { CountryFlag } from '@/components/locale/CountryFlag';
import { useTranslation } from '@/i18n';
import { translateCountryName } from '@/i18n/translate';
import type { DialCodeOption } from '@/lib/phone-dial-codes';
import { getDialCodeForCountry } from '@/lib/phone-dial-codes';

interface DialCodeSelectProps {
  countryCode: string;
  options: DialCodeOption[];
  onChange: (countryCode: string) => void;
}

export function DialCodeSelect({ countryCode, options, onChange }: DialCodeSelectProps) {
  const { t, languageCode } = useTranslation();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  const selected = useMemo(() => {
    return (
      options.find((o) => o.countryCode === countryCode) ??
      options.find((o) => o.dial === getDialCodeForCountry(countryCode)) ??
      options[0]
    );
  }, [options, countryCode]);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [open]);

  const flagRegion = (code: string) => {
    const country = getCountry(code);
    return country ?? { flagColors: ['#e8e8e8', '#ccc'] as [string, string] };
  };

  return (
    <div className="acc-dial-select" ref={rootRef}>
      <button
        type="button"
        className="acc-dial-select-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((v) => !v)}
      >
        {selected && (
          <>
            <CountryFlag region={flagRegion(selected.countryCode)} className="acc-dial-flag" />
            <span className="acc-dial-value">{selected.dial}</span>
          </>
        )}
        <span className="acc-dial-chevron" aria-hidden="true" />
      </button>

      {open && (
        <ul className="acc-dial-select-list" id={listId} role="listbox">
          {options.map((opt) => {
            const country = getCountry(opt.countryCode);
            const name = country
              ? translateCountryName(languageCode, country)
              : opt.countryCode;
            const active = opt.countryCode === countryCode;
            return (
              <li key={opt.countryCode} role="presentation">
                <button
                  type="button"
                  role="option"
                  aria-selected={active}
                  className={`acc-dial-select-item${active ? ' is-active' : ''}`}
                  onClick={() => {
                    onChange(opt.countryCode);
                    setOpen(false);
                  }}
                >
                  <CountryFlag region={flagRegion(opt.countryCode)} className="acc-dial-flag" />
                  <span className="acc-dial-item-name">{name}</span>
                  <span className="acc-dial-item-code">{opt.dial}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <span className="sr-only">{t('address.phoneDialCode')}</span>
    </div>
  );
}
