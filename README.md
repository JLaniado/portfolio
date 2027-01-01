# Portfolio

Personal site for Jaime Laniado Cohen: Tepper MBA 2027, joining NVIDIA Data Center FP&A. One page, flat HTML, CSS, and JavaScript, no build step, ready for GitHub Pages.

The page is built so someone with no context gets the story in one pass: a hero, four facts at a glance, the path (a time bar and one plain card per stop), then each job in one picture. That last part is the ledger, one canvas of 4,000 dots that re-lays itself for each job, with labels drawn on it, as an illustration with no company data. After that come what I bring, the full record, four working projects, a music section built from setlist.fm and Spotify data, and contact with a message form.

## Local preview

Serve the folder so fonts and relative paths load the way they will on Pages:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Deployment

GitHub Pages from `main`, root folder: Settings, Pages, Source `main` / `(root)`. The custom domain is `jlaniado.com` (the `CNAME` file; DNS is on Cloudflare). The canonical URL and Open Graph image in `index.html` point there. `.nojekyll` is in place so files are served as is.

## Structure

```
index.html                 the whole site
assets/css/site.css        design tokens, layout, components, responsive rules
assets/js/site.js          nav, footnote popovers, reveals, click-to-load embeds, email
assets/js/ledger.js        the 4,000-dot canvas, its six layouts, and their labels
assets/js/exhibits.js      credit policy simulator, fee calculator, concert chart, streaming bars
assets/fonts/              Instrument Serif and Inter, self-hosted woff2
assets/img/                favicon, Open Graph card, portrait, Gael logo
demos/gael.html            self-contained Gael demo, loaded in an iframe on request
docs/                      design system, content sources, and open items
```

## Editing

- Copy lives in `index.html`. Each figure with a footnote points at a numbered note in the "Notes to the figures" list at the bottom; keep the numbers in step.
- Chapter captions and dot units are `data-caption` and `data-key` on each `.step`. Layouts and their labels (`note(...)` calls) are in `ledger.js` under `layouts`.
- The résumé is not hosted on the site. The contact form (`#contact-form`) has a topic dropdown and a "send me your résumé" checkbox; I review requests and reply with a copy. It posts to FormSubmit (formsubmit.co), which forwards to the Tepper address assembled from `data-u` and `data-d`. The page confirms right away and sends in the background; if sending fails, the typed values come back with an error.
- Company logos in the hero are 96px tiles in `assets/img/logos/`, cropped from the files Jaime supplied. Each links to its chapter (Deloitte opens its record row). The link preview image is `assets/img/og-card.png`, with the photo centered so square crops keep the face.
- On desktop, `site.js` turns each wheel notch or swipe inside the ledger into one chapter step. Touch devices and reduced-motion settings scroll normally.
- Exhibit data (rules, segment sizes, concert counts, top artists) sits at the top of each block in `exhibits.js`.
- Colors and type are CSS custom properties at the top of `site.css`. The page uses one dark ink theme throughout.
- Writing rules for the copy are in `docs/DESIGN.md`.
