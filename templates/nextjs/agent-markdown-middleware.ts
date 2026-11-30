import { NextRequest, NextResponse } from 'next/server';

/**
 * Next.js Middleware Pattern for Cloudflare/Edge "Markdown for Agents" (2026 Standard)
 *
 * When an AI crawler/agent requests `Accept: text/markdown`:
 *  1. Rewrite internally to an API/Route Handler that renders clean Markdown of the same truthful content.
 *  2. ALWAYS attach `Vary: Accept` on BOTH HTML and Markdown responses so CDNs never serve Markdown to humans!
 */
export function agentMarkdownMiddleware(request: NextRequest) {
  const accept = request.headers.get('accept') || '';
  const pathname = request.nextUrl.pathname;

  // Skip static assets & API routes
  if (pathname.startsWith('/_next') || pathname.startsWith('/api') || /\.[a-z0-9]+$/i.test(pathname)) {
    return NextResponse.next();
  }

  if (accept.includes('text/markdown') && !accept.includes('text/html')) {
    const mdUrl = request.nextUrl.clone();
    mdUrl.pathname = `/api/agent-markdown${pathname === '/' ? '/index' : pathname}`;
    const response = NextResponse.rewrite(mdUrl);
    response.headers.set('Vary', 'Accept');
    return response;
  }

  const response = NextResponse.next();
  response.headers.set('Vary', 'Accept');
  return response;
}
