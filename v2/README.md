<div align="center">
  <img src="public/favicon.png" alt="Quotex N monogram" width="112" />
</div>

<p align="center">
  <em>A refined edition of the Nicholas Sobchak portfolio — Astro, TypeScript, Tailwind CSS v4.</em>
</p>

---

## Overview

`v2` is a standalone, self-contained rebuild of the portfolio site. It keeps the
brand — a dark-academia palette of ink, parchment, and candlelight gold, set in
Cinzel, Cormorant, and JetBrains Mono with the Quotex **N** monogram — and
tightens everything around it: a calmer editorial grid, an arched portrait
frame, a single restrained accent, editorial case-study pages with a generated
table of contents, and zero client-side framework JavaScript.

**Pages**

- `/` — Hero, headline numbers, selected work, ZipTip experience, capabilities, about, writing, contact
- `/projects` — Full project archive
- `/projects/[slug]` — Five case studies with sticky contents, metadata, and previous/next navigation
- `/docs/[slug]` — Technical documentation for QuickQuill and On The Money
- `/ziptip` — ZipTip overview, mission, workstreams, and lessons
- `/resume` — Full résumé in the site theme with a PDF download
- `/404` — Branded not-found page

## Getting started

```bash
cd v2
npm install
npm run dev       # http://localhost:4321
npm run build     # static output in dist/
npm run preview   # serve the production build
```

Requires Node `>=22.12.0`. Because `v2/` lives inside the portfolio repo, run
`npm install` once at the repo root too — the build resolves the root
`tsconfig.json` while it type-checks this directory.

## Structure

```text
v2/
├── public/                 # Portraits, project captures, logos, résumé PDF
├── src/
│   ├── components/
│   │   ├── Footer.astro
│   │   ├── Monogram.astro
│   │   ├── Nav.astro
│   │   ├── SectionHeader.astro
│   │   ├── Toc.astro
│   │   └── WorkCard.astro
│   ├── content/
│   │   ├── docs/           # Technical documentation (Markdown)
│   │   └── projects/       # Case studies (Markdown)
│   ├── data/
│   │   ├── resume.ts       # Résumé content
│   │   └── site.ts         # Site metadata, navigation, socials
│   ├── fonts/Quotex.otf
│   ├── layouts/Base.astro  # Document shell, metadata, nav, footer, motion
│   ├── pages/
│   ├── styles/global.css   # Theme tokens and long-form typography
│   └── styles/print.css    # Paper palette and résumé print layout
├── content.config.ts
├── astro.config.mjs
└── package.json
```

## Notes

- **Content** is a copy of the collections in the original `portfolio/` site, so
  editing a case study here never changes the live v1 page.
- **Assets** are duplicated into `v2/public/` for a deployable, self-contained
  build (symlinks are not published).
- **Internal links** read `import.meta.env.BASE_URL`. The site deploys at the
  domain root by default; set `base` in `astro.config.mjs` (for example
  `/portfolio/v2`) if it should live under a subpath.
- **Motion** is opt-in via IntersectionObserver and fully disabled under
  `prefers-reduced-motion`. With JavaScript off, every section renders visible.
- **Design tokens** live in `src/styles/global.css` under `@theme` — the same
  palette names the original site uses (`void`, `parchment`, `gold`, `line`).
- **Print** is handled by `src/styles/print.css`: it hides the nav, footer, and
  decorative layers, switches to a parchment-on-white palette, and lays the
  résumé out as one column on Letter paper, so Print → Save as PDF is clean.

## License

© 2026 Nicholas Sobchak. All rights reserved.
