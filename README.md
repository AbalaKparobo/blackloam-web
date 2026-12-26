# blackloam

Every Blackloam web product in one repo. Today: **blackloam.org**. Next: the farmer app and naija.farm.

The farm log, reports, papers, commands and checks are built. See `HANDOFF.md` for what's still missing before the first deploy.

## Run it
```bash
pnpm install
pnpm dev            # http://localhost:4321, shows drafts with a "Draft" label
pnpm verify         # everything: type checks, build, tests, published reports
pnpm placeholders   # lists missing values
```
Tests and PDFs need Google Chrome. Without it, run once: `pnpm --filter @blackloam/web exec playwright install chromium`

## Publish a log entry
1. Create it. This makes a draft.
   ```bash
   pnpm log:new 2026-12-27 "First seedlings are up"
   ```
2. Open it and write what happened under the second `---` line.
   ```bash
   open -t apps/web/src/content/log/2026-12-27.md
   ```
3. Look at it at http://localhost:4321/log/2026-12-27. Press Ctrl+C to stop.
   ```bash
   pnpm dev
   ```
4. In the file, change `status: draft` to `status: published`. If the farm's status, milestones or problems changed, update them too, and set `updated` to today:
   ```bash
   open -t apps/web/src/content/farm.json
   ```
5. Check everything.
   ```bash
   pnpm verify
   ```
6. Publish it. Pushing to `main` puts it live.
   ```bash
   git switch main && git pull
   git add apps/web/src/content
   git commit -m "Log: 27 December 2026"
   git push origin main
   ```

Counts are optional. Leave out any number you haven't counted:
```yaml
counts:
  - { variety: Super Habanero F1, emerged: 0, lost: 0, healthy: 0 }
```

When a problem is fixed, add `"fixedOn": "2026-12-27"` to it in `farm.json`. It leaves the site.

## Add a photo to an entry
1. Keep the original outside this repo. Clean it, using the entry's date:
   ```bash
   pnpm photo:add ~/Downloads/photo.jpg 2026-12-27
   ```
2. Look at the cleaned photo.
   ```bash
   open apps/web/src/content/log/photos/2026-12-27.jpg
   ```
3. Paste the lines the command printed into the entry, above the second `---` line. Fill in `alt` with what the photo shows. If it shows no faces, or everyone in it agreed, change `facesCleared` to `true`.
   ```bash
   open -t apps/web/src/content/log/2026-12-27.md
   ```
4. Check it, then publish it with step 6 above.
   ```bash
   pnpm verify
   ```

## Publish a report
1. Fill in every amount. `null` means blank, and a report with a blank can't be published.
   ```bash
   open -t apps/web/src/content/reports/001.md
   ```
2. Make a review PDF while it's still a draft, and read it.
   ```bash
   pnpm report:pdf 001
   open apps/web/.review/001.pdf
   ```
3. In the file, change `status: draft` to `status: published` and add `publishedOn: "2027-01-02"` with the real date. Neither that date nor `asOf` can be in the future.
4. Make the public PDF. Do this again after any change to the report.
   ```bash
   pnpm report:pdf 001
   ```
5. Check everything.
   ```bash
   git fetch origin
   pnpm verify
   ```
6. Publish it.
   ```bash
   git switch main && git pull
   git add apps/web/src/content apps/web/public/reports apps/web/report-pdfs.json
   git commit -m "Publish Report 001"
   git push origin main
   ```

For the next report, copy the last one, then change every field, set `status: draft`, delete `publishedOn` and set `corrections: []`:
```bash
cp -n apps/web/src/content/reports/001.md apps/web/src/content/reports/002.md
open -t apps/web/src/content/reports/002.md
```

## Correct a published report
1. Fix the number and add a correction. Never edit or remove an old one.
   ```bash
   open -t apps/web/src/content/reports/001.md
   ```
   ```yaml
   corrections:
     - { date: "YYYY-MM-DD", what: Which number, was: "Old value", now: "New value", why: Why it changed }
   ```
2. Remake the PDF and check. `check:published` fails if the correction is missing.
   ```bash
   pnpm report:pdf 001
   git fetch origin
   pnpm verify
   ```
3. Publish it with step 6 of "Publish a report", using the message "Correct Report 001".

## Publish a field paper
Papers are in `apps/web/src/content/papers`. `waiting` shows a card on `/reports`. To publish, write the paper under the second `---` line, set `status: published`, add `publishedOn`, run `pnpm verify`, then commit and push as above.

## Change a contact channel
1. Open the contact file. It's the only place for the WhatsApp number, phone number and social handles.
   ```bash
   open -t apps/web/src/content/contact.ts
   ```
2. Replace `null` with the value in quotes. Set it back to `null` to hide a channel.
   - Numbers: digits only, with the country code. No `+`, spaces or leading 0. The WhatsApp number must be one a person answers, **not the farm agent's number**.
   - Social accounts: the handle only, with no `@` or web address. For LinkedIn, use the name after `linkedin.com/company/`.
3. Check it. A number or handle written wrongly fails the build. Then open http://localhost:4321/contact and click each link, because the build can't tell whether an account is yours.
   ```bash
   pnpm verify
   pnpm dev
   ```
4. Publish it.
   ```bash
   git switch main && git pull
   git add apps/web/src/content/contact.ts
   git commit -m "Update contact channels"
   git push origin main
   ```

The email address is in `apps/web/src/content/site.ts`.

## If the build fails
Each message names the file and says how to fix it. The live site keeps its last good version until a build passes.

## Deploy (Cloudflare Pages)
Framework preset None, build command `pnpm build`, output directory `apps/web/dist`, environment variable `NODE_VERSION` = `22`. Add `blackloam.org` and `www.blackloam.org` as custom domains. Every push to `main` publishes. A build of `main` fails while any placeholder is left.

Meta uses `https://blackloam.org/privacy` and `https://blackloam.org/data-deletion`. Keep those addresses.
