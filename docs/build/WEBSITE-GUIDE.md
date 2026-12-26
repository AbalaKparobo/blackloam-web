# Website build guide: blackloam.org

For Claude Code, working in this repo (`blackloam-web`). Read this whole file before changing anything.

## 1. Goal

Finish blackloam.org as a bright, live farm site under the line **"Watch us grow."** The homepage and legal pages are built. The farm log, monthly reports, field papers, commands and checks are not. Each piece of content is one file in the repo. Pushing to `main` publishes it.

**Done means:** every check in section 10 passes, all work is committed on branch `daylight-site` (already created), and nothing has been pushed.

## 2. Values you must not invent

| Value | State |
|---|---|
| Registered address (`PLACEHOLDER_REGISTERED_ADDRESS` in `site.ts`) | Missing. Leave the placeholder. |
| Report 001 spending and debt | Missing (`null`). Leave as `null`. Report 001 stays `draft`. |
| Farm photos | Missing. Entries without a photo show no photo and no empty box. |
| Number of seeds sown per variety | Missing. Don't show it or estimate it. "3,000 bought" is correct; "3,000 sown" is not confirmed. |

If anything else is missing, leave it out and list it in `HANDOFF.md`. Never write a sample number, quote, photo or testimonial into content.

## 3. What exists

Monorepo: pnpm workspaces, Turborepo, Node 22, Astro 7 (static), Cloudflare Pages.

**Built and tested:**
- `packages/brand`: daylight tokens (`tokens.css`) and the small Plots mark (`marks.js`).
- `apps/web/src/content.config.ts`: the content rules.
- `apps/web/src/content/`: `farm.json`, four log entries, the Report 001 draft, the Paper 01 card, and company facts in `site.ts`.
- `apps/web/src/lib/`: `dates.ts` (Lagos calendar dates, day number) and `farm.ts` (published entries, newest entry, farm state).
- Pages: `/` (reads its status from the content files), `/privacy`, `/terms`, `/data-deletion`, `/404`.
- Components: `Header`, `Footer`, `FieldArt`, `PlotsColour`, `StatusTable`.
- `apps/web/public/_headers`: a strict Content Security Policy. Inline scripts are blocked.

**Not built:** `/log`, `/reports`, `/papers`, RSS, PDFs, the commands in section 7, the extra checks in section 6, tests. The homepage already links to `/log` and `/reports`, so **the site must not be deployed until they exist**.

Cloudflare: build command `pnpm build`, output `apps/web/dist`.

`docs/design/` holds the approved designs as HTML, plus pictures at 1280 and 390 px. They are the visual reference. Rebuild them as Astro components; don't paste the HTML in.

If the git history on `main` holds work that isn't in this branch, look at it, keep what's still useful and record it in `DECISIONS.md`.

## 4. Brand

Colours live in `packages/brand/src/tokens.css`. Keep every colour there.

| Token | Value | Use |
|---|---|---|
| `--bl-white` | `#FFFFFF` | Main background |
| `--bl-sky` | `#BFE6F5` | Hero, log header, papers section |
| `--bl-leaf` | `#1C5A32` | Full-colour sections, links on hover |
| `--bl-leaf-bright` | `#8CC152` | Illustration, accents |
| `--bl-yolk` | `#FFC93C` | Buyer section, open problems |
| `--bl-habanero` | `#E5481B` | Report header, done milestones, the mark |
| `--bl-loam` | `#15120F` | Text, buttons, footer |
| `--bl-bone`, `--bl-clay` | keep | Text on loam |

- The site must feel like daylight. Near-black is for text, buttons and the footer only.
- Type: Archivo, self-hosted as now. No Google Fonts requests; the design files use them only for reference.
- Headlines are expanded black. H1 is in capitals. H2 is in sentence case.
- Keep the Plots mark geometry exactly.
- Contrast: 4.5:1 for text, 3:1 for text of 24px and over.

Voice: plain words, short sentences, facts before adjectives. Say what's planted, not what's promised.

**Never put these on the site:** the ₦1 billion target, aggregation, fundraising plans, staff names or pay, buyer names, the exact farm location, bank or loan details, former partners.

## 5. Pages

| Address | Shows |
|---|---|
| `/` | Hero, today's status, the plots, buyer section |
| `/log` | Day number, milestones, entries newest first, open problems, link to the newest report |
| `/log/YYYY-MM-DD` | One entry, with previous and next links |
| `/reports` | All published reports, newest first, then field papers |
| `/reports/001` | One report |
| `/reports/001.pdf` | The same report as a PDF |
| `/papers/01` | One published paper. A `waiting` paper is only a card on `/reports` |
| `/feed.xml` | RSS of published log entries, reports and papers |

Navigation on every page: Farm log, Reports, Buy from us (`mailto:hello@blackloam.org`). Mark the current page with `aria-current`.

Match `docs/design/` for layout and wording. These rules override them:

1. **Data comes from content files.** Homepage status, milestones and open problems come from `farm.json`; entries, reports and papers from their collections. No farm facts typed into components.
2. **Day number.** Work it out as the newest published entry's date minus `unit.startDate`. The result for 26 December 2026 is Day 3. On an entry page, show the day only if the entry has a `unit` and its date is on or after the start date.
3. **Dates.** Treat `YYYY-MM-DD` as a calendar date in Lagos. Never let the server's or visitor's time zone move it. Show "26 December 2026".
4. **Last updated.** `/` and `/log` always show the date of the newest published entry.
5. **Quiet farm notice.** If that date is more than 3 days ago in Lagos, `/log` shows: "No farm report since [date]." A static page can't know today's date, so use a small bundled script that reveals the notice. The page must read correctly without JavaScript.
6. **No report yet.** While no report is published, `/reports` says "Report 001 is being prepared." and the link on `/log` goes to `/reports`.
7. **Open problems** are the items in `farm.json` with no `fixedOn`. If there are none, hide the panel.
8. **Report results:** done = green, late = yellow, missed = red. Always show the word as well as the colour.
9. **Corrections.** Show each one with the old value, new value, date and reason. If there are none, say "none".
10. **Drafts** appear only in `pnpm dev`, with a "Draft" label. Every built site leaves them out, including Cloudflare preview links, because those are public.

Phone layout, which the design files get wrong at 390 px:
- The Status and Result columns are cut off. `StatusTable` already fixes this by turning each row into a block. Do the same for the report tables. No sideways scrolling.
- The hero plant sits behind the headline text. The built homepage already fixes this. Keep it that way.

Keep the privacy, terms and data-deletion wording as it is.

Give every new page its own title and description, and include it in the sitemap. Log entries with a photo use it as their share image.

## 6. Content files

The starter content is in place. Keep the rules in `content.config.ts` at least as strict as they are. Unknown fields must keep failing: that stops private data being published by accident.

Add these checks to the build. Each must fail with a message that names the file and says how to fix it:
- An entry's file name must match its `date`; a report's and paper's must match its `number`.
- No published date may be in the future, in Lagos time.
- No two items may share a date or number.
- A published report needs a current PDF (section 7).
- On Cloudflare's `main` build (`CF_PAGES=1` and `CF_PAGES_BRANCH=main`), any remaining `PLACEHOLDER` fails the build.

## 7. Commands to add at the repo root

| Command | Does |
|---|---|
| `pnpm log:new 2026-12-27 "Title"` | Creates a draft entry. Refuses to overwrite. |
| `pnpm photo:add ~/Downloads/photo.jpg 2026-12-27` | Turns the photo upright, resizes it to 2000 px at most, removes all metadata, saves it as JPEG in `content/log/photos/`, and prints the lines to paste into the entry. Must never copy the original into the repo. If the format can't be read (HEIC), use macOS `sips`; elsewhere, explain what to do. |
| `pnpm report:pdf 001` | Prints the report page to `apps/web/public/reports/001.pdf`, A4, with Playwright. Also records a hash of the report file. A published report whose hash no longer matches fails the build. |
| `pnpm check:published` | Compares published reports with `origin/main`. If one changed and has no new `corrections` entry, it fails. Skips with a message when there is no `origin/main`. |
| `pnpm verify` | Runs type checks, tests, the build and `check:published`. |

`photo:add` can't tell whether a face is visible. It must print `facesCleared: false` with a reminder to look at the photo. The content rules accept only `true`, so nobody can publish without checking.

A PDF is for `published` reports. For a draft, `report:pdf` writes to a git-ignored folder so it can be reviewed.

Also fail the build if any image in the content folder still has EXIF data.

## 8. Technical rules

- Static output only. No database, login, admin panel, cookies, analytics or outside scripts.
- Keep the Content Security Policy as strict as it is. Astro can inline small scripts, which the policy blocks. `vite.build.assetsInlineLimit: 0` is already set; test it in a real browser with the policy applied.
- Keep the `/privacy` and `/data-deletion` addresses. Meta uses them.
- Use Astro's image tools, with width and height set, so pages don't jump while loading.
- Semantic HTML, real tables, visible focus, 44 px touch targets, reduced motion respected.
- Prefer small components, for example `Milestones`, `LogEntry`, `OpenProblems`, `ReportResults`, `MoneyTable`, `PaperCard`.
- Add a dependency only when needed, and pin it in the lockfile.

## 9. Order of work

Commit after each phase with a clear message. Update `PROGRESS.md` so a new session can continue.

1. **Check the start.** Run `pnpm install`, `pnpm check` and `pnpm build`. Fix anything broken before adding more.
2. **Log.** List, entry pages, open problems, quiet farm notice.
3. **Reports and papers.** Lists, report page, corrections, print styles.
4. **Commands and checks.** Section 7 and the checks in section 6.
5. **Finish.** RSS, sitemap, share images for entries, tests, documents.
6. **Review.** Look at every page at 390, 768 and 1280 px, compare with `docs/design/`, and fix what's off.

Documents to finish with:
- `README.md`: how to publish a log entry, a photo and a report, with full commands in every step.
- `CLAUDE.md`: already updated. Add anything a future session needs.
- `DECISIONS.md`: choices you made, and why.
- `HANDOFF.md`: what's built, what's missing, what Kparobo must do next.

Publishing rules (also in `CLAUDE.md`):

> Publish a problem if it moves the harvest or a delivery by a week or more, changes the month's spending or revenue by 10% or more, kills or sickens 5% or more of a crop or flock, breaks a public promise, or teaches another farmer something useful. Leave out smaller slips. Never use this test to hide a problem that meets it. Never fill a gap with a guess. Published reports are corrected openly, not silently edited.

## 10. Acceptance checks

Automate these where possible. All must pass.

**Content**
- [ ] The four starter entries are on `/log`, newest first.
- [ ] The homepage and `/log` show Day 3 and 26 December 2026.
- [ ] Report 001 appears in `pnpm dev` and is nowhere in `dist/`: no page, feed, sitemap or PDF.
- [ ] Setting Report 001 to `published` with blank money fails the build.
- [ ] A bad date, an impossible count, an unknown field, a wrong file name and a future date each fail the build with a clear message.
- [ ] A new test entry becomes the newest on `/`, `/log` and `/feed.xml` with no code change. Remove it afterwards.
- [ ] Editing a published report without a correction fails `check:published` (test in a temporary git repo).

**Photos**
- [ ] A test photo with GPS data comes out of `photo:add` with none. No original is in git history.
- [ ] A photo with `facesCleared: false` can't be published.

**Pages**
- [ ] No sideways scrolling at 390 px. Every table value is visible.
- [ ] No hero text sits on top of the plant at any width.
- [ ] No automated accessibility errors (axe) on any page type.
- [ ] No console errors or blocked scripts with the `_headers` policy applied.
- [ ] Dates are the same with the computer set to `Africa/Lagos`, `UTC` and `America/Los_Angeles`.
- [ ] The quiet farm notice is hidden on day 3 after the last entry and visible on day 4.
- [ ] No broken internal links.

**Safety**
- [ ] `dist/` contains nothing from the "never put these on the site" list.
- [ ] `pnpm verify` passes from a fresh clone. The only thing `pnpm placeholders` lists is the address.

## 11. Working rules

- Don't stop to ask questions. Take the safer option and record it in `DECISIONS.md`.
- Don't push, deploy, or change Cloudflare, DNS or Meta settings.
- Don't read or print `.env` files. This site needs no secrets.
- Don't weaken a check to make it pass.
- Don't build the farmer app, naija.farm or the WhatsApp publishing step here. `docs/build/WHATSAPP-PUBLISH-GUIDE.md` covers the last one, in another repo.
- Finish with a short summary: what works, what failed, what's missing.
