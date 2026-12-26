# blackloam: standing instructions for Claude Code

Monorepo for every Blackloam web product. pnpm workspaces, Turborepo, Node 22.

**To build the rest of the website, follow `docs/build/WEBSITE-GUIDE.md`.** Progress is in `PROGRESS.md` once work starts.

## Layout
- `apps/web`: blackloam.org. Astro, static output, Cloudflare Pages.
- `packages/brand`: the only place for brand colours and the Plots mark. Never hard-code colours or redraw the mark.
- `docs/design`: approved page designs. `docs/build`: build guides.
- Later: `apps/farmer` (app.blackloam.org) and `apps/naija` (naija.farm), as new workspaces.

## Brand
- "Daylight": white and sky lead, with leaf green, yolk yellow and habanero red as full sections. Near-black (loam) is for text, buttons and the footer only.
- Archivo, self-hosted. H1 in expanded black capitals. H2 in sentence case.
- Voice: say what's planted, not what's promised. Plain words.
- Open (dashed) plots in the mark fill only when a business actually launches.

## Publishing
Publish a problem if it moves the harvest or a delivery by a week or more, changes the month's spending or revenue by 10% or more, kills or sickens 5% or more of a crop or flock, breaks a public promise, or teaches another farmer something useful. Leave out smaller slips. Never use this test to hide a problem that meets it. Never fill a gap with a guess. Published reports are corrected openly, not silently edited.

Never put on the site: the revenue target, aggregation, fundraising plans, staff names or pay, buyer names, the exact farm location, bank or loan details, former partners.

## Working rules
- `pnpm check` and `pnpm build` must pass before any commit. `pnpm placeholders` lists missing values.
- Company facts live in `apps/web/src/content/site.ts` only. Farm facts live in the content files only.
- No analytics, cookies or outside scripts. Keep the policy in `apps/web/public/_headers` strict.
- Never commit `.env` files. Never push unless asked.
