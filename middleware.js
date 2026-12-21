// A/B test: Succession opt-in headline (started Dec 2026). A = current headline (/),
// "The Right Way To Split The Farm Between Your Kids". B = farm transition/survival
// headline (/b), "How To Pass Down The Farm So It Survives The Transition".
// Everything else on the two pages is identical. Each new visitor is assigned 50/50
// and keeps their variant for 90 days via the lf_succ_hl cookie (new name, so
// visitors from the old sticky-button test are re-split). UTMs/fbclid carry through. QA override: ?ab=a or ?ab=b.
// HubSpot/Cometly record the page URL, so B submissions show as /b.
// To end the test: delete this file (and the /b rewrite + B page) and redeploy.
export const config = { matcher: '/' };

const COOKIE = 'lf_succ_hl';
const MAX_AGE = 60 * 60 * 24 * 90;

export default function middleware(request) {
  const url = new URL(request.url);
  const force = (url.searchParams.get('ab') || '').toUpperCase();
  const match = (request.headers.get('cookie') || '').match(/(?:^|;\s*)lf_succ_hl=(A|B)/);
  let variant = force === 'A' || force === 'B' ? force : match ? match[1] : null;
  // Only a top-level page load gets a coin flip; the page's own fetch(location.href) with no cookie (cookies blocked) stays on A.
  if (!variant) variant = (request.headers.get('sec-fetch-mode') || 'navigate') !== 'navigate' ? 'A' : Math.random() < 0.5 ? 'A' : 'B';

  if (variant === 'B') {
    url.searchParams.delete('ab');
    url.pathname = '/b';
    return new Response(null, {
      status: 302,
      headers: {
        Location: url.toString(),
        'Set-Cookie': `${COOKIE}=B; Max-Age=${MAX_AGE}; Path=/; SameSite=Lax; Secure`,
        'Cache-Control': 'no-store',
      },
    });
  }
  return new Response(null, {
    headers: {
      'x-middleware-next': '1',
      'Set-Cookie': `${COOKIE}=A; Max-Age=${MAX_AGE}; Path=/; SameSite=Lax; Secure`,
    },
  });
}
