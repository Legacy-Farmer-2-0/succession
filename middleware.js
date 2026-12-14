// A/B test #2: Succession opt-in HEADLINE test (started Dec 14, 2026).
// Test #1 (sticky mobile CTA, "Split The Farm Optin B.dc.html") WON, so that page
// is now the control for everyone (see vercel.json: "/" and "/b" both serve it).
//   A (/)  = control headline  "The Right Way To Split The Farm Between Your Kids"
//   B (/b) = same page, challenger headline swapped in below
// Each new visitor is assigned 50/50 and keeps their variant for 90 days via the
// lf_succ_ab2 cookie (new name, so test #1 visitors are re-randomized).
// UTMs/fbclid carry through. QA override: ?ab=a or ?ab=b.
// HubSpot/Cometly record the page URL, so B submissions show as /b.
// NOTE: B swaps the exact CONTROL_HEADLINE text below. If you edit the headline in
// the HTML, update CONTROL_HEADLINE too or /b will silently show the control.
// To end the test: point /b back to the page in vercel.json and remove the '/b' branch here.
export const config = { matcher: ['/', '/b'] };

const COOKIE = 'lf_succ_ab2';
const MAX_AGE = 60 * 60 * 24 * 90;
const PAGE = '/Split%20The%20Farm%20Optin%20B.dc.html';
const CONTROL_HEADLINE = 'The Right Way To Split The Farm <br>Between Your Kids';
const CHALLENGER_HEADLINE = 'Splitting The Farm Equally Could Be <br>The Most Unfair Thing You Do To Your Kids';

export default async function middleware(request) {
  const url = new URL(request.url);

  if (url.pathname === '/b') {
    const res = await fetch(new URL(PAGE, url.origin));
    const html = (await res.text()).replace(CONTROL_HEADLINE, CHALLENGER_HEADLINE);
    return new Response(html, {
      status: res.status,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
        'Set-Cookie': `${COOKIE}=B; Max-Age=${MAX_AGE}; Path=/; SameSite=Lax; Secure`,
      },
    });
  }

  const force = (url.searchParams.get('ab') || '').toUpperCase();
  const match = (request.headers.get('cookie') || '').match(/(?:^|;\s*)lf_succ_ab2=(A|B)/);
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
