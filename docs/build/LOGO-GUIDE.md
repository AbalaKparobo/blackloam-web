# Logo and Cloudflare guide

For Claude Code, working in the `blackloam-web` repo.

## Already copied in
- `apps/web/src/components/Wordmark.astro`: the approved logo text. The O is the red habanero plot.
- `wrangler.jsonc`: tells Cloudflare Workers to publish `apps/web/dist`. The site runs on Workers, not Pages.

## Logo
1. In the header, replace the grid mark and the text "BLACKLOAM" with `<Wordmark height="1.5rem" />` inside the home link. Keep the link's `aria-label`, and make sure screen readers hear the name once.
2. On habanero red backgrounds, such as the report header, use `plot="white"`.
3. In the footer, put the wordmark above the company name. It takes the footer's text colour.
4. Put it on printed reports and PDFs. Rebuild `og.png` with it.
5. Keep the grid mark for the favicon, the app icon, profile pictures and the "This is plot one" section.
6. Never retype the wordmark, change its letters, or place red on red. Minimum height: 16 px.
7. Remove code that's no longer used.

## Cloudflare
1. The check that blocks a live build with a leftover `PLACEHOLDER` only knows Cloudflare Pages. Make it also run on Workers, when `WORKERS_CI=1` and `WORKERS_CI_BRANCH=main`. Add both to `env` for `build` in `turbo.json`, and test it.
2. In `README.md` and `CLAUDE.md`, replace the Pages instructions with Workers: build command `pnpm build`, deploy command `npx wrangler deploy`.
3. Add `.wrangler/` to `.gitignore`.
4. Don't change `name` in `wrangler.jsonc`.

## Checks
- [ ] The wordmark is sharp and readable at 320 px, on sky, yellow, red, white and near-black.
- [ ] No page shows the old text logo.
- [ ] A leftover `PLACEHOLDER` fails the build with the two Workers settings above.
- [ ] `npx wrangler deploy --dry-run` passes after `pnpm build`.
- [ ] `pnpm verify` passes.

Commit the work. Don't push.
