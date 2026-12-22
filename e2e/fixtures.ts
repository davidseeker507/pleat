import { test as base } from '@playwright/test';
export { expect } from '@playwright/test';

/** Every test blocks the visitor-stats script so automated runs never count as real visits. */
export const test = base.extend({
  page: async ({ page }, use) => {
    await page.route(/gc\.zgo\.at|goatcounter\.com/, (r) => r.abort());
    await use(page);
  },
});
