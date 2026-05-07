import { test, expect } from '@playwright/test';

test('performance audit', async ({ page }) => {

  await page.goto('http://localhost:8080');

  await page.waitForLoadState('networkidle');

  const metrics = await page.evaluate(() => {

    const nav = performance.getEntriesByType(
      'navigation'
    )[0] as PerformanceNavigationTiming;

    return {
      domContentLoaded:
        nav.domContentLoadedEventEnd -
        nav.startTime,

      loadComplete:
        nav.loadEventEnd -
        nav.startTime,

      transferSize:
        nav.transferSize
    };

  });

  console.log(metrics);

  expect(metrics.domContentLoaded)
    .toBeLessThan(5000);

  expect(metrics.loadComplete)
    .toBeLessThan(10000);

});
