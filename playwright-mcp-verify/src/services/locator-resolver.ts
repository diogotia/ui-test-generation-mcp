import type { Page } from '@playwright/test';

export class LocatorResolutionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'LocatorResolutionError';
  }
}

export class LocatorResolver {
  async resolveVisible(
    page: Page,
    selector?: string,
    fallbacks: string[] = [],
    timeoutMs = 5000
  ): Promise<{ locator: ReturnType<Page['locator']>; selector: string }> {
    const candidates = [selector, ...fallbacks].filter(Boolean) as string[];
    if (candidates.length === 0) {
      throw new LocatorResolutionError('No selector candidates provided.');
    }

    const deadline = Date.now() + timeoutMs;
    let lastError = '';

    for (const candidate of candidates) {
      const locator = page.locator(candidate).first();
      while (Date.now() < deadline) {
        try {
          if (await locator.isVisible().catch(() => false)) {
            return { locator, selector: candidate };
          }
          if (await locator.count().catch(() => 0)) {
            // Element exists but may be hidden due to responsive layout.
            return { locator, selector: candidate };
          }
        } catch (error) {
          lastError = (error as Error).message;
        }
        await page.waitForTimeout(100);
      }
      lastError = `No visible/attached element for selector: ${candidate}`;
    }

    throw new LocatorResolutionError(lastError || 'Unable to resolve locator.');
  }
}
