export function generateRobotsTxt({
  domain = 'https://example.com',
  policy = 'balanced',
  disallowPaths = ['/admin/', '/api/', '/private/', '/checkout/']
} = {}) {
  const origin = domain.replace(/\/+$/, '');
  const disallowBlock = disallowPaths.map((p) => `Disallow: ${p}`).join('\n');

  if (policy === 'open-growth') {
    return `User-agent: *
Allow: /
${disallowBlock}

User-agent: Googlebot
Allow: /

User-agent: Bingbot
Allow: /

User-agent: OAI-SearchBot
Allow: /

User-agent: Claude-SearchBot
Allow: /

User-agent: PerplexityBot
Allow: /

Sitemap: ${origin}/sitemap.xml
`;
  }

  if (policy === 'strict-search') {
    return `User-agent: Googlebot
Allow: /
${disallowBlock}

User-agent: Bingbot
Allow: /
${disallowBlock}

User-agent: Google-Extended
Disallow: /

User-agent: Applebot-Extended
Disallow: /

User-agent: GPTBot
Disallow: /

User-agent: OAI-SearchBot
Disallow: /

User-agent: ClaudeBot
Disallow: /

User-agent: Claude-SearchBot
Disallow: /

User-agent: PerplexityBot
Disallow: /

User-agent: CCBot
Disallow: /

User-agent: *
Allow: /
${disallowBlock}

Sitemap: ${origin}/sitemap.xml
`;
  }

  // Default: 'balanced' — permits search & AI citation crawlers, opts out of foundation model pre-training
  return `User-agent: *
Allow: /
${disallowBlock}

# Search & AI citation crawlers
User-agent: Googlebot
Allow: /

User-agent: Bingbot
Allow: /

User-agent: Applebot
Allow: /

User-agent: OAI-SearchBot
Allow: /

User-agent: Claude-SearchBot
Allow: /

User-agent: PerplexityBot
Allow: /

# On-demand user fetchers
User-agent: ChatGPT-User
Allow: /

User-agent: Perplexity-User
Allow: /

User-agent: Claude-User
Allow: /

# Foundation model pre-training opt-out
User-agent: GPTBot
Disallow: /

User-agent: ClaudeBot
Disallow: /

User-agent: Google-Extended
Disallow: /

User-agent: Applebot-Extended
Disallow: /

User-agent: CCBot
Disallow: /

Sitemap: ${origin}/sitemap.xml
`;
}
