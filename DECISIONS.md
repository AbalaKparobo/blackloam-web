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
