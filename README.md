# Split The Farm — Opt-In Funnel

Lead-gen landing page for the "Split The Farm Between Your Kids" free training, exported from
[Claude Design](https://claude.ai/design). It's a static site — no build step, no framework install.
The page's interactivity (the modal, the state machine) runs via `support.js`, a small runtime that
loads React/ReactDOM from a CDN at page-load and hydrates the `<x-dc>` component in
`Split The Farm Optin.dc.html`.

## Structure

- `Split The Farm Optin.dc.html` — the opt-in landing page (served at `/` via `vercel.json`).
- `Split The Farm Watch.dc.html` — the VSL page the opt-in's "You're in" success view links to
  once the HubSpot form submits. Static (no interactive state) — just the video-slot embed and a
  CTA. The `TALK WITH AN AG EXPERT [FREE]` button is still a `href="#"` placeholder.
- `_ds/.../` — the shared design-system bundle (fonts, base styles) both pages import.
- `image-slot.js` / `support.js` — the Claude Design runtime both pages depend on.
- `tracking.js` — site-wide tracking (Meta Pixel, Cometly), loaded via a single
  `<script src="./tracking.js">` in the `<head>` of every page. Keep pixel IDs / tracking snippets
  here rather than pasting them into each page — add a new page by referencing this same file.
- `assets/` — brand assets (logo, etc).

## The HubSpot form

The modal ("Enter Your Info To Watch The Training") loads a real HubSpot form — portal `43573758`,
form `3bd92e18-1b6f-4522-a7f3-83cfba8e4d1b`. It's injected imperatively from `openModal()` /
`_mountHubspotForm()` in the `<script type="text/x-dc">` block at the bottom of
`Split The Farm Optin.dc.html`, targeting `#hubspot-form-target`, rather than pasted into the
template as raw `<script>` tags — those don't reliably execute once rendered through this page's
React-based runtime. It renders inside HubSpot's own sandboxed iframe, so styling it to match the
page's dark theme happens in HubSpot itself (Marketing → Forms → this form → Style & preview), not
in this file's CSS.

The page listens for HubSpot's `onFormSubmitted` callback (with a `postMessage` listener kept as a
fallback) and flips to the "You're in" success view only once the form actually submits.

To swap in a different form, change the `HUBSPOT_FORM` constant (`portalId` / `formId` / `region`)
near the top of that script block.

## A/B test (running): headline

Jazmine Lao's 50/50 headline test on the opt-in page, started December 2026, two weeks then review.
It follows the Marketing L10 on Dec 14, where the team asked to test broader farm-transition
messaging instead of "splitting the farm between your kids".

- **A (control)** is `Split The Farm Optin.dc.html`, served at `/`. Headline: "The Right Way To
  Split The Farm Between Your Kids / Without Losing The Family Or The Operation".
- **B** is `Split The Farm Optin B.dc.html`, served at `/b`. Only the headline differs: "How To
  Pass Down The Farm So It Survives The Transition / And Set The Next Generation Up To Succeed".
- `middleware.js` (Vercel Routing Middleware, runs on `/` only) gives each new visitor A or B
  and keeps it for 90 days in the `lf_succ_hl` cookie. B visitors get a 302 from `/` to `/b`
  with every query parameter (UTMs, `fbclid`, `gclid`) kept.
- QA override: `/?ab=a` forces A, `/?ab=b` forces B (and stores that in the cookie).
- HubSpot and Cometly record the page URL, so B submissions show `/b` as the conversion page.
  Compare Succession form submissions on `/` against `/b`.
- Middleware and rewrites only run on Vercel. Locally, open each HTML file directly.

**To end the test:** if B wins, copy its headline into `Split The Farm Optin.dc.html`. Then delete
`middleware.js`, the `/b` rewrite in `vercel.json` and `Split The Farm Optin B.dc.html`, and redeploy.

### Past tests

- **Sticky mobile CTA (Dec 4 to Dec 14, 2026): B won, now on the page for everyone.** A pulsing
  "WATCH THE FREE TRAINING" button pinned to the bottom of the screen on phones (`.lf-sticky-cta`).
  Called at the Dec 14 Marketing L10. The hero image was also swapped then, from the AI image to a
  photo of three generations of the Arp family (`assets/optin-hero-arps.webp`, 3:2).

## Local preview

Because the page fetches its own HTML at load (`fetch(location.href)`) to finish hydrating, open it
through a local server rather than double-clicking the file:

```bash
python3 -m http.server 4173
```

then visit `http://localhost:4173/Split The Farm Optin.dc.html`. (`.claude/launch.json` runs the
same command if you're previewing inside Claude Code.)

## Deploying on Vercel

1. Import this repo into Vercel (New Project → pick `cassxed/succession`).
2. No build command / output directory needed — it's a static site, Vercel will serve it as-is.
3. `vercel.json` rewrites `/` to `Split The Farm Optin.dc.html`, so the funnel is live at the
   project's root domain.
4. Every push to the connected branch redeploys automatically.

## Deploying to HubSpot instead

`Split The Farm Optin.dc.html` / `Watch.dc.html` depend on sibling files (`support.js`,
`tracking.js`, `image-slot.js`, the `_ds/` folder, `assets/`) via relative paths, which don't
resolve if you paste just the one HTML file into HubSpot's Design Manager — the page's JS runtime
never loads, so you get raw unhydrated markup (every conditional state showing at once, broken
image icons) instead of the real interactive page.

`hubspot/*.hubspot.html` are self-contained builds for exactly that case — everything (fonts, CSS,
the JS runtime, the logo) is inlined as data URIs, so the single file has zero relative-path
dependencies and works no matter where it's pasted. Regenerate them after editing the source pages
or `tracking.js`:

```bash
python3 build-hubspot.py
```

Note: the JS runtime files are inlined as `<script src="data:text/javascript;base64,...">`, not as
literal `<script>...</script>` text — several of them contain the substrings `<!--` and `<script`
inside their own documentation comments (since their whole job is describing embedded HTML/script
usage), which trips an obscure HTML-parsing edge case (the "script data double escaped" state) when
pasted as literal script text and silently corrupts adjacent `<script>` tags. `build-hubspot.py` has
the full explanation in its docstring.
