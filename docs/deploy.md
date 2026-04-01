# Deploy

This repo is set up to deploy as a static site on Vercel.

## What gets deployed

- root static assets: `index.html`, `app.js`, `styles.css`, icons
- `api/healthz.js` for a simple health endpoint on hosted deployments

## Preview deploy

```bash
npm run deploy:preview
```

That uses `npx vercel deploy` and returns a preview URL.

## Production deploy

```bash
npm run deploy:prod
```

That uses `npx vercel deploy --prod`.

## First-time setup

1. run `npx vercel login`
2. from this repo, run `npx vercel link`
3. after linking once, use the npm scripts above

## Notes

- this repo does not need build-time env vars for the core web UI
- relay/control-plane URLs are still configured at runtime inside the app
- if you want stable automation, add a project token and use Vercel's non-interactive flags in CI
