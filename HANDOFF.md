# Handoff

State on 26 December 2026. All work is on branch `daylight-site`. Nothing has been pushed or deployed.

## Built
- Homepage, `/log`, `/log/YYYY-MM-DD`, `/reports`, `/reports/001`, `/papers/01`, `/contact`, `/feed.xml`, legal pages, 404, sitemap. Report and paper pages appear only once published.
- Commands: `log:new`, `photo:add`, `report:pdf`, `check:published`, `verify`. Steps are in `README.md`.
- Checks that stop a bad build, and tests for them. See `DECISIONS.md` for the reasons behind choices.

## Missing
| What | Where | Effect |
|---|---|---|
| Registered address | `apps/web/src/content/site.ts` | Cloudflare's `main` build fails, and no public report PDF can be made |
| Report 001 spending and debt | `apps/web/src/content/reports/001.md` | The report stays a draft and isn't on the site |
| Farm photos | `pnpm photo:add` | Entries show no photo |
| WhatsApp and phone numbers, social handles | `apps/web/src/content/contact.ts` | `/contact` offers email only |
| Seeds sown per variety | Log entry `counts` | Not shown. "3,000 bought" is all the site says |

## What Kparobo must do next
1. Put the registered address in `site.ts`, exactly as in the Meta business portfolio. `pnpm placeholders` should then say none are left.
2. Read the site with `pnpm dev`, then run `pnpm verify`.
3. Merge `daylight-site` into `main` and push. Set up Cloudflare Pages as in `README.md`.
4. After the first deploy, open `/`, `/log`, `/reports`, `/privacy` and `/data-deletion` on blackloam.org.
5. Add the WhatsApp number and social handles you want public to `contact.ts`. Don't use the farm agent's number: it answers staff only, and no check can catch that.
6. Fill in Report 001's amounts. Its figures run to 31 December, so it can't be published before then.
7. Post a log entry at least every 3 days. From day 4, `/log` says "No farm report since [date]".

## Know this
- Checks can't recognise a staff, buyer or partner name, or a face. Read each entry and look at each photo before publishing.
- The "never publish" word check runs in `pnpm verify`, not in Cloudflare's build. Run `pnpm verify` before every push.
- `check:published` compares with your local copy of `origin/main`. Run `git fetch origin` first.
- Not tested on real Cloudflare. The tests use a local server that applies the same `_headers` file and page addresses.
