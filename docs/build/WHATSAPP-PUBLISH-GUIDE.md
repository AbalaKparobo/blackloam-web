# WhatsApp publishing guide: farm log

For Claude Code, working in the existing `blackloam-agent` repo (NestJS, BullMQ, TypeORM, Postgres).

**Start only when** the website is live, and the agent is receiving real WhatsApp messages.

## 1. Goal

At the end of each day the agent drafts a public log entry and sends it to Kparobo on WhatsApp. He replies to publish, edit or hold it. On publish, the entry is saved to the website repo and Cloudflare rebuilds the site.

Nothing reaches the website without his reply. Monthly reports are never published this way.

**Done means:** every check in section 8 passes with fake WhatsApp, Claude and GitHub services, `PUBLISH_MODE` is `dry-run`, and nothing has been pushed.

Read `CLAUDE.md`, `DECISIONS.md` and the code first. Names below come from the build guide; where the code differs, follow the code.

## 2. Flow

1. **21:15 Lagos**, after `close-day`: a `public-draft` job runs, claimed through `ScheduledRun` so it can't run twice.
2. It collects the day's public facts (section 3). If nothing is worth publishing, it sends no draft and records "nothing to publish".
3. Claude writes the title and one to three sentences from those facts only.
4. Code checks the draft (section 4), saves it and sends it to the owner with the photo.
5. The owner replies (section 5).
6. On publish, code writes one commit to the website repo (section 6) and replies with the public link.

## 3. What may be public

Build the draft from a fixed list of allowed fields. Never pass whole database rows or chat history to the drafting step.

| Allowed | Never |
|---|---|
| Date, unit, day number, stage | Names, phone numbers, message text |
| Counts that passed the sanity checks | Pay, spending, debt, bank details |
| Problems that pass the test below | Buyer names, prices under negotiation |
| Finished milestones | Exact location, map links |
| One photo with an `ok` or `watch` verdict | Photos marked `act` or `retake` |

A problem is public if it moves the harvest or a delivery by a week or more, changes the month's spending or revenue by 10% or more, affects 5% or more of a crop or flock, breaks a public promise, or teaches another farmer something useful.

- If an `act` issue is open, or a problem meets this test, tell the owner in the draft message even if he didn't ask. He decides, but the agent must not quietly leave it out.
- Small slips and missing readings stay internal.
- If a number is missing, leave it out. Never estimate it.

## 4. Checks before sending

- The entry must match the website's rules. In the website repo, `apps/web/src/content.config.ts` is the source. Keep a matching JSON Schema and a shared set of good and bad examples here, and test both.
- Every number in the text must appear in the allowed facts. If not, redraft once, then send a plain draft built by code.
- Block phone numbers, staff names from `Person`, coordinates and naira amounts.
- Remove all metadata from the photo and limit it to 2000 px.

## 5. The owner's reply

Example draft message:

```
Farm log for 29 December (Day 6)

First seedlings are up
[text]

Photo attached. Publishing confirms it shows no faces, or that everyone in it agreed.

Reply:
PUBLISH 29
PUBLISH 29 NO PHOTO
EDIT 29 your new text
HOLD 29
```

- Only the active owner's number can do this. Check the role in code, not with Claude.
- Match commands in code. Ignore capitals. "Publish" alone works only when exactly one draft is waiting; otherwise ask which date.
- `EDIT` replaces the body, runs the checks again and sends the new version. It doesn't publish.
- A new version cancels approval of the old one.
- If the day-of-month is unclear, use the newest waiting draft with that day and show the full date in the reply.
- `HOLD` keeps the draft private. Drafts expire after 3 days.
- Outside the 24-hour window, use a new utility template, `public_draft_ready`, that asks him to reply. Send the draft once he does. Add its text to `docs/templates.md` for Kparobo to submit.
- In shadow mode, drafts still go to the owner, but publishing is always `dry-run`.

## 6. Saving to the website

New `publishing` module, with GitHub behind a `SitePublisher` interface.

`PublicDraft`: id, unitId, date, version, status (`waiting`, `publishing`, `published`, `held`, `expired`, `failed`), title, body, counts, photoId, approvedMessageId, commitSha, error, timestamps. Unique on unitId + date + version.

One commit must hold everything: the entry, the photo, and `farm.json` with its new `updated` date. Use GitHub's Git Data API so they can't be saved separately.

- Entry: `apps/web/src/content/log/YYYY-MM-DD.md`, `status: published`.
- Photo: `apps/web/src/content/log/photos/YYYY-MM-DD.jpg`, `facesCleared: true` only after the owner's publish reply.
- In `farm.json`, change only `updated`, never backwards. Kparobo edits milestones and problems himself for now.
- If the branch moved, read it again and retry, up to 3 times. Never force a push.
- If an entry for that date exists and differs, stop and tell the owner. Never overwrite it.
- A repeated reply or a restart must not create a second commit.
- After the commit, check the public address for up to 10 minutes. Say "Live: [link]" only when it loads. Otherwise say the site didn't update and to check the Cloudflare build.

Settings, in the repo's git-ignored `.env`, with placeholders in `.env.example`:

| Name | Value |
|---|---|
| `PUBLISH_MODE` | `dry-run` (default) or `live` |
| `SITE_REPO` | PLACEHOLDER, `owner/repo` |
| `SITE_BRANCH` | `main` |
| `SITE_URL` | `https://blackloam.org` |
| `GITHUB_PUBLISH_TOKEN` | PLACEHOLDER. Fine-grained token: the website repo only, Contents read and write only |

`dry-run` writes the exact files to a git-ignored `out/` folder and tells the owner it was a test. `live` with a missing setting must stop the app at start-up. Never log the token.

## 7. Order of work

Commit after each phase. Update `PROGRESS.md`.

1. `PublicDraft`, migration, settings, module.
2. Allowed facts, checks, drafting with a fake Claude client.
3. Schedule, draft message, template, owner replies.
4. Photo cleaning, dry-run publisher, GitHub publisher with a fake server.
5. Full tests, `README.md`, `DECISIONS.md`, `HANDOFF.md`.

## 8. Acceptance checks

- [ ] A normal day gives one correct draft. A restart gives no second one.
- [ ] A day with nothing to publish sends no draft.
- [ ] Nothing is published without the owner's reply. The manager and unknown numbers are refused.
- [ ] A draft with an invented number, a phone number, a staff name or a naira amount is blocked.
- [ ] An open `act` issue is always mentioned to the owner.
- [ ] "Publish" with two drafts waiting asks which one.
- [ ] `EDIT` never publishes. Approving an old version is refused.
- [ ] The same publish message delivered twice makes one commit.
- [ ] A moved branch is retried. An existing different entry is never overwritten.
- [ ] A photo with GPS data goes out with none.
- [ ] A failed GitHub call tells the owner and can be retried.
- [ ] Dry-run output builds in a copy of the website repo.
- [ ] All existing tests still pass.

## 9. Working rules

- Don't stop to ask questions. Take the safer option and record it in `DECISIONS.md`.
- Don't push, deploy, call real services or read `.env`.
- Don't weaken existing checks, roles or shadow mode.

## 10. Going live (Kparobo)

1. Create the GitHub token described in section 6 and put it in `.env` on the server.
2. Submit the `public_draft_ready` template in Meta.
3. Run in `dry-run` for 5 days and read every draft.
4. Set `PUBLISH_MODE=live`.
