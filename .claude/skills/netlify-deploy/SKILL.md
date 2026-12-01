---
name: netlify-deploy
description: Deploys the blackjack app on Netlify (the only host) - linking the GitHub repo, netlify.toml for a Vite SPA (build, publish, Node version, SPA redirect, caching and security headers, optional Deck of Cards API proxy rewrite), deploy previews, production deploys, Netlify CLI, build-log debugging, rollbacks and free-tier limits. Use for any hosting, deploy, preview or Netlify configuration task.
---

# Netlify deploy

Template config: [reference/netlify.toml](reference/netlify.toml). Copy it to the repo
root and adjust.

## First-time setup
```
- [ ] 1. Confirm `npm run build` produces dist/ locally
- [ ] 2. Add netlify.toml (template) at repo root
- [ ] 3. Create the site and link the GitHub repo (Netlify connector/MCP, CLI
         `netlify init`, or the Netlify UI: Add new site → Import from Git)
- [ ] 4. Production branch: main. Deploy previews: on for pull requests
- [ ] 5. First deploy → check the build log → open the URL
- [ ] 6. Hawk smoke-tests the preview; record the site name/URL in docs/deploy/netlify.md
```

Prefer the Netlify connector/MCP tools when available in the session (check which
Netlify tools exist before assuming); otherwise use the CLI; otherwise give the user
exact UI steps.

## CLI quick reference
```bash
npx netlify-cli login
```
```bash
npx netlify-cli dev
```
```bash
npx netlify-cli deploy --build
```
```bash
npx netlify-cli deploy --build --prod
```
`--prod` only with the user's explicit approval (relayed by Ace).

## Proxy rewrite (optional)
The template's `/api/deck/*` rule proxies to deckofcardsapi.com (status 200 rewrite),
so the app calls same-origin `/api/deck/...` and the backend can later be swapped
(e.g. a self-hosted API) without code changes. If used, the `ApiShoe` base URL
becomes `/api`.

## Debugging failed builds
1. Read the build log from the top error, not the last line.
2. Usual causes: Node version mismatch (set `NODE_VERSION`), missing dependency in
   `package.json`, case-sensitive import paths, TypeScript errors only caught in `build`.
3. Reproduce locally with `npm ci && npm run build`.

## Rollback
Netlify keeps every deploy: in Deploys, pick the last good one → "Publish deploy".
Then fix forward on a branch.

## Limits and hygiene
- Free tier has monthly build-minute and bandwidth limits; avoid unnecessary rebuilds.
- No secrets in the repo or in `VITE_*` variables; Netlify env vars only for build-time
  non-public values (the proof of concept should need none).
