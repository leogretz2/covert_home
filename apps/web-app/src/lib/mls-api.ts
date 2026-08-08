import { MlsApiClient } from '@house-listings/mls-api';

export const mlsApi = new MlsApiClient(
  process.env.MLS_API_URL ?? 'http://localhost:3004',
  process.env.MLS_API_KEY ?? '',
);
