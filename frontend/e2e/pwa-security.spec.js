import { test, expect } from '@playwright/test';

test.describe('FocusMate AI - PWA, SEO & Security Assets', () => {
  test('Robots.txt protects private app routes', async ({ request }) => {
    const response = await request.get('/robots.txt');
    expect(response.status()).toBe(200);
    const text = await response.text();

    expect(text).toContain('Disallow: /app/');
    expect(text).toContain('Disallow: /api/');
    expect(text).toContain('Allow: /privacy');
  });

  test('Sitemap.xml provides public URLs', async ({ request }) => {
    const response = await request.get('/sitemap.xml');
    expect(response.status()).toBe(200);
    const text = await response.text();

    expect(text).toContain('<loc>https://focusmate.ai/</loc>');
    expect(text).toContain('<loc>https://focusmate.ai/privacy</loc>');
  });

  test('PWA manifest launches directly to cockpit /app', async ({ request }) => {
    const response = await request.get('/manifest.webmanifest');
    expect(response.status()).toBe(200);
    const manifest = await response.json();

    expect(manifest.start_url).toBe('/app');
    expect(manifest.display).toBe('standalone');
    expect(manifest.name).toContain('FocusMate');
  });
});
