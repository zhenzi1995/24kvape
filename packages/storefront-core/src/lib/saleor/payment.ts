import { saleorClient } from '@/lib/saleor/client';

export interface PaymentGatewayInfo {
  id: string;
  name: string;
  currencies: string[];
  config: Array<{ field: string; value: string }>;
}

export async function fetchPaymentGateways(
  channel: string,
  currency: string,
): Promise<PaymentGatewayInfo[]> {
  try {
    const data = await saleorClient.request<{
      shop: { availablePaymentGateways: PaymentGatewayInfo[] };
    }>(
      `
      query PaymentGateways($channel: String!, $currency: String!) {
        shop {
          availablePaymentGateways(channel: $channel, currency: $currency) {
            id
            name
            currencies
            config { field value }
          }
        }
      }
    `,
      { channel, currency },
    );
    return data.shop.availablePaymentGateways ?? [];
  } catch {
    return [];
  }
}

const FAILURE_RESULTS = new Set([
  'AUTHORIZATION_FAILURE',
  'CHARGE_FAILURE',
  'REFUND_FAILURE',
  'CANCEL_FAILURE',
]);

export type InitializePaymentResult = {
  errors: string[];
  /** 支付 App 返回的 data（银行转账账号等） */
  data?: Record<string, unknown> | null;
  eventType?: string | null;
};

export async function initializeCheckoutPayment(
  checkoutId: string,
  gatewayId: string,
  amount: number,
  paymentData?: Record<string, unknown>,
): Promise<InitializePaymentResult> {
  try {
    const data = await saleorClient.request<{
      transactionInitialize: {
        transactionEvent?: {
          type?: string | null;
          message?: string | null;
        } | null;
        transaction?: { id?: string; data?: unknown } | null;
        data?: unknown;
        errors: Array<{ message?: string | null; code?: string }>;
      };
    }>(
      `
      mutation TransactionInitialize(
        $id: ID!
        $amount: PositiveDecimal!
        $paymentGateway: PaymentGatewayToInitialize!
      ) {
        transactionInitialize(
          id: $id
          amount: $amount
          paymentGateway: $paymentGateway
        ) {
          transaction { id }
          data
          transactionEvent {
            type
            message
          }
          errors { field message code }
        }
      }
    `,
      {
        id: checkoutId,
        amount,
        paymentGateway: {
          id: gatewayId,
          data: paymentData ?? {},
        },
      },
    );

    const errors =
      data.transactionInitialize.errors
        ?.map((e) => e.message ?? e.code ?? '支付初始化失败')
        .filter(Boolean) ?? [];

    if (errors.length) {
      return { errors };
    }

    const eventType = data.transactionInitialize.transactionEvent?.type ?? '';
    if (FAILURE_RESULTS.has(eventType)) {
      const msg =
        data.transactionInitialize.transactionEvent?.message ||
        '支付授权失败，请检查支付应用与渠道交易策略（需为 Authorization）';
      return { errors: [msg], eventType };
    }

    if (!data.transactionInitialize.transaction?.id) {
      return { errors: ['支付初始化失败：未创建交易'] };
    }

    const rawData = data.transactionInitialize.data;
    return {
      errors: [],
      eventType,
      data:
        rawData && typeof rawData === 'object'
          ? (rawData as Record<string, unknown>)
          : null,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : '支付初始化失败';
    return { errors: [msg] };
  }
}
