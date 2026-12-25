import type {
  PublicClimatePortfolio,
  PublicClimatePortfolioResponse,
} from '../types/climatePortfolio';
import { API_BASE_URL, ApiError, handleResponse } from './index';

export async function fetchPublicClimatePortfolio(
  username: string
): Promise<PublicClimatePortfolio> {
  if (!API_BASE_URL) {
    throw new ApiError(500, 'The Climate Portfolio API is not configured.');
  }

  const normalizedUsername = username.trim().toLowerCase();
  const response = await fetch(
    `${API_BASE_URL}/api/v1/climate-portfolios/public/${encodeURIComponent(normalizedUsername)}`,
    {
      headers: { Accept: 'application/json' },
    }
  );
  const result = await handleResponse<PublicClimatePortfolioResponse>(response);
  return result.data;
}
