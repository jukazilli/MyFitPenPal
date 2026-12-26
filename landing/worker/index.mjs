import { handleBlogRequest } from './blog.mjs';

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'X-Robots-Tag': 'index, follow, max-image-preview:large',
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/v1/health') {
      return Response.json(
        {
          status: 'ok',
          service: 'myfitpenpal-lp',
          version: '1.1.0',
        },
        { headers: { ...SECURITY_HEADERS, 'Cache-Control': 'no-store' } },
      );
    }

    const blogRes = await handleBlogRequest(request, env, url);
    if (blogRes) {
      return blogRes;
    }

    const res = await env.ASSETS.fetch(request);
    const headers = new Headers(res.headers);
    for (const [k, v] of Object.entries(SECURITY_HEADERS)) {
      headers.set(k, v);
    }
    return new Response(res.body, { status: res.status, headers });
  },
};
