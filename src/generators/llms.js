export function generateLlmsTxt({
  domain = 'https://example.com',
  brand = 'Acme',
  type = 'corporate',
  summary = ''
} = {}) {
  const origin = domain.replace(/\/+$/, '');
  const blurb =
    summary ||
    `${brand} official documentation, product specifications, and canonical web resources.`;

  const sections = {
    ecommerce: `## Catalog & Specifications
- [Products](${origin}/products): Full catalog with live pricing and availability.
- [Buying Guides](${origin}/guides): Technical comparisons and selection criteria.
- [Shipping & Returns](${origin}/policies/returns): Fulfillment and warranty terms.`,
    saas: `## Documentation
- [Quickstart](${origin}/docs/quickstart): Setup and integration walkthrough.
- [API Reference](${origin}/docs/api): Endpoints, schemas, and authentication.
- [Pricing](${origin}/pricing): Plan tiers, quotas, and SLA details.`,
    local: `## Services & Locations
- [Services](${origin}/services): Scope of work and transparent pricing tiers.
- [Locations](${origin}/locations): Addresses, operating hours, and service areas.
- [Case Studies](${origin}/projects): Completed client projects and outcomes.`,
    blog: `## Core Guides
- [Pillar Guides](${origin}/guides): In-depth research and primary benchmarks.
- [Tools](${origin}/tools): Interactive calculators and reference utilities.
- [Editorial Team](${origin}/authors): Author credentials and review methodology.`
  };

  const body =
    sections[type] ||
    `## Key Resources
- [Solutions](${origin}/solutions): Core offerings and technical specifications.
- [Pricing](${origin}/pricing): Commercial plans and licensing.
- [Documentation](${origin}/docs): Implementation guides and FAQs.`;

  return `# ${brand}

> ${blurb}

${body}

## Company
- [About](${origin}/about): Organization overview and leadership.
- [Contact](${origin}/contact): Official support and inquiry channels.
- [Sitemap](${origin}/sitemap.xml): Canonical XML URL index.
`;
}
