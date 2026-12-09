'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  getAddressBookCountryOptions,
  resolveShippingCountryCode,
} from '@/config/store.config';
import { useLocale } from '@/contexts/LocaleContext';
import { useSaleorAuth } from '@/contexts/SaleorAuthContext';
import { useTranslation } from '@/i18n';
import {
  AddressFormModal,
  EMPTY_ADDRESS_FORM_VALUES,
  type AddressFormValues,
} from '@/components/account/AddressFormModal';
import {
  createAddress,
  deleteAddress,
  fetchAddressValidationRules,
  fetchMyAddresses,
  setDefaultAddress,
  updateAddress,
  type AddressInput,
  type AddressValidationRules,
  type SaleorAddress,
} from '@/lib/saleor/account';
import {
  isAddressFieldRequired,
  shouldShowCountryArea,
} from '@/lib/address-fields';
import {
  formatPhoneForCountry,
  getDialCodeForCountry,
  getPhoneExampleForCountry,
  isSaleorPhoneValidationError,
  parsePhoneNumber,
  validateLocalPhoneForCountry,
} from '@/lib/phone-dial-codes';

type AddressFormState = AddressFormValues;

const EMPTY_FORM: AddressFormState = EMPTY_ADDRESS_FORM_VALUES;

function addressToForm(addr: SaleorAddress): AddressFormState {
  const country = addr.country.code;
  const { local } = parsePhoneNumber(addr.phone ?? '', country);
  return {
    firstName: addr.firstName,
    lastName: addr.lastName,
    companyName: addr.companyName ?? '',
    streetAddress1: addr.streetAddress1,
    streetAddress2: addr.streetAddress2 ?? '',
    city: addr.city,
    postalCode: addr.postalCode,
    countryArea: addr.countryArea ?? '',
    country,
    phoneDialCode: getDialCodeForCountry(country),
    phone: local,
  };
}

function formToInput(form: AddressFormState): AddressInput {
  return {
    firstName: form.firstName.trim(),
    lastName: form.lastName.trim(),
    companyName: form.companyName.trim() || undefined,
    streetAddress1: form.streetAddress1.trim(),
    streetAddress2: form.streetAddress2.trim() || undefined,
    city: form.city.trim(),
    postalCode: form.postalCode.trim(),
    countryArea: form.countryArea.trim() || undefined,
    country: form.country,
    phone: formatPhoneForCountry(form.country, form.phone.trim()),
  };
}

function phoneInvalidMessage(
  countryCode: string,
  t: (key: string, params?: Record<string, string | number>) => string,
): string {
  return t('address.phoneInvalidDetail', {
    dial: getDialCodeForCountry(countryCode),
    example: getPhoneExampleForCountry(countryCode),
  });
}

function isFieldRequired(
  rules: AddressValidationRules | null,
  field: string,
): boolean {
  return isAddressFieldRequired(rules, field);
}

export function AddressesPanel() {
  const { region } = useLocale();
  const { token, ready, error: authError, ensureToken, retryAuth } = useSaleorAuth();
  const { t } = useTranslation();
  const [addresses, setAddresses] = useState<SaleorAddress[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState<string | null>(null);
  const [editing, setEditing] = useState<SaleorAddress | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<AddressFormState>(EMPTY_FORM);
  const [validationRules, setValidationRules] =
    useState<AddressValidationRules | null>(null);
  const [saving, setSaving] = useState(false);
  const ensureOnceRef = useRef(false);

  const countryOptions = useMemo(
    () =>
      getAddressBookCountryOptions(region.channelSlug).map((c) => ({
        code: c.code,
        nameEn: c.nameEn,
      })),
    [region.channelSlug],
  );

  const loadAddresses = useCallback(async () => {
    if (!ready) return;

    if (!token) {
      setAddresses([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const list = await fetchMyAddresses(token);
      setAddresses(list);
    } catch {
      setActionError(t('address.loadError'));
    } finally {
      setLoading(false);
    }
  }, [ready, token]);

  useEffect(() => {
    if (ensureOnceRef.current) return;
    ensureOnceRef.current = true;
    void ensureToken();
  }, [ensureToken]);

  useEffect(() => {
    void loadAddresses();
  }, [loadAddresses]);

  useEffect(() => {
    const country = form.country || region.code;
    if (!country) return;
    void fetchAddressValidationRules(country).then(setValidationRules);
  }, [form.country, region.code]);

  const openCreate = () => {
    const resolved = resolveShippingCountryCode(region.code);
    // 国际站占位国家（US）不在可选列表内时，回落到列表首项，避免下拉与状态不一致
    const country = countryOptions.some((c) => c.code === resolved)
      ? resolved
      : (countryOptions[0]?.code ?? resolved);
    setEditing(null);
    setForm({
      ...EMPTY_FORM,
      country,
      phoneDialCode: getDialCodeForCountry(country),
    });
    setActionError(null);
    setShowForm(true);
  };

  const openEdit = (addr: SaleorAddress) => {
    setEditing(addr);
    setForm(addressToForm(addr));
    setActionError(null);
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditing(null);
    setForm(EMPTY_FORM);
    setValidationRules(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setActionError(null);

    let saleorToken = token ?? (await ensureToken());
    if (!saleorToken) {
      setActionError(t('address.saveError'));
      setSaving(false);
      return;
    }

    if (form.country === 'EU') {
      setActionError(t('address.invalidCountry'));
      setSaving(false);
      return;
    }

    if (!form.phone.trim()) {
      setActionError(t('address.phoneRequired'));
      setSaving(false);
      return;
    }

    if (!validateLocalPhoneForCountry(form.country, form.phone)) {
      setActionError(phoneInvalidMessage(form.country, t));
      setSaving(false);
      return;
    }

    try {
      const input = formToInput(form);
      const result = editing
        ? await updateAddress(saleorToken, editing.id, input)
        : await createAddress(saleorToken, input, 'SHIPPING');

      if (result.errors.length > 0) {
        setActionError(
          result.errors
            .map((msg) =>
              isSaleorPhoneValidationError(msg)
                ? phoneInvalidMessage(form.country, t)
                : msg,
            )
            .join('；'),
        );
        setSaving(false);
        return;
      }

      await loadAddresses();
      closeForm();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (/PermissionDenied|AUTHENTICATED_USER|permission/i.test(msg)) {
        setActionError(t('auth.sessionExpired'));
      } else if (isSaleorPhoneValidationError(msg)) {
        setActionError(phoneInvalidMessage(form.country, t));
      } else {
        setActionError(t('address.saveError'));
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSetDefault = async (id: string) => {
    if (!token) return;

    const errors = await setDefaultAddress(token, id, 'SHIPPING');
    if (errors.length) {
      setActionError(errors.join('；'));
      return;
    }
    await loadAddresses();
  };

  const handleDelete = async (id: string) => {
    if (!token) return;

    const errors = await deleteAddress(token, id);
    if (errors.length) {
      setActionError(errors.join('；'));
      return;
    }
    await loadAddresses();
  };

  const fieldRequired = (name: string) => isFieldRequired(validationRules, name);

  const authErrors = [
    t('auth.sessionExpired'),
    t('auth.tokenFailed'),
    t('auth.syncFailed'),
  ];
  const showRetry = authError != null && authErrors.includes(authError);

  return (
    <>
      <div className="acc-welcome">
        <h1>{t('address.title')}</h1>
        <p>{t('address.subtitle')}</p>
      </div>

      {(authError || actionError) && (
        <p className="acc-empty-note" style={{ color: '#c0392b' }}>
          {actionError ?? authError}
          {showRetry && (
            <>
              {' '}
              <button
                type="button"
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  color: '#e85d04',
                  cursor: 'pointer',
                  textDecoration: 'underline',
                }}
                onClick={() => void retryAuth()}
              >
                {t('auth.retry')}
              </button>
            </>
          )}
        </p>
      )}

      <div className="acc-card">
        <div className="acc-card-head">
          <h2>{t('address.list')}</h2>
          <button type="button" className="acc-btn-outline" onClick={openCreate}>
            {t('address.add')}
          </button>
        </div>

        {loading || !ready ? (
          <p className="acc-empty-note">{t('address.loading')}</p>
        ) : !token ? (
          <div className="acc-empty-block">
            <p>{t('address.loadFailed')}</p>
            <button type="button" className="acc-empty-cta" onClick={openCreate}>
              {t('address.addBtn')}
            </button>
          </div>
        ) : addresses.length === 0 ? (
          <div className="acc-empty-block">
            <p>{t('address.empty')}</p>
            <button type="button" className="acc-empty-cta" onClick={openCreate}>
              {t('address.addBtn')}
            </button>
          </div>
        ) : (
          <div className="acc-address-list">
            {addresses.map((addr) => (
              <div
                key={addr.id}
                className={`acc-address-card${
                  addr.isDefaultShippingAddress ? ' is-default' : ''
                }`}
              >
                {addr.isDefaultShippingAddress && (
                  <span className="acc-address-tag">{t('address.default')}</span>
                )}
                <p className="acc-address-name">
                  {addr.firstName} {addr.lastName}
                  {addr.phone ? ` · ${addr.phone}` : ''}
                </p>
                <p className="acc-address-lines">{addr.streetAddress1}</p>
                {addr.streetAddress2 && (
                  <p className="acc-address-lines">{addr.streetAddress2}</p>
                )}
                <p className="acc-address-lines">
                  {addr.city}
                  {addr.countryArea ? `, ${addr.countryArea}` : ''} {addr.postalCode}{' '}
                  {addr.country.country}
                </p>
                <div className="acc-address-actions">
                  {!addr.isDefaultShippingAddress && (
                    <button type="button" onClick={() => handleSetDefault(addr.id)}>
                      {t('address.setDefault')}
                    </button>
                  )}
                  <button type="button" onClick={() => openEdit(addr)}>
                    {t('address.edit')}
                  </button>
                  <button
                    type="button"
                    className="is-danger"
                    onClick={() => handleDelete(addr.id)}
                  >
                    {t('address.delete')}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showForm && (
        <AddressFormModal
          title={editing ? t('address.editTitle') : t('address.addTitle')}
          form={form}
          onChange={setForm}
          countryOptions={countryOptions}
          onClose={closeForm}
          onSubmit={handleSubmit}
          saving={saving}
          error={actionError}
          isRequired={fieldRequired}
          showCountryArea={shouldShowCountryArea(validationRules)}
          countryAreaLabel={validationRules?.countryAreaType ?? undefined}
        />
      )}
    </>
  );
}
