export function generateSchemaGraph({
  domain = 'https://example.com',
  brand = 'Acme',
  type = 'corporate',
  language = 'en-US'
} = {}) {
  const origin = domain.replace(/\/+$/, '');
  const today = new Date().toISOString().split('T')[0];

  const orgNode = {
    '@type': type === 'local' ? 'LocalBusiness' : 'Organization',
    '@id': `${origin}/#organization`,
    name: brand,
    url: origin,
    logo: {
      '@type': 'ImageObject',
      url: `${origin}/logo.png`,
      width: 512,
      height: 512
    },
    sameAs: [
      `https://github.com/your-org`,
      `https://www.linkedin.com/company/your-org`
    ]
  };

  if (type === 'local') {
    orgNode.address = {
      '@type': 'PostalAddress',
      streetAddress: '100 Main St',
      addressLocality: 'San Francisco',
      addressCountry: 'US'
    };
  }

  const siteNode = {
    '@type': 'WebSite',
    '@id': `${origin}/#website`,
    url: origin,
    name: brand,
    inLanguage: language,
    publisher: { '@id': `${origin}/#organization` },
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${origin}/search?q={search_term_string}`
      },
      'query-input': 'required name=search_term_string'
    }
  };

  const breadcrumbNode = {
    '@type': 'BreadcrumbList',
    '@id': `${origin}/#breadcrumb`,
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: origin
      }
    ]
  };

  const graph = [orgNode, siteNode, breadcrumbNode];

  if (type === 'ecommerce') {
    graph.push({
      '@type': 'Product',
      '@id': `${origin}/products/example/#product`,
      name: `${brand} Flagship Product`,
      sku: 'SKU-001',
      brand: { '@id': `${origin}/#organization` },
      offers: {
        '@type': 'Offer',
        url: `${origin}/products/example`,
        priceCurrency: 'USD',
        price: '99.00',
        availability: 'https://schema.org/InStock'
      }
    });
  } else if (type === 'saas') {
    graph.push({
      '@type': 'SoftwareApplication',
      '@id': `${origin}/#application`,
      name: brand,
      applicationCategory: 'DeveloperApplication',
      operatingSystem: 'Web',
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD'
      },
      publisher: { '@id': `${origin}/#organization` }
    });
  } else {
    graph.push({
      '@type': 'Article',
      '@id': `${origin}/guides/overview/#article`,
      headline: `${brand} Technical Overview`,
      datePublished: today,
      dateModified: today,
      inLanguage: language,
      author: {
        '@type': 'Person',
        '@id': `${origin}/authors/lead/#person`,
        name: 'Editorial Lead',
        jobTitle: 'Principal Engineer',
        url: `${origin}/authors/lead`,
        worksFor: { '@id': `${origin}/#organization` }
      },
      publisher: { '@id': `${origin}/#organization` }
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph
  };
}
