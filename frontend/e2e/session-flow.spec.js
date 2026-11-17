import { test, expect } from '@playwright/test';

test.describe('FocusMate AI - Cockpit & Navigation Flow', () => {
  test('Cockpit renders all core widgets and navigation items', async ({ page }) => {
    await page.goto('/app');

    // Confirm cockpit header
    await expect(page.locator('header text=FocusMate AI')).toBeVisible();

    // Verify navigation tabs
    await expect(page.locator('nav >> text=লাইভ স্টাডি')).toBeVisible();
    await expect(page.locator('nav >> text=ড্যাশবোর্ড')).toBeVisible();
    await expect(page.locator('nav >> text=অর্জন ও স্তর')).toBeVisible();
    await expect(page.locator('nav >> text=সাপ্তাহিক রিপোর্ট')).toBeVisible();

    // Navigate to Dashboard
    await page.click('nav >> text=ড্যাশবোর্ড');
    await expect(page).toHaveURL(/\/app\/dashboard/);

    // Navigate to Achievements
    await page.click('nav >> text=অর্জন ও স্তর');
    await expect(page).toHaveURL(/\/app\/achievements/);

    // Navigate to Weekly Report
    await page.click('nav >> text=সাপ্তাহিক রিপোর্ট');
    await expect(page).toHaveURL(/\/app\/report/);
  });

  test('Legacy routes redirect smoothly to /app/*', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/app\/dashboard/);

    await page.goto('/achievements');
    await expect(page).toHaveURL(/\/app\/achievements/);

    await page.goto('/report');
    await expect(page).toHaveURL(/\/app\/report/);

    await page.goto('/coach');
    await expect(page).toHaveURL(/\/app\/coach/);
  });
});
