import { GraphQLClient } from 'graphql-request';
import { SALEOR_API_URL } from '@/lib/config';
import { createRetryFetch } from '@/lib/runtime/fetch-retry';

const saleorFetch = createRetryFetch(1, 200, 8_000);

export function createSaleorClient(token?: string) {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  return new GraphQLClient(SALEOR_API_URL, { headers, fetch: saleorFetch });
}

export const saleorClient = createSaleorClient();
