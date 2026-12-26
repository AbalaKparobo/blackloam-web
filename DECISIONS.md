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
