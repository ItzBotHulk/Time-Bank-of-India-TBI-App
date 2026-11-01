/**
 * TBI Mobile API Client & Mock Mode Handler
 *
 * Checks EXPO_PUBLIC_API_URL (defaults to LAN IP 192.168.1.3:4000 or localhost)
 * Automatically falls back to local mock data if the network is unreachable
 * or if EXPO_PUBLIC_MOCK_MODE is enabled.
 */

// Reads strictly from environment variable, no hardcoded IP fallback
export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || '';

export const IS_MOCK_FORCED =
  process.env.EXPO_PUBLIC_MOCK_MODE === 'true';

// Strict state isolation: 'backend' or 'local_mock'
export type DataSourceMode = 'backend' | 'local_mock';

let currentDataSource: DataSourceMode =
  IS_MOCK_FORCED || !API_BASE_URL ? 'local_mock' : 'backend';

export const setDataSourceMode = (mode: DataSourceMode) => {
  currentDataSource = mode;
};

export const getDataSourceMode = (): DataSourceMode => currentDataSource;
export const isMockModeActive = (): boolean => currentDataSource === 'local_mock';


export interface ApiFetchResult<T> {
  data: T | null;
  isMock: boolean;
  error?: string;
  errorCode?: string;
  statusCode?: number;
}

export async function apiFetch<T>(
  endpoint: string,
  options?: RequestInit
): Promise<ApiFetchResult<T>> {
  if (isMockModeActive()) {
    return { data: null, isMock: true };
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3500);

    const res = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options?.headers || {}),
      },
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    const json = await res.json().catch(() => null);

    if (!res.ok) {
      const errCode = json?.error?.code;
      const errMsg = json?.error?.message || `HTTP error ${res.status}`;
      return {
        data: null,
        isMock: false,
        error: errMsg,
        errorCode: errCode,
        statusCode: res.status,
      };
    }

    return { data: json.data !== undefined ? json.data : json, isMock: false };
  } catch (err: unknown) {
    console.warn(`[TBI API] Falling back to local Mock Mode for ${endpoint}:`, (err as Error).message);
    setDataSourceMode('local_mock');
    return { data: null, isMock: true, error: (err as Error).message };
  }
}

