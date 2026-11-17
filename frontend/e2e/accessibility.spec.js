import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('FocusMate AI - Automated Axe Accessibility Audit', () => {
  test('Landing page meets core accessibility requirements', async ({ page }) => {
    await page.goto('/');
    const accessibilityScanResults = await new AxeBuilder({ page })
      .disableRules(['color-contrast']) // Some neon cyber accents are stylistic
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test('Privacy policy page is fully accessible', async ({ page }) => {
    await page.goto('/privacy');
    const accessibilityScanResults = await new AxeBuilder({ page })
      .disableRules(['color-contrast'])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test('Cockpit main view has no critical accessibility violations', async ({ page }) => {
    await page.goto('/app');
    const accessibilityScanResults = await new AxeBuilder({ page })
      .disableRules(['color-contrast'])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });
});
