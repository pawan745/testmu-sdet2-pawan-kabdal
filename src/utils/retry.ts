import { logger } from './logger';

/**
 * Generic retry-with-backoff for operations that can fail transiently.
 *
 * Use this for things Playwright's built-in retry can't help with:
 * - API setup calls in fixtures (creating a test user before a UI test)
 * - Polling for async state (waiting for a backend job to finish)
 *
 * Do NOT use this to paper over a flaky test. Flaky tests need root-causing,
 * not wrapping. The flakiness analyser in CI is what catches that.
 */

export interface RetryOptions {
  retries?: number;
  initialDelayMs?: number;
  maxDelayMs?: number;
  factor?: number;
  onRetry?: (error: Error, attempt: number) => void;
}

export async function retry<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const {
    retries = 3,
    initialDelayMs = 500,
    maxDelayMs = 5000,
    factor = 2,
    onRetry,
  } = options;

  let lastError: Error | undefined;
  let delay = initialDelayMs;

  for (let attempt = 1; attempt <= retries + 1; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      if (attempt > retries) break;

      logger.warn('Retry attempt failed, backing off', {
        attempt,
        nextDelayMs: delay,
        error: lastError.message,
      });
      onRetry?.(lastError, attempt);

      await new Promise((resolve) => setTimeout(resolve, delay));
      delay = Math.min(delay * factor, maxDelayMs);
    }
  }

  throw lastError ?? new Error('retry() failed without an error — this should be impossible');
}
