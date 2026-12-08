# Content and sources

Every number on the page comes from one of the sources below. If a figure changes, update it in `index.html`, in the matching note, and here.

## Career figures

| Figure | Where it appears | Source |
|---|---|---|
| ~15% of a ~$280B Data Center business, 17 verticals, yearly to monthly refresh | hero, NVIDIA chapter, record, note 1 | résumé, NVIDIA 2026 |
| $100M credit facility, ~1M customers approved | hero, Klar chapter, record, note 2 | résumé, Klar 2022 to 2023 |
| CEO review 25 to 4 minutes, 0.78 AUC, $6M a month, defaults down 9% YoY at ~300% growth, 5x fee revenue, 500+ businesses | hero, Kontempo chapter, record, notes 3 and 8 | résumé, Kontempo 2024 to 2025 |
| 3M+ customers, 16% portfolio growth, 4.8% margin | Nubank 2020 chapter, record, note 5 | résumé, Nubank 2020 to 2022 |
| 100M+ customer base, four earnings reports, 92% fewer manual hours | Nubank 2023 chapter, record, notes 6 and 7 | résumé, Nubank 2023 to 2024 |
| Kontempo raised US$32.7M; Klar raised ~US$350M with 3M customers in 4 years | chapter and record copy | résumé |

The Kontempo quote ("Very bright, analytical, asks great questions.") is attributed to Matthew Meehan, Founder and CEO. Confirm he is happy to be quoted before the site goes public.

## Exhibits

- **Credit policy optimization.** The six rules and their segment sizes are illustrative, calibrated so the baseline (182,462 applicants, 45,615 bad, 136,847 good) and the all-rules outcome (FPD 22.9%, 93.0% kept) match the framework's published example. Segments are treated as mutually exclusive. Code: github.com/JLaniado/underwriting_policy_optimization_framework.
- **Gael.** The demo in `demos/gael.html` runs on a fabricated sample ledger. The real app and its repository are private.
- **Fee calculator.** Plain compounding: balance times (1 + return) to the n, against (1 + return minus fee) to the n. At the defaults ($100,000, 20 years, 8%, 1%) the fee costs $79,127. An older planning note said "$45K+"; that number does not match this math and is not used anywhere.
- **H-1B and PERM explorer.** Real DOL OFLC disclosure data, FY2025 and FY2026 through Q3: 1,023,639 LCA and 259,489 PERM records. Live at jlaniado.github.io/h1b_analysis, code at github.com/JLaniado/h1b_analysis.

## Off the clock

- **Concerts:** setlist.fm export, 115 shows and 87 artists from 2012 to September 2026. Per year: 2012 1, 2013 2, 2014 6, 2015 9, 2016 8, 2017 9, 2018 18, 2019 19, 2020 2, 2021 2, 2022 9, 2023 11, 2024 8, 2025 6, 2026 5. Festival sets count as separate shows.
- **Streaming:** Spotify extended history, 2013 to 2026, 6,187 hours. Top artists by hours: Pink Floyd 296, Metallica 276, Iron Maiden 169, Rush 155, Tool 146, Led Zeppelin 144, Porcupine Tree 129, Pearl Jam 126. Most-played track: Tom Sawyer, 134 listens.
- **Band:** co-founder and songwriter, 10K+ fans. The Spotify playlist loads on request.
- **Other facts:** youth music festival in Mexico City (three years), humanitarian aid in Przemyśl (May 2022), Birthright Excel Fellow (one of about 1,400), padel, and what he reads.

## What stays off the site

Common sense applied to everything pulled from the résumé and personal notes:

- No home address, personal phone, or personal email on the page. Contact is the Tepper address, assembled by script so simple scrapers miss it. (The résumé PDF still carries a phone number; swap in a version without it if you prefer.)
- No visa or sponsorship status, health data, family or relationship details, government IDs, or private notes about other people.
- No dates or venues of upcoming plans. Concert and streaming data appear only as totals and rankings.
- No salary, compensation, or offer details.
