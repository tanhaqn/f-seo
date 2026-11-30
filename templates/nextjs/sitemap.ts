import type { MetadataRoute } from 'next';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://yourdomain.com';

/**
 * Drop into `app/sitemap.ts` (Next.js App Router).
 * Note: Only update `lastModified` with real content modification timestamps — Google ignores fake daily timestamps.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Replace with your real CMS / DB query for dynamic products & articles
  const staticRoutes = ['', '/about', '/solutions', '/pricing', '/contact'];

  return staticRoutes.map((route) => ({
    url: `${SITE_URL}${route}`,
    lastModified: new Date('2026-11-01'),
    changeFrequency: route === '' ? 'weekly' : 'monthly',
    priority: route === '' ? 1.0 : 0.8
  }));
}
