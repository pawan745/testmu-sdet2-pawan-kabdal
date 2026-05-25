/**
 * Centralised, typed access to environment configuration.
 *
 * Why this exists:
 * - Tests should NEVER read process.env directly. They read from `config`.
 *   That makes it trivial to swap environments, inject overrides in tests,
 *   and catch missing config at startup instead of mid-run.
 * - Required fields throw on load. Missing config is a setup bug, not a test failure.
 */

interface AppConfig {
  baseUrl: string;
  apiBaseUrl: string;
  defaultTimeout: number;
  envName: string;
  lambdatest: {
    username?: string;
    accessKey?: string;
    enabled: boolean;
  };
}

function required(key: string, fallback?: string): string {
  const value = process.env[key] ?? fallback;
  if (!value) {
    throw new Error(`Missing required config: ${key}. Check src/config/.env.<env>`);
  }
  return value;
}

export const config: AppConfig = {
  baseUrl: required('BASE_URL', 'https://ecommerce-playground.lambdatest.io'),
  apiBaseUrl: required('API_BASE_URL', 'https://reqres.in/api'),
  defaultTimeout: parseInt(process.env.DEFAULT_TIMEOUT || '30000', 10),
  envName: process.env.ENV_NAME || 'staging',
  lambdatest: {
    username: process.env.LT_USERNAME,
    accessKey: process.env.LT_ACCESS_KEY,
    enabled: !!(process.env.LT_USERNAME && process.env.LT_ACCESS_KEY),
  },
};
