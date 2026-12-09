import { saleorClient, createSaleorClient } from '@/lib/saleor/client';
import { fetchProductBySlug } from '@/lib/saleor/queries';
import type { AddressInput } from '@/lib/saleor/account';

export interface CheckoutLineInput {
  slug: string;
  quantity: number;
  variantId?: string;
  /** 全球站聚合商品所属渠道 */
  sourceChannel?: string;
}

export interface CheckoutSummary {
  id: string;
  token: string;
  email?: string | null;
  subtotal: { amount: number; currency: string };
  shipping: { amount: number; currency: string };
  total: { amount: number; currency: string };
  lines: Array<{
    id: string;
    quantity: number;
    variantId: string;
    productName: string;
    variantName: string;
    unitPrice: { amount: number; currency: string };
    totalPrice: { amount: number; currency: string };
  }>;
}

const CHECKOUT_MONEY = `
  gross { amount currency }
`;

const CHECKOUT_FRAGMENT = `
  id
  token
  email
  subtotalPrice { ${CHECKOUT_MONEY} }
  shippingPrice { ${CHECKOUT_MONEY} }
  totalPrice { ${CHECKOUT_MONEY} }
  lines {
    id
    quantity
    variant { id name product { name } }
    unitPrice { ${CHECKOUT_MONEY} }
    totalPrice { ${CHECKOUT_MONEY} }
  }
`;

async function resolveVariantId(
  slug: string,
  channel: string,
  variantId?: string,
): Promise<string | null> {
  if (variantId) return variantId;
  const product = await fetchProductBySlug(slug, channel);
  return product?.variants?.[0]?.id ?? null;
}

function mapCheckout(checkout: {
  id: string;
  token: string;
  email?: string | null;
  subtotalPrice: { gross: { amount: number; currency: string } };
  shippingPrice: { gross: { amount: number; currency: string } };
  totalPrice: { gross: { amount: number; currency: string } };
  lines: Array<{
    id: string;
    quantity: number;
    variant: { id: string; name: string; product: { name: string } };
    unitPrice: { gross: { amount: number; currency: string } };
    totalPrice: { gross: { amount: number; currency: string } };
  }>;
}): CheckoutSummary {
  return {
    id: checkout.id,
    token: checkout.token,
    email: checkout.email,
    subtotal: checkout.subtotalPrice.gross,
    shipping: checkout.shippingPrice.gross,
    total: checkout.totalPrice.gross,
    lines: checkout.lines.map((line) => ({
      id: line.id,
      quantity: line.quantity,
      variantId: line.variant.id,
      productName: line.variant.product.name,
      variantName: line.variant.name,
      unitPrice: line.unitPrice.gross,
      totalPrice: line.totalPrice.gross,
    })),
  };
}

export async function createCheckout(
  channel: string,
  lines: CheckoutLineInput[],
  email?: string,
): Promise<{ checkout?: CheckoutSummary; errors: string[] }> {
  const resolvedPairs = await Promise.all(
    lines.map(async (line) => {
      const variantId = await resolveVariantId(line.slug, channel, line.variantId);
      return { line, variantId };
    }),
  );

  const resolved: Array<{ variantId: string; quantity: number }> = [];
  for (const { line, variantId } of resolvedPairs) {
    if (!variantId) {
      return {
        errors: [`商品「${line.slug}」未找到可售变体，请确认已发布到当前渠道`],
      };
    }
    resolved.push({ variantId, quantity: line.quantity });
  }

  const data = await saleorClient.request<{
    checkoutCreate: {
      checkout?: Parameters<typeof mapCheckout>[0];
      errors: Array<{ field?: string | null; message?: string | null; code?: string }>;
    };
  }>(
    `
    mutation CheckoutCreate($input: CheckoutCreateInput!) {
      checkoutCreate(input: $input) {
        checkout { ${CHECKOUT_FRAGMENT} }
        errors { field message code }
      }
    }
  `,
    {
      input: {
        channel,
        lines: resolved,
        email: email || undefined,
      },
    },
  );

  const errors =
    data.checkoutCreate.errors
      ?.map((e) => {
        if (e.code === 'INSUFFICIENT_STOCK') {
          return (
            e.message ??
            'Item is out of stock. Enable “Continue selling when out of stock” on the variant in Saleor to accept pre-orders.'
          );
        }
        return e.message ?? e.code ?? '创建结算单失败';
      })
      .filter(Boolean) ?? [];

  if (errors.length || !data.checkoutCreate.checkout) {
    return { errors: errors.length ? errors : ['创建结算单失败'] };
  }

  return { checkout: mapCheckout(data.checkoutCreate.checkout), errors: [] };
}

export async function updateCheckoutShippingAddress(
  checkoutId: string,
  address: AddressInput,
): Promise<{ checkout?: CheckoutSummary; errors: string[] }> {
  const data = await saleorClient.request<{
    checkoutShippingAddressUpdate: {
      checkout?: Parameters<typeof mapCheckout>[0];
      errors: Array<{ field?: string | null; message?: string | null; code?: string }>;
    };
  }>(
    `
    mutation CheckoutShippingAddressUpdate($id: ID!, $address: AddressInput!) {
      checkoutShippingAddressUpdate(id: $id, shippingAddress: $address) {
        checkout { ${CHECKOUT_FRAGMENT} }
        errors { field message code }
      }
    }
  `,
    { id: checkoutId, address },
  );

  const errors =
    data.checkoutShippingAddressUpdate.errors
      ?.map((e) => {
        const msg = e.message ?? '更新收货地址失败';
        return e.field ? `${e.field}: ${msg}` : msg;
      })
      .filter(Boolean) ?? [];

  if (errors.length || !data.checkoutShippingAddressUpdate.checkout) {
    return { errors };
  }

  return {
    checkout: mapCheckout(data.checkoutShippingAddressUpdate.checkout),
    errors: [],
  };
}

export async function updateCheckoutBillingAddress(
  checkoutId: string,
  address: AddressInput,
): Promise<{ checkout?: CheckoutSummary; errors: string[] }> {
  const data = await saleorClient.request<{
    checkoutBillingAddressUpdate: {
      checkout?: Parameters<typeof mapCheckout>[0];
      errors: Array<{ field?: string | null; message?: string | null; code?: string }>;
    };
  }>(
    `
    mutation CheckoutBillingAddressUpdate($id: ID!, $address: AddressInput!) {
      checkoutBillingAddressUpdate(id: $id, billingAddress: $address) {
        checkout { ${CHECKOUT_FRAGMENT} }
        errors { field message code }
      }
    }
  `,
    { id: checkoutId, address },
  );

  const errors =
    data.checkoutBillingAddressUpdate.errors
      ?.map((e) => {
        const msg = e.message ?? '更新账单地址失败';
        return e.field ? `${e.field}: ${msg}` : msg;
      })
      .filter(Boolean) ?? [];

  if (errors.length || !data.checkoutBillingAddressUpdate.checkout) {
    return { errors };
  }

  return {
    checkout: mapCheckout(data.checkoutBillingAddressUpdate.checkout),
    errors: [],
  };
}

/** 将 checkout 关联到当前登录用户，订单才会出现在「我的订单」 */
export async function attachCustomerToCheckout(
  checkoutId: string,
  userToken: string,
): Promise<{ errors: string[] }> {
  try {
    const data = await createSaleorClient(userToken).request<{
      checkoutCustomerAttach: {
        errors: Array<{ message?: string | null; code?: string }>;
      };
    }>(
      `
      mutation CheckoutCustomerAttach($id: ID!) {
        checkoutCustomerAttach(id: $id) {
          errors { field message code }
        }
      }
    `,
      { id: checkoutId },
    );

    const errors =
      data.checkoutCustomerAttach.errors
        ?.map((e) => e.message ?? e.code ?? '关联账户失败')
        .filter(Boolean) ?? [];

    return { errors };
  } catch {
    return { errors: ['关联账户失败'] };
  }
}

export async function getCheckoutShippingMethods(checkoutId: string) {
  const data = await saleorClient.request<{
    checkout: {
      availableShippingMethods: Array<{
        id: string;
        name: string;
        price: { amount: number; currency: string };
      }>;
    } | null;
  }>(
    `
    query CheckoutShippingMethods($id: ID!) {
      checkout(id: $id) {
        availableShippingMethods {
          id
          name
          price { amount currency }
        }
      }
    }
  `,
    { id: checkoutId },
  );

  return data.checkout?.availableShippingMethods ?? [];
}

export async function updateCheckoutShippingMethod(
  checkoutId: string,
  shippingMethodId: string,
): Promise<{ checkout?: CheckoutSummary; errors: string[] }> {
  const data = await saleorClient.request<{
    checkoutDeliveryMethodUpdate: {
      checkout?: Parameters<typeof mapCheckout>[0];
      errors: Array<{ message?: string | null }>;
    };
  }>(
    `
    mutation CheckoutDeliveryMethodUpdate($id: ID!, $methodId: ID!) {
      checkoutDeliveryMethodUpdate(id: $id, deliveryMethodId: $methodId) {
        checkout { ${CHECKOUT_FRAGMENT} }
        errors { field message code }
      }
    }
  `,
    { id: checkoutId, methodId: shippingMethodId },
  );

  const errors =
    data.checkoutDeliveryMethodUpdate.errors
      ?.map((e) => e.message ?? '更新配送方式失败')
      .filter(Boolean) ?? [];

  if (errors.length || !data.checkoutDeliveryMethodUpdate.checkout) {
    return { errors };
  }

  return {
    checkout: mapCheckout(data.checkoutDeliveryMethodUpdate.checkout),
    errors: [],
  };
}

/** 结账应用优惠券（COD 折扣） */
export async function addCheckoutPromoCode(
  checkoutId: string,
  promoCode: string,
): Promise<{ checkout?: CheckoutSummary; errors: string[] }> {
  const data = await saleorClient.request<{
    checkoutAddPromoCode: {
      checkout?: Parameters<typeof mapCheckout>[0];
      errors: Array<{ message?: string | null; code?: string }>;
    };
  }>(
    `
    mutation CheckoutAddPromoCode($id: ID!, $promoCode: String!) {
      checkoutAddPromoCode(id: $id, promoCode: $promoCode) {
        checkout { ${CHECKOUT_FRAGMENT} }
        errors { field message code }
      }
    }
  `,
    { id: checkoutId, promoCode },
  );

  const errors =
    data.checkoutAddPromoCode.errors
      ?.map((e) => e.message ?? e.code ?? '优惠券无效')
      .filter(Boolean) ?? [];

  if (errors.length || !data.checkoutAddPromoCode.checkout) {
    return { errors: errors.length ? errors : ['优惠券应用失败'] };
  }

  return {
    checkout: mapCheckout(data.checkoutAddPromoCode.checkout),
    errors: [],
  };
}

export async function completeCheckout(
  checkoutId: string,
): Promise<{ orderId?: string; orderNumber?: string; errors: string[] }> {
  const data = await saleorClient.request<{
    checkoutComplete: {
      order?: { id: string; number: string };
      errors: Array<{ message?: string | null; code?: string }>;
    };
  }>(
    `
    mutation CheckoutComplete($id: ID!) {
      checkoutComplete(id: $id) {
        order { id number }
        errors { field message code }
      }
    }
  `,
    { id: checkoutId },
  );

  const errors =
    data.checkoutComplete.errors
      ?.map((e) => e.message ?? e.code ?? '提交订单失败')
      .filter(Boolean) ?? [];

  if (errors.length || !data.checkoutComplete.order) {
    return { errors: errors.length ? errors : ['提交订单失败，请检查后台支付配置'] };
  }

  return {
    orderId: data.checkoutComplete.order.id,
    orderNumber: data.checkoutComplete.order.number,
    errors: [],
  };
}
