'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { useCart, type CartItem } from '@/contexts/CartContext';
import { useLocale } from '@/contexts/LocaleContext';
import { formatCurrency } from '@/lib/locale';
import {
  getLocalMarketCountry,
  getShippingCountryOptions,
  isShippingCountryAllowedForChannel,
  marketSegmentFromChannelSlug,
  resolveShippingCountryCode,
} from '@/config/store.config';
import { localizePath } from '@/lib/market/market-path';
import { translateCountryName } from '@/i18n/translate';
import {
  expandPaymentOptions,
  isStorePaymentGateway,
  type CheckoutPayOption,
} from '@/lib/saleor/payment-options';
import type { AddressInput, SaleorAddress } from '@/lib/saleor/account';
import {
  createAddress,
  fetchAddressValidationRules,
  fetchMyAddresses,
  type AddressValidationRules,
} from '@/lib/saleor/account';
import {
  formatPhoneForCountry,
  getDialCodeForCountry,
  getPhoneExampleForCountry,
  isSaleorPhoneValidationError,
  validateLocalPhoneForCountry,
} from '@/lib/phone-dial-codes';
import {
  countryAreaOptionsFor,
  isAddressFieldRequired,
  normalizeCountryArea,
  normalizePostalCode,
  sanitizeCheckoutAddress,
  shouldShowCountryArea,
} from '@/lib/address-fields';
import { useLocalizedPath } from '@/hooks/useLocalizedPath';
import { useTranslation } from '@/i18n';
import { useRawLogtoClient } from '@/hooks/useRawLogtoClient';
import { useSaleorAuth } from '@/contexts/SaleorAuthContext';
import { useLogtoUser } from '@/hooks/useLogtoUser';
import {
  AddressFormModal,
  EMPTY_ADDRESS_FORM_VALUES,
  type AddressFormValues,
} from '@/components/account/AddressFormModal';
import {
  cartItemsToSuccessItems,
  saveOrderSuccess,
  type OrderSuccessAddress,
} from '@/lib/cart/order-success';
import { scheduleIdle } from '@/lib/runtime/schedule-idle';
import { api, type AuthTokens, type PayResult } from '@/sdk';
import { safeGetAuthTokens } from '@/lib/auth/logto-safe-token';
import { getOrderMin, meetsOrderMin } from '@/lib/cart/quantity';
import {
  LocalMarketSwitch,
  localMarketFromPhone,
} from '@/components/cart/LocalMarketSwitch';
import { brandKey } from '@/config/brand';

export type CartMobileDockState = {
  disabled: boolean;
  label: string;
  dueAmount: number;
  onPay: () => void;
};

interface CartPayPanelProps {
  selectedItems: CartItem[];
  subtotal: number;
  currency: string;
  embedded?: boolean;
  buyNow?: boolean;
  shippingAmount?: number | null;
  onShippingEstimate?: (
    info: { amount: number; currency: string } | null,
  ) => void;
  /** 手机底栏合计/结算：由 CartView 常驻渲染，避免动态加载丢栏 */
  onMobileDock?: (state: CartMobileDockState) => void;
}

interface AddressForm {
  firstName: string;
  lastName: string;
  streetAddress1: string;
  city: string;
  postalCode: string;
  countryArea: string;
  country: string;
  phone: string;
  email: string;
}

type MethodEligibility = {
  visible?: boolean;
  selectable?: boolean;
  allowed: boolean;
  reason?: string | null;
  estimatedDiscount?: number;
  discount?: {
    percentOff: number | null;
    fixedAmountOff: number | null;
  };
  account?: {
    currency: string;
    accountName: string;
    bankName: string;
    accountNumber: string;
    routingOrBic: string | null;
    extraNote: string | null;
  } | null;
  instructions?: string | null;
  skipped?: boolean;
};

function payOptionLabel(option: CheckoutPayOption, t: (key: string) => string) {
  const gw = option.gatewayId.toLowerCase();
  const storePay = isStorePaymentGateway({ id: option.gatewayId });
  if (option.method === 'bank' && storePay) {
    return t('pay.gateway.bank');
  }
  if (option.method === 'cod' && storePay) {
    return t('pay.gateway.cod');
  }
  // identifier 改成 saleor.payments 后，旧包未识别时仍显示友好名
  if (gw.includes('saleor.payments') || gw.includes('saleor-payments')) {
    return option.method === 'bank' ? t('pay.gateway.bank') : t('pay.gateway.cod');
  }
  if (option.gatewayId.includes('gift-card')) return t('pay.gateway.giftCard');
  if (option.gatewayId.includes('stripe')) return t('pay.gateway.stripe');
  if (option.gatewayId.includes('paypal')) return 'PayPal';
  if (option.gatewayId.includes('dummy')) return t('pay.gateway.dummy');
  return option.gatewayId;
}

function addressToCheckoutInput(addr: SaleorAddress): AddressInput {
  return {
    firstName: addr.firstName,
    lastName: addr.lastName,
    streetAddress1: addr.streetAddress1,
    streetAddress2: addr.streetAddress2 || undefined,
    city: addr.city,
    postalCode: addr.postalCode,
    countryArea: addr.countryArea?.trim() || undefined,
    country: addr.country.code,
    phone: addr.phone?.trim() || undefined,
  };
}

function dedupeAddresses(list: SaleorAddress[]): SaleorAddress[] {
  const seen = new Set<string>();
  return list.filter((addr) => {
    if (!addr.id || seen.has(addr.id)) return false;
    seen.add(addr.id);
    return true;
  });
}

function shippingCountryForChannel(channelSlug: string, regionCode: string, current?: string) {
  const options = getShippingCountryOptions(channelSlug as never);
  if (current && options.some((c) => c.code === current)) return current;
  const resolved = resolveShippingCountryCode(regionCode);
  if (options.some((c) => c.code === resolved)) return resolved;
  return options[0]?.code ?? resolved;
}

function AddressSummary({ addr }: { addr: SaleorAddress }) {
  return (
    <>
      <div className="cart-pay-address-summary-name">
        {addr.firstName} {addr.lastName}
        {addr.phone ? ` · ${addr.phone}` : ''}
      </div>
      <div className="cart-pay-address-summary-lines">
        <div>{addr.streetAddress1}</div>
        {addr.streetAddress2 && <div>{addr.streetAddress2}</div>}
        <div>
          {addr.city} {addr.postalCode} {addr.country?.country ?? ''}
        </div>
      </div>
    </>
  );
}

export function CartPayPanel({
  selectedItems,
  subtotal,
  currency,
  embedded = false,
  buyNow = false,
  shippingAmount = null,
  onShippingEstimate,
  onMobileDock,
}: CartPayPanelProps) {
  const router = useRouter();
  const { region, languageCode, channelSlug } = useLocale();
  const { lp } = useLocalizedPath();
  const { t } = useTranslation();
  const { removeItems } = useCart();
  const { client, isAuthenticated } = useRawLogtoClient();
  const { token, ready, ensureToken } = useSaleorAuth();
  const { email: accountEmail } = useLogtoUser();

  const [payOptions, setPayOptions] = useState<CheckoutPayOption[]>([]);
  const [selectedPayKey, setSelectedPayKey] = useState('');
  const [loadingGateways, setLoadingGateways] = useState(true);
  const [codEligibility, setCodEligibility] = useState<MethodEligibility | null>(
    null,
  );
  const [bankEligibility, setBankEligibility] =
    useState<MethodEligibility | null>(null);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shippingError, setShippingError] = useState<string | null>(null);
  const userPickedAddressRef = useRef(false);

  const [savedAddresses, setSavedAddresses] = useState<SaleorAddress[]>([]);
  const [loadingAddresses, setLoadingAddresses] = useState(false);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [selectModalOpen, setSelectModalOpen] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addSaving, setAddSaving] = useState(false);
  const [addFormError, setAddFormError] = useState<string | null>(null);
  const [addForm, setAddForm] = useState<AddressFormValues>(
    EMPTY_ADDRESS_FORM_VALUES,
  );
  const [addValidationRules, setAddValidationRules] =
    useState<AddressValidationRules | null>(null);

  const [form, setForm] = useState<AddressForm>(() => ({
    firstName: '',
    lastName: '',
    streetAddress1: '',
    city: '',
    postalCode: '',
    countryArea: '',
    country: shippingCountryForChannel(channelSlug, region.code),
    phone: '',
    email: '',
  }));
  const [guestValidationRules, setGuestValidationRules] =
    useState<AddressValidationRules | null>(null);

  const countryOptions = useMemo(
    () =>
      getShippingCountryOptions(channelSlug).map((c) => ({
        code: c.code,
        nameEn: c.nameEn,
      })),
    [channelSlug],
  );

  const addressBookMode =
    isAuthenticated && ready && !loadingAddresses;
  const hasSavedAddresses = savedAddresses.length > 0;
  const selectedAddress = savedAddresses.find((a) => a.id === selectedAddressId);

  const guestAreaOptions = countryAreaOptionsFor(
    form.country,
    guestValidationRules,
  );
  const guestNeedsCountryArea =
    guestAreaOptions.length > 0 || shouldShowCountryArea(guestValidationRules);
  const guestCountryAreaRequired =
    guestNeedsCountryArea &&
    (form.country === 'JP' ||
      isAddressFieldRequired(guestValidationRules, 'countryArea'));

  const guestAddressReady = Boolean(
    form.firstName.trim() &&
      form.lastName.trim() &&
      form.streetAddress1.trim() &&
      form.city.trim() &&
      form.postalCode.trim() &&
      form.country &&
      (!guestCountryAreaRequired || form.countryArea.trim()) &&
      isShippingCountryAllowedForChannel(channelSlug, form.country),
  );

  /** 国际站下，该国家若有本地渠道，返回本地站入口（路径如 /hu + 国名），否则 null */
  const localMarketTargetFor = (
    countryCode: string,
  ): { href: string; country: string } | null => {
    if (channelSlug !== 'hub-market') return null;
    const local = getLocalMarketCountry(countryCode);
    if (!local) return null;
    return {
      href: localizePath('/', marketSegmentFromChannelSlug(local.channelSlug)),
      country: translateCountryName(languageCode, local),
    };
  };

  /** 当前渠道不能发往该国家时的提示：国际站遇到有本地渠道的国家，引导去本地站 */
  const cannotShipMessageFor = (countryCode: string): string => {
    if (channelSlug === 'hub-market') {
      const local = getLocalMarketCountry(countryCode);
      if (local) {
        return t('pay.addressUseLocalMarket', {
          country: translateCountryName(languageCode, local),
          path: localizePath('/', marketSegmentFromChannelSlug(local.channelSlug)),
        });
      }
      return t('checkout.noShipping');
    }
    return channelSlug === 'jp-market'
      ? t('pay.addressCannotShipJp')
      : t('pay.addressCannotShipEu');
  };

  const addressCannotShipMessage = useMemo(() => {
    if (!selectedAddress?.country?.code) return null;
    if (
      isShippingCountryAllowedForChannel(
        channelSlug,
        selectedAddress.country.code,
      )
    ) {
      return null;
    }
    return cannotShipMessageFor(selectedAddress.country.code);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channelSlug, selectedAddress, t, languageCode]);
  const addressLocalMarket = selectedAddress?.country?.code
    ? localMarketTargetFor(selectedAddress.country.code)
    : null;

  /** 访客表单：国家下拉里没有 PL/HU/JP，用已填电话区号推断（+48/+36/+81） */
  const guestPhoneLocalMarket = useMemo(() => {
    if (channelSlug !== 'hub-market') return null;
    if (addressBookMode) return null;
    return localMarketFromPhone(form.phone);
  }, [channelSlug, addressBookMode, form.phone]);

  const openAddModal = () => {
    const country = shippingCountryForChannel(channelSlug, region.code);
    setAddFormError(null);
    setAddForm({
      ...EMPTY_ADDRESS_FORM_VALUES,
      country,
      phoneDialCode: getDialCodeForCountry(country),
    });
    setAddModalOpen(true);
  };

  useEffect(() => {
    if (!addModalOpen) return;
    const country = addForm.country || region.code;
    if (!country) return;
    void fetchAddressValidationRules(country).then(setAddValidationRules);
  }, [addModalOpen, addForm.country, region.code]);

  useEffect(() => {
    if (isAuthenticated || !form.country) {
      setGuestValidationRules(null);
      return;
    }
    let cancelled = false;
    void fetchAddressValidationRules(form.country).then((rules) => {
      if (!cancelled) setGuestValidationRules(rules);
    });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, form.country]);

  useEffect(() => {
    const normalized = normalizeCountryArea(form.countryArea);
    if (normalized === form.countryArea) return;
    setForm((prev) =>
      prev.countryArea === form.countryArea
        ? { ...prev, countryArea: normalized }
        : prev,
    );
  }, [form.countryArea]);

  const fetchShippingEstimate = useCallback(
    async (address: AddressInput) => {
      if (!onShippingEstimate || !selectedItems.length) return;
      try {
        const data = await api.checkout.estimate({
          lines: selectedItems.map((item) => ({
            slug: item.slug,
            quantity: item.quantity,
            variantId: item.variantId,
            sourceChannel: item.sourceChannel,
          })),
          email: accountEmail.trim() || form.email.trim() || undefined,
          address,
        });
        if (data.errors?.length) {
          setShippingError(data.errors.join('；'));
          onShippingEstimate(null);
          return;
        }
        if (!data.shippingMethods?.length) {
          setShippingError(t('checkout.noShipping'));
          onShippingEstimate(null);
          return;
        }
        setShippingError(null);
        if (data.shipping) {
          onShippingEstimate(data.shipping);
        } else {
          onShippingEstimate(null);
        }
      } catch {
        onShippingEstimate(null);
      }
    },
    [accountEmail, form.email, onShippingEstimate, selectedItems, t],
  );

  const handleCreateAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddFormError(null);
    setError(null);

    if (
      !addForm.firstName.trim() ||
      !addForm.lastName.trim() ||
      !addForm.streetAddress1.trim() ||
      !addForm.city.trim() ||
      !addForm.postalCode.trim() ||
      !addForm.country.trim() ||
      !addForm.phone.trim()
    ) {
      setAddFormError(t('pay.fillAddress'));
      return;
    }

    if (
      shouldShowCountryArea(addValidationRules) &&
      isAddressFieldRequired(addValidationRules, 'countryArea') &&
      !addForm.countryArea.trim()
    ) {
      setAddFormError(t('pay.fillAddress'));
      return;
    }

    if (!validateLocalPhoneForCountry(addForm.country, addForm.phone)) {
      setAddFormError(
        t('address.phoneInvalidDetail', {
          dial: getDialCodeForCountry(addForm.country),
          example: getPhoneExampleForCountry(addForm.country),
        }),
      );
      return;
    }

    if (
      !isShippingCountryAllowedForChannel(channelSlug, addForm.country)
    ) {
      setAddFormError(cannotShipMessageFor(addForm.country));
      return;
    }

    setAddSaving(true);
    try {
      const saleorToken = token ?? (await ensureToken());
      if (!saleorToken) {
        setAddFormError(t('address.saveError'));
        return;
      }

      // 日本邮编去掉连字符，避免 Saleor 校验失败
      const postalCode =
        addForm.country === 'JP'
          ? addForm.postalCode.trim().replace(/-/g, '')
          : addForm.postalCode.trim();

      const result = await createAddress(
        saleorToken,
        {
          firstName: addForm.firstName.trim(),
          lastName: addForm.lastName.trim(),
          companyName: addForm.companyName.trim() || undefined,
          streetAddress1: addForm.streetAddress1.trim(),
          streetAddress2: addForm.streetAddress2.trim() || undefined,
          city: addForm.city.trim(),
          postalCode,
          countryArea: addForm.countryArea.trim() || undefined,
          country: addForm.country,
          phone: formatPhoneForCountry(addForm.country, addForm.phone.trim()),
        },
        'SHIPPING',
      );

      if (result.errors.length) {
        setAddFormError(
          result.errors
            .map((msg) =>
              isSaleorPhoneValidationError(msg)
                ? t('address.phoneInvalidDetail', {
                    dial: getDialCodeForCountry(addForm.country),
                    example: getPhoneExampleForCountry(addForm.country),
                  })
                : msg,
            )
            .join('；'),
        );
        return;
      }

      // 先关弹窗并选中新地址，再后台刷新列表（避免刷新卡住导致弹窗不关）
      if (result.address?.id) {
        setSavedAddresses((prev) =>
          dedupeAddresses([result.address!, ...prev]),
        );
        setSelectedAddressId(result.address.id);
      }
      setAddModalOpen(false);
      void loadSavedAddresses();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (/PermissionDenied|AUTHENTICATED_USER|permission/i.test(msg)) {
        setAddFormError(t('auth.sessionExpired'));
      } else if (isSaleorPhoneValidationError(msg)) {
        setAddFormError(
          t('address.phoneInvalidDetail', {
            dial: getDialCodeForCountry(addForm.country),
            example: getPhoneExampleForCountry(addForm.country),
          }),
        );
      } else {
        setAddFormError(msg || t('address.saveError'));
      }
    } finally {
      setAddSaving(false);
    }
  };

  const pickAddress = (id: string, shippable: boolean) => {
    if (!id || !shippable) return;
    userPickedAddressRef.current = true;
    setSelectedAddressId(id);
    setSelectModalOpen(false);
    setShippingError(null);
  };

  useEffect(() => {
    if (!selectModalOpen) return;
    document.body.classList.add('cart-pay-modal-open');
    return () => document.body.classList.remove('cart-pay-modal-open');
  }, [selectModalOpen]);

  const loadSavedAddresses = useCallback(async () => {
    if (!isAuthenticated) {
      setSavedAddresses([]);
      setSelectedAddressId('');
      return;
    }

    if (!ready) return;

    if (!token) {
      setSavedAddresses([]);
      setSelectedAddressId('');
      return;
    }

    setLoadingAddresses(true);
    try {
      const list = dedupeAddresses(await fetchMyAddresses(token));
      setSavedAddresses(list);
      setSelectedAddressId((prev) => {
        if (
          userPickedAddressRef.current &&
          prev &&
          list.some((a) => a.id === prev)
        ) {
          return prev;
        }
        return (
          list.find((a) => a.isDefaultShippingAddress)?.id ?? list[0]?.id ?? ''
        );
      });
    } catch {
      setSavedAddresses([]);
      setSelectedAddressId('');
    } finally {
      setLoadingAddresses(false);
    }
  }, [isAuthenticated, ready, token]);

  useEffect(() => {
    if (!isAuthenticated) return;
    void ensureToken();
  }, [isAuthenticated, ensureToken]);

  useEffect(() => {
    void loadSavedAddresses();
  }, [loadSavedAddresses]);

  useEffect(() => {
    if (!isAuthenticated) {
      onShippingEstimate?.(null);
      return;
    }
    if (!addressBookMode || !hasSavedAddresses || !selectedAddressId) {
      onShippingEstimate?.(null);
      return;
    }
    const addr = savedAddresses.find((a) => a.id === selectedAddressId);
    if (!addr) {
      onShippingEstimate?.(null);
      return;
    }
    const timer = window.setTimeout(() => {
      void fetchShippingEstimate(addressToCheckoutInput(addr));
    }, 400);
    return () => window.clearTimeout(timer);
  }, [
    isAuthenticated,
    addressBookMode,
    hasSavedAddresses,
    selectedAddressId,
    savedAddresses,
    fetchShippingEstimate,
    onShippingEstimate,
  ]);

  useEffect(() => {
    if (isAuthenticated) {
      // 登录用户走地址簿估价
      return;
    }
    if (!guestAddressReady) {
      setShippingError(null);
      onShippingEstimate?.(null);
      return;
    }
    const timer = window.setTimeout(() => {
      void fetchShippingEstimate(
        sanitizeCheckoutAddress({
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          streetAddress1: form.streetAddress1.trim(),
          city: form.city.trim(),
          postalCode: form.postalCode.trim(),
          country: form.country,
          countryArea: normalizeCountryArea(form.countryArea) || undefined,
          phone: form.phone.trim() || undefined,
        }),
      );
    }, 400);
    return () => window.clearTimeout(timer);
  }, [
    isAuthenticated,
    guestAddressReady,
    form.firstName,
    form.lastName,
    form.streetAddress1,
    form.city,
    form.postalCode,
    form.countryArea,
    form.country,
    form.phone,
    fetchShippingEstimate,
    onShippingEstimate,
  ]);

  useEffect(() => {
    setForm((prev) => {
      const country = shippingCountryForChannel(channelSlug, region.code, prev.country);
      if (country === prev.country) return prev;
      return { ...prev, country };
    });
  }, [region.code, channelSlug]);

  useEffect(() => {
    if (accountEmail && !form.email) {
      setForm((prev) => ({ ...prev, email: accountEmail }));
    }
  }, [accountEmail, form.email]);

  useEffect(() => {
    let cancelled = false;
    const loadGateways = () => {
      setLoadingGateways(true);
      void api.payment
        .gateways({ currency })
        .then(async (list) => {
          if (cancelled) return;
          const hasStorePay = list.some(isStorePaymentGateway);

          let codElig: MethodEligibility | null = null;
          let bankElig: MethodEligibility | null = null;

          if (hasStorePay) {
            const lines = selectedItems
              .filter((item) => item.variantId)
              .map((item) => ({
                variantId: item.variantId as string,
                lineTotal: item.amount * item.quantity,
              }));
            const input = {
              amount: subtotal,
              email: accountEmail || form.email || undefined,
              currency,
              variantIds: lines.map((line) => line.variantId),
              lines,
            };
            [codElig, bankElig] = await Promise.all([
              api.payment.eligibility('cod', input),
              api.payment.eligibility('bank', input),
            ]);
          }

          if (cancelled) return;

          const codVisible =
            !hasStorePay ||
            Boolean(codElig?.skipped) ||
            Boolean(codElig?.visible ?? codElig?.allowed);
          const codSelectable =
            !hasStorePay ||
            Boolean(codElig?.skipped) ||
            Boolean(codElig?.selectable ?? codElig?.allowed);
          const bankVisible =
            hasStorePay &&
            !bankElig?.skipped &&
            Boolean(bankElig?.visible ?? bankElig?.allowed);
          const bankSelectable =
            hasStorePay &&
            !bankElig?.skipped &&
            Boolean(bankElig?.selectable ?? bankElig?.allowed);

          const options = expandPaymentOptions(list, {
            cod: codVisible
              ? {
                  visible: true,
                  selectable: codSelectable,
                  tip: codElig?.reason ?? null,
                }
              : { visible: false, selectable: false },
            bank: bankVisible
              ? {
                  visible: true,
                  selectable: bankSelectable,
                  tip: bankElig?.reason ?? null,
                }
              : { visible: false, selectable: false },
          });

          setCodEligibility(codElig);
          setBankEligibility(bankElig);
          setPayOptions(options);
          setSelectedPayKey((prev) => {
            const selectable = options.filter((o) => o.selectable);
            if (selectable.some((o) => o.key === prev)) return prev;
            return selectable[0]?.key ?? options[0]?.key ?? '';
          });
        })
        .finally(() => {
          if (!cancelled) setLoadingGateways(false);
        });
    };

    const cancelIdle = scheduleIdle(loadGateways, {
      delay: 0,
      timeout: 6000,
    });

    return () => {
      cancelled = true;
      cancelIdle();
    };
  }, [
    currency,
    isAuthenticated,
    subtotal,
    accountEmail,
    form.email,
    channelSlug,
    selectedItems,
  ]);

  const selectedPayOption = useMemo(
    () => payOptions.find((o) => o.key === selectedPayKey) ?? null,
    [payOptions, selectedPayKey],
  );

  const payCount = selectedItems.reduce((n, i) => n + i.quantity, 0);
  /** 硬性不可点（无商品/合计0/未达起订/无支付方式等）；缺地址仍可点，用于滚到填写区 */
  const payHardDisabled =
    paying ||
    selectedItems.length === 0 ||
    subtotal <= 0 ||
    !meetsOrderMin(payCount, channelSlug) ||
    !payOptions.length ||
    !selectedPayOption?.selectable ||
    (isAuthenticated &&
      (loadingAddresses || Boolean(addressCannotShipMessage)));
  const payDisabled =
    payHardDisabled ||
    (isAuthenticated && addressBookMode && !hasSavedAddresses);
  const payLabel = paying
    ? t('pay.processing')
    : t('pay.submit', { count: payCount });
  const dueAmount = subtotal + (shippingAmount ?? 0);

  const handlePayRef = useRef<() => void>(() => {});

  /** 手机底栏点支付：把订单摘要/地址顶进可视区（避开底栏遮挡） */
  const scrollPayFormIntoView = () => {
    if (typeof document === 'undefined') return;
    const target =
      document.getElementById('cart-pay-shipping') ??
      document.getElementById('cart-order-summary');
    if (!target) return;
    const dock = document.querySelector('.cart-bottom-dock') as HTMLElement | null;
    const tabbar = document.querySelector('.m-tabbar') as HTMLElement | null;
    const reserve =
      (dock?.offsetHeight ?? 0) + (tabbar?.offsetHeight ?? 0) + 16;
    const top =
      target.getBoundingClientRect().top + window.scrollY - 12;
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    // 滚完后若仍被底栏挡住，再微调
    window.setTimeout(() => {
      const rect = target.getBoundingClientRect();
      const limit = window.innerHeight - reserve;
      if (rect.bottom > limit || rect.top < 8) {
        window.scrollBy({
          top: rect.top - 12,
          behavior: 'smooth',
        });
      }
      const focusEl = target.querySelector<HTMLElement>(
        'input:not([disabled]), select:not([disabled]), button.cart-pay-outline-btn',
      );
      focusEl?.focus({ preventScroll: true });
    }, 380);
  };

  const resolveCheckoutAddress = (): {
    address: AddressInput;
    email?: string;
    saveAddress: boolean;
  } | null => {
    if (addressBookMode && hasSavedAddresses) {
      const selected = savedAddresses.find((a) => a.id === selectedAddressId);
      if (!selected) {
        setError(t('pay.fillAddress'));
        return null;
      }
      if (
        !isShippingCountryAllowedForChannel(
          channelSlug,
          selected.country.code,
        )
      ) {
        setError(cannotShipMessageFor(selected.country.code));
        return null;
      }
      return {
        address: addressToCheckoutInput(selected),
        email: accountEmail.trim() || form.email.trim() || undefined,
        saveAddress: false,
      };
    }

    if (addressBookMode && !hasSavedAddresses) {
      setError(t('pay.noAddressYet'));
      return null;
    }

    const firstName = form.firstName.trim();
    const lastName = form.lastName.trim();
    const streetAddress1 = form.streetAddress1.trim();
    const city = form.city.trim();
    const countryArea = normalizeCountryArea(form.countryArea);
    const country = form.country;
    const postalCode = normalizePostalCode(form.postalCode, country);
    if (
      !firstName ||
      !lastName ||
      !streetAddress1 ||
      !city ||
      !postalCode ||
      !country ||
      (guestCountryAreaRequired && !countryArea)
    ) {
      setError(t('pay.fillAddress'));
      return null;
    }
    if (!isShippingCountryAllowedForChannel(channelSlug, country)) {
      setError(cannotShipMessageFor(country));
      return null;
    }
    return {
      address: sanitizeCheckoutAddress({
        firstName,
        lastName,
        streetAddress1,
        city,
        postalCode,
        country,
        countryArea: countryArea || undefined,
        phone: form.phone.trim() || undefined,
      }),
      email: form.email.trim() || accountEmail.trim() || undefined,
      saveAddress: false,
    };
  };

  const handlePay = async (opts?: { fromMobileDock?: boolean }) => {
    if (!selectedItems.length) return;

    const selectedQty = selectedItems.reduce((n, i) => n + i.quantity, 0);
    if (!meetsOrderMin(selectedQty, channelSlug)) {
      setError(t('cart.minQtyToast', { qty: getOrderMin(channelSlug) }));
      if (opts?.fromMobileDock || window.matchMedia('(max-width: 960px)').matches) {
        scrollPayFormIntoView();
      }
      return;
    }

    const checkout = resolveCheckoutAddress();
    if (!checkout) {
      // 缺地址时滚到订单摘要，避免底栏点了「没反应」
      if (opts?.fromMobileDock || window.matchMedia('(max-width: 960px)').matches) {
        scrollPayFormIntoView();
      }
      // 已登录且无地址：顺带打开新增地址
      if (addressBookMode && !hasSavedAddresses) {
        openAddModal();
      }
      return;
    }

    setPaying(true);
    setError(null);

    let auth: AuthTokens | undefined;
    if (isAuthenticated) {
      const tokens = await safeGetAuthTokens(client, { withIdToken: true });
      if (!tokens) {
        setError(t('auth.sessionExpired'));
        setPaying(false);
        return;
      }
      auth = tokens;
    }

    let data: PayResult;
    try {
      data = await api.checkout.pay(
        {
          saveAddress: checkout.saveAddress,
          lines: selectedItems.map((item) => ({
            slug: item.slug,
            quantity: item.quantity,
            variantId: item.variantId,
            sourceChannel: item.sourceChannel,
            lineTotal: item.amount * item.quantity,
          })),
          email: checkout.email,
          gatewayId: selectedPayOption?.gatewayId || undefined,
          paymentMethod: selectedPayOption?.method,
          address: checkout.address,
        },
        {},
        auth,
      );
    } catch (error) {
      setError(error instanceof Error ? error.message : t('api.checkout.unavailable'));
      setPaying(false);
      return;
    }

    if (buyNow) {
      sessionStorage.removeItem(brandKey('buynow-item'));
    } else {
      // 跳转前先清已购行并同步 localStorage，避免成功页角标仍显示旧数量
      removeItems(selectedItems.map((item) => item.id));
    }
    sessionStorage.removeItem(brandKey('checkout-items'));

    const orderRef = String(data.orderNumber ?? data.orderId ?? '');
    const shipping =
      shippingAmount != null && Number.isFinite(shippingAmount)
        ? shippingAmount
        : null;
    const total = shipping != null ? subtotal + shipping : subtotal;

    let successAddress: OrderSuccessAddress | null = null;
    if (addressBookMode && selectedAddress) {
      successAddress = {
        firstName: selectedAddress.firstName,
        lastName: selectedAddress.lastName,
        streetAddress1: selectedAddress.streetAddress1,
        city: selectedAddress.city,
        postalCode: selectedAddress.postalCode,
        country: selectedAddress.country?.country,
        phone: selectedAddress.phone?.trim() || undefined,
      };
    } else if (checkout.address) {
      successAddress = {
        firstName: checkout.address.firstName,
        lastName: checkout.address.lastName,
        streetAddress1: checkout.address.streetAddress1,
        city: checkout.address.city,
        postalCode: checkout.address.postalCode,
        country: checkout.address.country,
        phone: checkout.address.phone,
      };
    }

    saveOrderSuccess({
      orderNumber: orderRef,
      paymentMethod: data.paymentMethod,
      paymentData: data.paymentData ?? null,
      items: cartItemsToSuccessItems(selectedItems),
      subtotal,
      shipping,
      total,
      currency,
      address: successAddress,
    });

    router.replace(lp('/checkout/success'));
  };

  handlePayRef.current = () => {
    void handlePay({ fromMobileDock: true });
  };

  useEffect(() => {
    if (!embedded || !onMobileDock) return;
    onMobileDock({
      // 缺地址时底栏仍可点，用来顶起填写区
      disabled: payHardDisabled,
      label: payLabel,
      dueAmount,
      onPay: () => handlePayRef.current(),
    });
  }, [embedded, onMobileDock, payHardDisabled, payLabel, dueAmount]);

  return (
    <div className={embedded ? 'cart-pay-embedded' : 'cart-pay-panel-card'}>
      {!embedded && <h2>{t('pay.title')}</h2>}

      <section className="cart-pay-section">
        <h3>{t('pay.methods')}</h3>
        {loadingGateways ? (
          <p className="cart-pay-muted">{t('pay.loadingGateways')}</p>
        ) : payOptions.length === 0 ? (
          <p className="cart-pay-muted">{t('pay.noGateways')}</p>
        ) : (
          <div className="cart-pay-gateways">
            {payOptions.map((option) => (
              <label
                key={option.key}
                className={`cart-pay-gateway${option.selectable ? '' : ' is-disabled'}`}
              >
                <input
                  type="radio"
                  name="payment-gateway"
                  value={option.key}
                  checked={selectedPayKey === option.key}
                  disabled={!option.selectable}
                  onChange={() => {
                    if (option.selectable) setSelectedPayKey(option.key);
                  }}
                />
                <span className="cart-pay-gateway-name">
                  {payOptionLabel(option, t)}
                </span>
                {!option.selectable && option.tip ? (
                  <span className="cart-pay-muted">{option.tip}</span>
                ) : null}
              </label>
            ))}
          </div>
        )}
        {selectedPayOption?.method === 'cod' &&
          selectedPayOption.selectable &&
          isStorePaymentGateway({ id: selectedPayOption.gatewayId }) && (
            <div className="cart-pay-cod-hint">
              <p>{t('pay.cod.hint')}</p>
              {codEligibility?.discount?.percentOff != null &&
                codEligibility.discount.percentOff > 0 && (
                  <p>
                    {t('pay.cod.discountPercent', {
                      percent: String(codEligibility.discount.percentOff),
                    })}
                  </p>
                )}
              {codEligibility?.discount?.fixedAmountOff != null &&
                codEligibility.discount.fixedAmountOff > 0 && (
                  <p>
                    {t('pay.cod.discountFixed', {
                      amount: formatCurrency(
                        codEligibility.discount.fixedAmountOff,
                        currency,
                        languageCode,
                      ),
                    })}
                  </p>
                )}
            </div>
          )}
        {selectedPayOption?.method === 'bank' &&
          selectedPayOption.selectable && (
            <div className="cart-pay-cod-hint">
              <p>{t('pay.bank.hint')}</p>
              {bankEligibility?.instructions ? (
                <p>{bankEligibility.instructions}</p>
              ) : null}
              {bankEligibility?.account ? (
                <div className="cart-pay-bank-account">
                  <p>
                    {t('pay.bank.accountName')}:{' '}
                    {bankEligibility.account.accountName}
                  </p>
                  <p>
                    {t('pay.bank.bankName')}: {bankEligibility.account.bankName}
                  </p>
                  <p>
                    {t('pay.bank.accountNumber')}:{' '}
                    {bankEligibility.account.accountNumber}
                  </p>
                  {bankEligibility.account.routingOrBic ? (
                    <p>
                      {t('pay.bank.routing')}:{' '}
                      {bankEligibility.account.routingOrBic}
                    </p>
                  ) : null}
                  {bankEligibility.account.extraNote ? (
                    <p>{bankEligibility.account.extraNote}</p>
                  ) : null}
                </div>
              ) : null}
              {bankEligibility?.discount?.percentOff != null &&
                bankEligibility.discount.percentOff > 0 && (
                  <p>
                    {t('pay.bank.discountPercent', {
                      percent: String(bankEligibility.discount.percentOff),
                    })}
                  </p>
                )}
              {bankEligibility?.discount?.fixedAmountOff != null &&
                bankEligibility.discount.fixedAmountOff > 0 && (
                  <p>
                    {t('pay.bank.discountFixed', {
                      amount: formatCurrency(
                        bankEligibility.discount.fixedAmountOff,
                        currency,
                        languageCode,
                      ),
                    })}
                  </p>
                )}
            </div>
          )}
      </section>

      <section className="cart-pay-section" id="cart-pay-shipping">
        <div className="cart-pay-section-head">
          <h3>{t('pay.shippingInfo')}</h3>
          {addressBookMode && (
            <button type="button" className="cart-pay-link-btn" onClick={openAddModal}>
              {t('pay.addAddress')}
            </button>
          )}
        </div>

        {!isAuthenticated ? (
          <div className="cart-pay-form">
            <div className="cart-pay-row">
              <input
                required
                placeholder={t('pay.firstName')}
                value={form.firstName}
                onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                autoComplete="given-name"
              />
              <input
                required
                placeholder={t('pay.lastName')}
                value={form.lastName}
                onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                autoComplete="family-name"
              />
            </div>
            <input
              type="email"
              placeholder={t('pay.email')}
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              autoComplete="email"
            />
            <input
              placeholder={t('checkout.phone')}
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              autoComplete="tel"
            />
            <input
              required
              placeholder={t('pay.street')}
              value={form.streetAddress1}
              onChange={(e) =>
                setForm({ ...form, streetAddress1: e.target.value })
              }
              autoComplete="street-address"
            />
            {guestNeedsCountryArea ? (
              guestAreaOptions.length > 0 ? (
                <select
                  required={guestCountryAreaRequired}
                  value={form.countryArea}
                  onChange={(e) =>
                    setForm({ ...form, countryArea: e.target.value })
                  }
                  aria-label={
                    guestValidationRules?.countryAreaType
                      ? `${guestValidationRules.countryAreaType} *`
                      : t('address.countryArea')
                  }
                  autoComplete="address-level1"
                >
                  <option value="">
                    {guestValidationRules?.countryAreaType
                      ? `${guestValidationRules.countryAreaType} *`
                      : t('address.countryArea')}
                  </option>
                  {guestAreaOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  required={guestCountryAreaRequired}
                  placeholder={
                    guestValidationRules?.countryAreaType
                      ? `${guestValidationRules.countryAreaType} *`
                      : t('address.countryArea')
                  }
                  value={form.countryArea}
                  onChange={(e) =>
                    setForm({ ...form, countryArea: e.target.value })
                  }
                  autoComplete="address-level1"
                />
              )
            ) : null}
            <div className="cart-pay-row">
              <input
                required
                placeholder={t('pay.city')}
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                autoComplete="address-level2"
              />
              <input
                required
                placeholder={t('pay.postal')}
                value={form.postalCode}
                onChange={(e) => {
                  setShippingError(null);
                  setError(null);
                  setForm({ ...form, postalCode: e.target.value });
                }}
                onBlur={() => {
                  const next = normalizePostalCode(form.postalCode, form.country);
                  if (next !== form.postalCode) {
                    setForm((prev) => ({ ...prev, postalCode: next }));
                  }
                }}
                autoComplete="postal-code"
                inputMode="numeric"
              />
            </div>
            <select
              required
              value={form.country}
              onChange={(e) =>
                setForm({ ...form, country: e.target.value, countryArea: '' })
              }
              aria-label={t('checkout.country')}
            >
              {countryOptions.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.nameEn}
                </option>
              ))}
            </select>
            {guestPhoneLocalMarket ? (
              <LocalMarketSwitch
                preferredCountryCode={guestPhoneLocalMarket.code}
                note={t('pay.phoneLooksLocal', {
                  country: translateCountryName(
                    languageCode,
                    guestPhoneLocalMarket,
                  ),
                })}
              />
            ) : null}
            {shippingError ? (
              <p className="cart-pay-error">{shippingError}</p>
            ) : null}
          </div>
        ) : (
          <>
        {loadingAddresses && (
          <p className="cart-pay-muted">{t('pay.loadingAddresses')}</p>
        )}

        {addressBookMode && hasSavedAddresses && selectedAddress && (
          <>
            <div className="cart-pay-address-summary">
              <AddressSummary addr={selectedAddress} />
            </div>
            {addressCannotShipMessage ? (
              <p className="cart-pay-error">{addressCannotShipMessage}</p>
            ) : null}
            {addressCannotShipMessage && addressLocalMarket ? (
              <LocalMarketSwitch
                preferredCountryCode={selectedAddress?.country?.code}
              />
            ) : null}
            {shippingError ? (
              <p className="cart-pay-error">{shippingError}</p>
            ) : null}
            <button
              type="button"
              className="cart-pay-outline-btn"
              onClick={() => setSelectModalOpen(true)}
            >
              {t('pay.selectAddress')}
            </button>
          </>
        )}

        {addressBookMode && !hasSavedAddresses && (
          <div className="cart-pay-address-empty">
            <p>{t('pay.noAddressYet')}</p>
            <button type="button" className="cart-pay-outline-btn" onClick={openAddModal}>
              {t('pay.addAddress')}
            </button>
          </div>
        )}
          </>
        )}
      </section>

      {error && <p className="cart-pay-error">{error}</p>}

      {selectedItems.some((item) => item.presale) ? (
        <p className="cart-pay-presale">{t('cart.presaleHint')}</p>
      ) : null}

      {!embedded && (
        <div className="cart-pay-total">
          <span>{t('pay.due')}</span>
          <strong>{formatCurrency(subtotal, currency, languageCode)}</strong>
        </div>
      )}

      <button
        type="button"
        className={`cart-pay-submit${embedded ? ' cart-pay-submit--inline' : ''}`}
        disabled={payDisabled}
        onClick={() => void handlePay()}
      >
        {paying
          ? t('pay.processing')
          : t('pay.submit', { count: payCount })}
      </button>

      {selectModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="cart-pay-modal-backdrop"
            onClick={() => setSelectModalOpen(false)}
          >
            <div
              className="cart-pay-modal"
              role="dialog"
              aria-modal="true"
              onClick={(e) => e.stopPropagation()}
            >
              <h4>{t('pay.selectSavedAddress')}</h4>
              <div className="cart-pay-address-list" role="radiogroup">
                {savedAddresses.map((addr, index) => {
                  const shippable = isShippingCountryAllowedForChannel(
                    channelSlug,
                    addr.country?.code ?? '',
                  );
                  const isSelected = selectedAddressId === addr.id;
                  return (
                    <button
                      key={addr.id || `addr-${index}`}
                      type="button"
                      className={`cart-pay-address-option${isSelected ? ' is-selected' : ''}${shippable ? '' : ' is-disabled'}`}
                      onClick={() => pickAddress(addr.id, shippable)}
                      disabled={!shippable}
                    >
                      <span
                        className={`cart-pay-address-radio${isSelected ? ' is-checked' : ''}`}
                        aria-hidden
                      />
                      <div className="cart-pay-address-option-body">
                        <div className="cart-pay-address-option-head">
                          <span>
                            {addr.firstName} {addr.lastName}
                          </span>
                          {addr.isDefaultShippingAddress && (
                            <span className="cart-pay-address-option-tag">
                              {t('address.default')}
                            </span>
                          )}
                        </div>
                        <div className="cart-pay-address-option-lines">
                          <div>{addr.streetAddress1}</div>
                          <div>
                            {addr.city} {addr.postalCode}{' '}
                            {addr.country?.country ?? ''}
                          </div>
                          {!shippable ? (
                            <div className="cart-pay-address-option-warn">
                              {cannotShipMessageFor(addr.country?.code ?? '')}
                            </div>
                          ) : null}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
              <div className="cart-pay-modal-actions">
                <button
                  type="button"
                  className="cart-pay-modal-btn is-secondary"
                  onClick={() => setSelectModalOpen(false)}
                >
                  {t('address.cancel')}
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}

      {addModalOpen && (
        <AddressFormModal
          title={t('address.addTitle')}
          form={addForm}
          onChange={(next) => {
            setAddFormError(null);
            setAddForm(next);
          }}
          countryOptions={countryOptions}
          onClose={() => {
            setAddFormError(null);
            setAddModalOpen(false);
          }}
          onSubmit={(e) => void handleCreateAddress(e)}
          saving={addSaving}
          error={addFormError}
          isRequired={(field) => isAddressFieldRequired(addValidationRules, field)}
          showCountryArea={shouldShowCountryArea(addValidationRules)}
          countryAreaLabel={addValidationRules?.countryAreaType ?? undefined}
        />
      )}
    </div>
  );
}
