import React from 'react';

interface JsonLdGraphProps {
  data: Record<string, unknown>;
}

/**
 * Drop-in React Server Component (`components/seo/JsonLdGraph.tsx`).
 * Renders JSON-LD directly in the initial server HTML response so Googlebot,
 * OAI-SearchBot, ClaudeBot, and PerplexityBot can parse it without executing client JS.
 */
export function JsonLdGraph({ data }: JsonLdGraphProps) {
  const safeJson = JSON.stringify(data).replace(/</g, '\\u003c');
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: safeJson }}
    />
  );
}
