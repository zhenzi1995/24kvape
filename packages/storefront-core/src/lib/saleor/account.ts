import { createSaleorClient } from '@/lib/saleor/client';
import type { LanguageCode } from '@/config/store.config';
import { translate } from '@/i18n/translate';

export interface SaleorAddress {
  id: string;
  firstName: string;
  lastName: string;
  companyName?: string;
  streetAddress1: string;
  streetAddress2: string;
  city: string;
  postalCode: string;
  countryArea?: string | null;
  country: { code: string; country: string };
  phone?: string | null;
  isDefaultShippingAddress?: boolean | null;
  isDefaultBillingAddress?: boolean | null;
}

export interface AddressInput {
  firstName: string;
  lastName: string;
  companyName?: string;
  streetAddress1: string;
  streetAddress2?: string;
  city: string;
  postalCode: string;
  country: string;
  countryArea?: string;
  phone?: string;
}

export interface CountryAreaChoice {
  raw: string;
  verbose?: string | null;
}

export interface AddressValidationRules {
  countryCode: string;
  requiredFields: string[];
  allowedFields: string[];
  countryAreaType?: string | null;
  countryAreaChoices?: CountryAreaChoice[] | null;
  postalCodeType?: string | null;
  cityType?: string | null;
}

export interface SaleorOrderLine {
  quantity: number;
  productName: string;
  variantName: string;
  thumbnail?: { url: string } | null;
  unitPrice?: { gross: { amount: number; currency: string } };
  variant?: {
    id: string;
    product?: { id: string; slug: string } | null;
  } | null;
}

/** 判断订单是否“已付款且已发货/已完成”，即买家可评论的状态 */
export function isReviewableOrder(order: SaleorOrder): boolean {
  if (!order.isPaid) return false;
  if (order.status === 'CANCELED') return false;
  return order.status === 'FULFILLED' || mapOrderToTab(order) === 'other';
}

/** 用户是否买过且已收货某个产品（按 slug 或名称匹配） */
export function hasReviewableOrderForProduct(
  orders: SaleorOrder[],
  product: { slug?: string | null; name?: string | null },
): boolean {
  const slug = product.slug?.toLowerCase();
  const name = product.name?.trim().toLowerCase();
  return orders.some((order) => {
    if (!isReviewableOrder(order)) return false;
    return order.lines.some((line) => {
      const lineSlug = line.variant?.product?.slug?.toLowerCase();
      if (slug && lineSlug) return lineSlug === slug;
      const lineName = line.productName?.trim().toLowerCase();
      return Boolean(name && lineName && lineName === name);
    });
  });
}

export interface SaleorOrder {
  id: string;
  number: string;
  created: string;
  status: string;
  statusDisplay: string;
  isPaid: boolean;
  paymentStatus: string;
  paymentStatusDisplay: string;
  total: { gross: { amount: number; currency: string } };
  fulfillments: Array<{ trackingNumber?: string | null }>;
  lines: SaleorOrderLine[];
}

const ADDRESS_FRAGMENT = `
  id
  firstName
  lastName
  companyName
  streetAddress1
  streetAddress2
  city
  postalCode
  countryArea
  country { code country }
  phone
  isDefaultShippingAddress
  isDefaultBillingAddress
`;

const ME_ADDRESSES_QUERY = `
  query MeAddresses {
    me {
      email
      addresses { ${ADDRESS_FRAGMENT} }
      defaultShippingAddress { id }
      defaultBillingAddress { id }
    }
  }
`;

const ME_ORDERS_QUERY = `
  query MeOrders($first: Int!) {
    me {
      orders(first: $first) {
        edges {
          node {
            id
            number
            created
            status
            statusDisplay
            isPaid
            paymentStatus
            paymentStatusDisplay
            total { gross { amount currency } }
            fulfillments { trackingNumber }
            lines {
              quantity
              productName
              variantName
              unitPrice { gross { amount currency } }
              thumbnail(size: 128, format: WEBP) { url }
              variant {
                id
                product { id slug }
              }
            }
          }
        }
      }
    }
  }
`;

const ADDRESS_VALIDATION_QUERY = `
  query AddressValidationRules($countryCode: CountryCode!) {
    addressValidationRules(countryCode: $countryCode) {
      countryCode
      requiredFields
      allowedFields
      countryAreaType
      countryAreaChoices { raw verbose }
      postalCodeType
      cityType
    }
  }
`;

const ADDRESS_CREATE_MUTATION = `
  mutation AccountAddressCreate($input: AddressInput!, $type: AddressTypeEnum) {
    accountAddressCreate(input: $input, type: $type) {
      address { ${ADDRESS_FRAGMENT} }
      errors { field message code }
    }
  }
`;

const ADDRESS_UPDATE_MUTATION = `
  mutation AccountAddressUpdate($id: ID!, $input: AddressInput!) {
    accountAddressUpdate(id: $id, input: $input) {
      address { ${ADDRESS_FRAGMENT} }
      errors { field message code }
    }
  }
`;

const ADDRESS_DELETE_MUTATION = `
  mutation AccountAddressDelete($id: ID!) {
    accountAddressDelete(id: $id) {
      address { id }
      errors { field message code }
    }
  }
`;

const SET_DEFAULT_ADDRESS_MUTATION = `
  mutation AccountSetDefaultAddress($id: ID!, $type: AddressTypeEnum!) {
    accountSetDefaultAddress(id: $id, type: $type) {
      user {
        addresses { ${ADDRESS_FRAGMENT} }
      }
      errors { field message code }
    }
  }
`;

function client(token: string) {
  return createSaleorClient(token);
}

export async function fetchMyAddresses(token: string): Promise<SaleorAddress[]> {
  const data = await client(token).request<{
    me: { addresses: SaleorAddress[] } | null;
  }>(ME_ADDRESSES_QUERY);
  return data.me?.addresses ?? [];
}

export async function fetchMyOrders(
  token: string,
  first = 20,
): Promise<SaleorOrder[]> {
  const data = await client(token).request<{
    me: {
      orders: { edges: Array<{ node: SaleorOrder }> };
    } | null;
  }>(ME_ORDERS_QUERY, { first });
  return data.me?.orders.edges.map((e) => e.node) ?? [];
}

export async function fetchAddressValidationRules(
  countryCode: string,
): Promise<AddressValidationRules | null> {
  try {
    const data = await createSaleorClient().request<{
      addressValidationRules: AddressValidationRules;
    }>(ADDRESS_VALIDATION_QUERY, { countryCode });
    return data.addressValidationRules;
  } catch {
    return null;
  }
}

export async function createAddress(
  token: string,
  input: AddressInput,
  type: 'SHIPPING' | 'BILLING' = 'SHIPPING',
): Promise<{ address?: SaleorAddress; errors: string[] }> {
  const data = await client(token).request<{
    accountAddressCreate: {
      address?: SaleorAddress;
      errors: Array<{ field?: string | null; message?: string | null }>;
    };
  }>(ADDRESS_CREATE_MUTATION, { input, type });

  const errors =
    data.accountAddressCreate.errors
      ?.map((e) => e.message ?? e.field ?? 'Unknown error')
      .filter(Boolean) ?? [];

  return { address: data.accountAddressCreate.address, errors };
}

export async function updateAddress(
  token: string,
  id: string,
  input: AddressInput,
): Promise<{ address?: SaleorAddress; errors: string[] }> {
  const data = await client(token).request<{
    accountAddressUpdate: {
      address?: SaleorAddress;
      errors: Array<{ field?: string | null; message?: string | null }>;
    };
  }>(ADDRESS_UPDATE_MUTATION, { id, input });

  const errors =
    data.accountAddressUpdate.errors
      ?.map((e) => e.message ?? e.field ?? 'Unknown error')
      .filter(Boolean) ?? [];

  return { address: data.accountAddressUpdate.address, errors };
}

export async function deleteAddress(
  token: string,
  id: string,
): Promise<string[]> {
  const data = await client(token).request<{
    accountAddressDelete: {
      errors: Array<{ message?: string | null }>;
    };
  }>(ADDRESS_DELETE_MUTATION, { id });

  return (
    data.accountAddressDelete.errors
      ?.map((e) => e.message ?? 'Delete failed')
      .filter(Boolean) ?? []
  );
}

export async function setDefaultAddress(
  token: string,
  id: string,
  type: 'SHIPPING' | 'BILLING' = 'SHIPPING',
): Promise<string[]> {
  const data = await client(token).request<{
    accountSetDefaultAddress: {
      errors: Array<{ message?: string | null }>;
    };
  }>(SET_DEFAULT_ADDRESS_MUTATION, { id, type });

  return (
    data.accountSetDefaultAddress.errors
      ?.map((e) => e.message ?? 'Update failed')
      .filter(Boolean) ?? []
  );
}

/** 将 Saleor 订单状态映射到账户页 Tab */
export type AccountOrderTab =
  | 'pending_payment'
  | 'pending_shipment'
  | 'pending_receipt'
  | 'refund'
  | 'other';

export function mapOrderToTab(order: SaleorOrder): AccountOrderTab {
  if (!order.isPaid && order.paymentStatus !== 'FULLY_CHARGED') {
    return 'pending_payment';
  }
  if (order.status === 'CANCELED') {
    return 'refund';
  }
  if (
    order.status === 'UNFULFILLED' ||
    order.status === 'UNCONFIRMED' ||
    order.status === 'PARTIALLY_FULFILLED'
  ) {
    return 'pending_shipment';
  }
  if (order.status === 'FULFILLED') {
    return 'pending_receipt';
  }
  return 'other';
}

export function formatOrderStatusLabel(
  order: SaleorOrder,
  languageCode: LanguageCode = 'en',
): string {
  if (!order.isPaid) {
    return translate(languageCode, 'order.status.pendingPayment');
  }
  return order.statusDisplay || order.paymentStatusDisplay;
}

export function orderStatusClass(order: SaleorOrder): string {
  const tab = mapOrderToTab(order);
  if (tab === 'pending_payment') return 'state-pay';
  if (tab === 'pending_shipment') return 'state-ship';
  if (tab === 'pending_receipt') return 'state-receive';
  if (tab === 'refund') return 'state-refund';
  return 'state-done';
}
