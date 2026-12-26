# blackloam

Every Blackloam web product in one repo. Today: **blackloam.org**. Next: the farmer app and naija.farm.

## Status, 26 December 2026
Built: homepage, legal pages, brand, content rules, first content.
Not built: farm log, reports, papers, PDFs, commands. Follow `docs/build/WEBSITE-GUIDE.md`.
**Don't deploy yet:** the homepage links to pages that don't exist.

## Run it
```bash
pnpm install
pnpm dev            # http://localhost:4321
pnpm check
pnpm build          # outputs apps/web/dist
pnpm placeholders   # lists missing values
```

## Still missing
- Registered address, in `apps/web/src/content/site.ts`. It must match the Meta business portfolio exactly.
- Spending and debt in `apps/web/src/content/reports/001.md`. The report can't be published until they're filled in.
- Farm photos.

## Deploy (Cloudflare Pages)
Framework preset None, build command `pnpm build`, output directory `apps/web/dist`, environment variable `NODE_VERSION` = `22`. Add `blackloam.org` and `www.blackloam.org` as custom domains. Every push to `main` publishes.

Meta uses `https://blackloam.org/privacy` and `https://blackloam.org/data-deletion`. Keep those addresses.
