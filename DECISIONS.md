# Decisions

Choices made while building, and why. Newest phase last.

## Phase 1: start
- `main` and `daylight-site` point at the same commit, so there was no older work to carry over.

## Phase 2: log
- **Homepage plots moved to `farm.json`.** "In the nursery now", "The pen is going up" and "Planned, not started" were typed into the homepage, against the guide's rule on farm facts. They're now a required `plots` list with the same wording.
- **Lead text on `/log`** is `headline` + `intro` from `farm.json`. The design's sentence ("aren't due until 29 December") says the same thing but would have been typed into the page.
- **Open problems** show the note and "Open since [date]". The design's "Nearly 5 weeks since sampling" goes stale on a static page.
- **Full dates with the year** on log entries, as the guide asks. The design shows only day and month.
- **Day number on an entry page** also needs the entry's `unit` to match the current unit in `farm.json`. Otherwise a future layer or catfish entry would get the pepper's day number.
- **Milestones and counts** carry words as well as colour, for screen readers and phones.
- **Header links stay loam on hover.** Leaf green on habanero is about 2:1, below the contrast rule.

## Phase 3: reports and papers
- **`/reports` had no design.** It uses the report page's habanero header, a list of reports, then the field papers section from the report design.
- **`/log` while no report is published** says "Report 001 is being prepared" and links to `/reports`. "The full month, money included" would promise something that isn't there.
- **Result colours follow the guide, not the design:** late is yellow, missed is red (the design had both red). The homepage status table keeps its approved red "Late", because the guide's rule is about report results.
- **Corrections** use the dark strip from the design, sitting directly on the footer so it reads as part of it.
- **Blank amounts on a draft** say "Not filled in yet". They can only appear in `pnpm dev`.
- **No PDF for field papers.** The guide lists PDFs for reports only. A comment in `content.config.ts` said otherwise, so it's corrected. Papers print cleanly from the browser.

## Phase 4: commands and checks
- **The build checks are an Astro integration** (`apps/web/tools/integration.mjs`), so no build can skip them, including a plain `astro build` and Cloudflare's.
- **`report:pdf` prints from the dev server.** A build refuses a published report until its PDF exists, so building first would need a way around that check. The page is served to the browser under `https://blackloam.org`, so links in the PDF are real.
- **`report:pdf` refuses a published report while the address placeholder is still there.** Otherwise the marker would stay in the public PDF after the address was fixed.
- **PDF hashes are in `apps/web/report-pdfs.json`,** for both the report file and the PDF. A swapped PDF, or one with no published report, also fails the build.
- **Extra checks beyond the guide:** two reports for one month, a published entry with no words, stray files in the content folders, future dates in `farm.json`, `money.asOf` and corrections, and XMP and IPTC data as well as EXIF. Images in `public/` are checked too.
- **`money.asOf` can't be in the future.** Report 001 says 31 December, so it can't be published before then.
- **`check:published` also refuses** deleting a public report, returning it to draft, or changing an old correction. It compares with the local copy of `origin/main`, so run `git fetch` first.
- **`photo:add` never overwrites,** and refuses an original that's inside the repo.
- **Turborepo no longer caches builds.** Restoring a cached build can leave pages from an earlier build in `dist/`. A build takes about a second.
- **Browser:** Playwright's Chromium if installed, otherwise the computer's Chrome. Cloudflare needs neither.

## Phase 5: finish
- **RSS is written by hand** in `feed.xml.ts`, about 50 lines, instead of adding a package.
- **Tests use frozen starter content** (`apps/web/tests/starter`). Otherwise publishing Report 001 or filling in the address would break them.
- **Tests build throwaway copies** of the repo in the system's temp folder. They never change real content.
- **`verify` builds before it tests,** because the browser tests check the built site.

## Phase 6: review
- **The hero grows on very wide screens.** Above about 1,900 px the plant reached up behind the menu.
- **The status table's heavy header line was missing** because of a CSS rule meant for the last row. Fixed to match the design.
- **Milestones** go one, two, then four across. The design's rule left one alone on a second row at 768 px.

## Contact page (`docs/build/CONTACT-GUIDE.md`)
- **"Contact" replaces "Buy from us"** in the menu. This overrides the navigation line in `WEBSITE-GUIDE.md`.
- **The footer address is plain text,** next to a new Contact link. The guide wants general `hello@` links to go to `/contact`, and an email address that opens a web page would be confusing.
- **Terms of use** now says "Use our contact page" instead of linking the email address.
- **The page description names only the channels that exist.** The supplied text promised WhatsApp and social media while both are empty.
- **The policy date stays 26 December 2026,** because the privacy change was made that day.
- **Public numbers in `contact.ts` are the only phone numbers** the "never publish" test allows on the site.
- **Contact tests record where the form would go** instead of going there, so they never open WhatsApp or a mail app.
