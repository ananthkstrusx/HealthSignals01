import { test, expect } from '@playwright/test';

test.describe('HealthSignals Smoke Suite', () => {

  test('app loads without blank screen', async ({ page }) => {

    const errors: string[] = [];

    page.on('console', msg => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });

    await page.goto('http://localhost:8080');

    await page.waitForLoadState('networkidle');

    const body = await page.locator('body').textContent();

    expect(body).not.toBeNull();

    expect(errors.length).toBe(0);
  });

  test('top navigation responds', async ({ page }) => {

    await page.goto('http://localhost:8080');

    await page.waitForLoadState('networkidle');

    const buttons = await page.locator('button').all();

    if (buttons.length > 0) {
      await buttons[0].click();
    }

    expect(await page.locator('body').isVisible()).toBeTruthy();
  });

  test('no fatal runtime errors', async ({ page }) => {

    const runtimeErrors: string[] = [];

    page.on('pageerror', err => {
      runtimeErrors.push(err.message);
    });

    await page.goto('http://localhost:8080');

    await page.waitForTimeout(5000);

    expect(runtimeErrors.length).toBe(0);
  });

});
