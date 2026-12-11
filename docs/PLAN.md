# Plan and open items

## Status

The site is live on GitHub Pages from `main`. It is one page: the ledger with seven chapters (Tepper added December 2026), the record, four exhibits, music with the band's playlist, contact with a message form, and footnoted notes. It renders without console errors at 1440 and 390 pixels wide.

## Privacy pass (December 2026)

- Phone number removed from the résumé, and the résumé is no longer hosted on the site. Visitors request it with a form and get a copy by email after review.
- Company results removed from the page: customer counts, revenue, funding, and model metrics. The ledger now shows illustrations of each model's method.
- The Kontempo quote is attributed to Matthew Meehan's public LinkedIn recommendation.

## Open items

1. Activate the forms. The first message sent through it triggers a FormSubmit confirmation email to the Tepper inbox; click the link once. FormSubmit then offers a random alias that can replace the address in `data-u` and `data-d`.
2. Older commits in this public repository still contain the phone number, the removed figures, and the résumé PDF. Purging them needs a history rewrite and a force push. Back up the full history first (see below), then decide.
3. Send official SVG logos for Kontempo, Klar, and Deloitte to replace the lettered placeholders in the hero.
4. Finish the custom domain (jlaniado.com): Cloudflare DNS records, then the custom domain setting in GitHub Pages, then update `og:url`, `og:image`, and the canonical link.
5. Check the Open Graph card with a link preview (LinkedIn's Post Inspector works).

## Next steps worth doing

- A Spanish version of the page, since most of the career story happened in Mexico.
- Update the concert and streaming numbers once a year; the data lives at the top of `assets/js/exhibits.js`.
- When the full-time NVIDIA role starts, change the hero status line and the NVIDIA chapter tense.
