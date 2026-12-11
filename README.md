# Portfolio

Personal site for Jaime Laniado Cohen: Tepper MBA 2027, joining NVIDIA Data Center FP&A. One page, flat HTML, CSS, and JavaScript, no build step, ready for GitHub Pages.

The page opens on a ledger: one canvas of 4,000 dots that re-lays itself for each chapter of the career story, each layout an illustration of how the model in that chapter works, drawn without company data. After that come the full record, four working exhibits, a music section built from setlist.fm and Spotify data, and contact with a message form.

## Local preview

Serve the folder so fonts and relative paths load the way they will on Pages:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Deployment

GitHub Pages from `main`, root folder: Settings, Pages, Source `main` / `(root)`. The site expects to live at `https://jlaniado.github.io/portfolio/` (canonical URL and Open Graph image in `index.html` point there). `.nojekyll` is in place so files are served as is.

## Structure

```
index.html                 the whole site
assets/css/site.css        design tokens, layout, components, responsive rules
assets/js/site.js          theme by section, nav, footnote popovers, reveals, click-to-load embeds, email
assets/js/ledger.js        the 4,000-dot canvas and its six layouts
assets/js/exhibits.js      credit policy simulator, fee calculator, concert chart, streaming bars
assets/fonts/              Instrument Serif and Inter, self-hosted woff2
assets/img/                favicon, Open Graph card, portrait, Gael logo
demos/gael.html            self-contained Gael demo, loaded in an iframe on request
docs/                      design system, content sources, and open items
```

## Editing

- Copy lives in `index.html`. Each figure with a footnote points at a numbered note in the "Notes to the figures" list at the bottom; keep the numbers in step.
- Chapter captions and dot units are `data-caption` and `data-key` on each `.step`. Layouts are in `ledger.js` under `layouts`.
- The résumé is not hosted on the site. Visitors request it through `#resume-form`, and I reply with a copy by email. That form and the message form (`#contact-form`) post to FormSubmit (formsubmit.co), which forwards them to the Tepper address assembled from `data-u` and `data-d`.
- Exhibit data (rules, segment sizes, concert counts, top artists) sits at the top of each block in `exhibits.js`.
- Colors and type are CSS custom properties at the top of `site.css`. Ink and paper themes swap as sections cross the middle of the screen.
- Writing rules for the copy are in `docs/DESIGN.md`.
