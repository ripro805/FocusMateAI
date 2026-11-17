import { test, expect } from '@playwright/test';

test.describe('FocusMate AI - Authentication & Routing Flow', () => {
  test('Landing page navigates to app cockpit and displays privacy pill', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/FocusMate AI/);

    // Verify privacy guarantee pill
    const privacyPill = page.locator('text=১০০% ক্লায়েন্ট-সাইড প্রাইভেসি');
    await expect(privacyPill).toBeVisible();

    // Click Launch App
    await page.click('text=স্টাডি অ্যাপ খুলুন');
    await expect(page).toHaveURL(/\/app/);
  });

  test('Forgot password flow requests link and displays notification', async ({ page }) => {
    await page.goto('/forgot-password');
    await expect(page.locator('h1')).toContainText('Reset Your Password');

    await page.fill('input[type="email"]', 'student.test@focusmate.ai');
    await page.click('button[type="submit"]');

    // Verification message appears
    await expect(page.locator('text=student.test@focusmate.ai')).toBeVisible();
  });

  test('Verification page handles missing token gracefully', async ({ page }) => {
    await page.goto('/verify-email');
    await expect(page.locator('text=Verification Link Expired')).toBeVisible();
    await expect(page.locator('text=Missing verification parameters in URL')).toBeVisible();
  });
});
