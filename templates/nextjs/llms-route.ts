export const revalidate = 3600;

export async function GET() {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://example.com';
  const brandName = process.env.NEXT_PUBLIC_BRAND_NAME || 'Acme';

  const body = `# ${brandName}

> Official product documentation, API specifications, and pricing resources for ${brandName}.

## Documentation
- [Quickstart](${siteUrl}/docs/quickstart): Getting started and installation walkthrough.
- [API Reference](${siteUrl}/docs/api): Endpoints, authentication, and rate limits.

## Product & Pricing
- [Solutions](${siteUrl}/solutions): Architecture overview and supported use cases.
- [Pricing](${siteUrl}/pricing): Plan tiers, quotas, and enterprise SLAs.

## Company
- [About](${siteUrl}/about): Organization profile and engineering team.
- [Contact](${siteUrl}/contact): Support and security reporting channels.
`;

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=86400'
    }
  });
}
