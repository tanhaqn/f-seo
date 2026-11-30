import type { MetadataRoute } from 'next';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://yourdomain.com';

/**
 * Drop into `app/robots.ts` (Next.js App Router).
 * Implements the 2026 Balanced 3-Tier Bot Strategy:
 *  - Allows Search & AI Citation bots (Googlebot, Bingbot, OAI-SearchBot, Claude-SearchBot, PerplexityBot)
 *  - Allows User-triggered AI fetchers (ChatGPT-User, Perplexity-User, Claude-User)
 *  - Opts out of raw Foundation Model Pre-training crawlers (GPTBot, ClaudeBot, Google-Extended, CCBot)
 */
export default function robots(): MetadataRoute.Robots {
  const privatePaths = ['/admin/', '/api/', '/dashboard/', '/checkout/'];

  return {
    rules: [
      {
        userAgent: [
          'Googlebot',
          'Bingbot',
          'Applebot',
          'OAI-SearchBot',
          'Claude-SearchBot',
          'PerplexityBot',
          'ChatGPT-User',
          'Perplexity-User',
          'Claude-User'
        ],
        allow: '/',
        disallow: privatePaths
      },
      {
        userAgent: ['GPTBot', 'ClaudeBot', 'Google-Extended', 'Applebot-Extended', 'CCBot'],
        disallow: '/'
      },
      {
        userAgent: '*',
        allow: '/',
        disallow: privatePaths
      }
    ],
    sitemap: `${SITE_URL}/sitemap.xml`
  };
}
