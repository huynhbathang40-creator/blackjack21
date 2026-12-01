# Deploying Blackjack Strategy Lab to Netlify

Owner: Skye · Last updated: 2026-12-01

The app is a plain static website. Netlify runs `npm run build`, which produces a
`dist/` folder, and serves that folder. There is no server code, no database and no
secret keys. All settings live in [`netlify.toml`](../../netlify.toml) at the repo root,
so you do not need to type any build settings into Netlify.

## Site record

Fill this in after the first deploy.

| Item | Value |
|---|---|
| Site name | _not created yet_ |
| URL | _not created yet_ |
| Production branch | `main` |
| Deploy method | _Git import or drag-and-drop_ |

## Option A (recommended): connect the GitHub repo

Every push to `main` then deploys automatically, and every pull request gets its own
preview link.

1. Go to [app.netlify.com](https://app.netlify.com) and log in (GitHub login is fine).
2. Click **Add new site** → **Import an existing project**.
3. Choose **GitHub** and allow Netlify to access the repository when asked.
4. Pick **huynhbathang40-creator/blackjack21**.
5. Branch to deploy: **main**.
6. Build settings are read from `netlify.toml`. You should see:
   - Build command: `npm run build`
   - Publish directory: `dist`

   Leave them as they are. You do not need any environment variables.
7. Click **Deploy**. The first build takes a couple of minutes.
8. Optional: **Site configuration → Change site name** to pick a nicer address, such as
   `blackjack-strategy-lab.netlify.app` (if that name is free).

Deploy previews for pull requests are on by default. Check under
**Site configuration → Build & deploy → Deploy Previews**.

## Option B: drag and drop a local build

Fastest way to get something online. It does not update itself: you repeat these steps
for every new version.

1. Install dependencies exactly as locked (Node 22 or newer):

```bash
npm ci
```

2. Build the site:

```bash
npm run build
```

3. Open [app.netlify.com/drop](https://app.netlify.com/drop) and drag the **`dist`**
   folder (not the whole repo) onto the page.
4. Netlify shows the new URL within a few seconds.

Note: with drag-and-drop, Netlify does not run a build, but it still reads the headers
and redirects only if they are inside the uploaded folder. `netlify.toml` lives at the
repo root, so a dropped `dist` gets Netlify's defaults (no security headers, no SPA
fallback). That is fine for a quick look; use Option A for the real site.

## How to check it worked

1. In **Deploys**, the latest deploy says **Published** (green). If it says **Failed**,
   see "If the build fails" below.
2. Open the site URL. The table loads with no blank screen.
3. Deal a hand. Cards appear with their images. If the images are missing but the cards
   still show rank and suit as text, the card API is slow or down; the app falls back to
   its local shoe and keeps working.
4. Open **Simulate**, run a short simulation, and watch the progress bar move.
5. Open the browser developer tools (F12) → **Console**. There should be no red errors
   mentioning "Content Security Policy".
6. Reload the page a few times: it should still load (this checks the SPA fallback).

## If the build fails

1. Open the failed deploy and read the log from the **first** error, not the last line.
2. Common causes: a TypeScript error (the build runs `tsc` first), a missing dependency
   in `package.json`, or a file name whose upper/lower case differs from the import
   (Netlify's Linux build is case-sensitive).
3. Reproduce it on your own machine:

```bash
npm ci && npm run build
```

## Rolling back

Netlify keeps every deploy.

1. Go to **Deploys**.
2. Click the last deploy that worked.
3. Click **Publish deploy**. The site switches back within seconds; no rebuild needed.

Then fix the problem on a branch and merge it. Note: after a manual publish, Netlify
may pause automatic publishing ("auto publishing is locked"). Turn it back on in
**Deploys** when the fix is ready.

## Free-tier notes

- The free plan includes a monthly allowance of build minutes and bandwidth. This app
  builds in a minute or two and is small, so normal use stays well inside it.
- Each push to `main` and each pull-request update uses build minutes. Avoid pushing
  many tiny commits in a row.
- If you go over the allowance, Netlify pauses builds or the site until the next
  month or until you upgrade. Check usage under **Team settings → Usage**.
- The `.netlify.app` address comes with HTTPS automatically. A custom domain is
  optional and can be added later under **Domain management**.

## What the config does (for reference)

- **SPA fallback:** any unknown path serves `index.html`.
- **Caching:** files in `/assets/` have hashed names and are cached for a year; the
  HTML page is always re-checked so new deploys show up straight away.
- **Security headers:** a Content Security Policy that only allows the site itself plus
  `https://deckofcardsapi.com` (API calls and card images), the simulation worker, and
  the inline styles Motion uses for animation. If a future feature loads anything from
  another website (fonts, analytics), the CSP in `netlify.toml` must be updated or the
  browser will block it.
- **No API proxy:** the app talks to the Deck of Cards API directly. The proxy rule in
  `netlify.toml` is left commented out on purpose.
- Deploy previews may show a Netlify feedback toolbar that the CSP blocks. That is
  harmless and does not affect the app.
