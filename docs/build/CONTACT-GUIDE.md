# Contact page guide

For Claude Code, working in the `blackloam-web` repo. The site is already built. This adds a contact page and replaces the "Buy from us" email link.

## Already done
Three tested files are in `files/`. Copy them to the same paths in the repo:
- `apps/web/src/content/contact.ts`: the only place for the WhatsApp number, phone number and social handles.
- `apps/web/src/lib/contact.ts`: checks the values and builds the links and messages.
- `apps/web/src/pages/contact.astro`: the page.

They were tested against the starting version of this repo. If the layout, brand colours or shared styles have changed since, adapt the page to the repo, not the other way round.

## Values you must not invent
Every channel starts as `null`, which hides it. Leave each one as it is unless Kparobo has filled it in. Never add a sample number or handle.

The WhatsApp number must not be the farm agent's number. That one answers staff only.

## Connect it
1. **Navigation:** replace "Buy from us" with "Contact", linking to `/contact`, on every page. Mark it with `aria-current` on the contact page.
2. **Homepage:** keep "Buying habanero in volume?". Change its button to "Contact us", linking to `/contact`.
3. **Other pages:** find every other general `mailto:hello@` link and point it to `/contact`. Keep the address visible in the footer. Leave the `privacy@` links on the legal pages alone.
4. **Footer:** add a Contact link, and links to the social accounts that have a handle, using `socialLinks()`.
5. **Privacy policy:** update the date and add this to the "Email and messages" item: "The form on our contact page doesn't store or send anything. It prepares a message that you send from your own WhatsApp or email app."
6. **Sitemap and documents:** make sure `/contact` is in the sitemap. Add how to change a channel to `README.md`.

## Rules
- No outside scripts, social media widgets, tracking or chat plugins. Plain links only.
- Don't loosen the Content Security Policy.
- Don't promise a reply time.
- Don't put a staff member's name on the page.

## Checks
- [ ] With every channel `null`, the page shows email only, with no empty rows or dead buttons.
- [ ] With test values, every channel shows and links correctly. Set them back to `null` afterwards.
- [ ] A WhatsApp number starting with 0, or a handle with @, fails the build with a clear message.
- [ ] The form won't continue while the name or message is empty.
- [ ] `&`, `#`, `%`, quotes and line breaks arrive correctly in both the WhatsApp and email message.
- [ ] The quantity and place fields show only for "Buying from the farm".
- [ ] Without JavaScript the form is hidden and the direct links work.
- [ ] No sideways scrolling at 320 and 390 px. No accessibility errors. No blocked scripts.
- [ ] "Buy from us" appears nowhere on the built site.
- [ ] `pnpm verify` passes.

Add tests for `lib/contact.ts` with the repo's existing test tool. Commit the work. Don't push.
