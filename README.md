# Family Shelf — the family-sites kit

Greg's sites made for family link to each other through a bar at the foot of each page
("More from the family"). It is **separate from TELEMETRx** by decision (Greg, 2026-11-18):
family sites do not carry the TELEMETRx masthead.

```
family.json          the registry: id, name, url, purpose, live, gated (+ optional note)
src/family-nav.js    renders the bar in a shadow root; registry inlined at build
build.py             validate family.json, write docs/   (python build.py | --check)
docs/                what the gcicc/family Pages repo serves (generated, do not edit)
```

## Sites

**Linking rule (Greg, 2026-11-27).** Sites partition into family and non-family. Family sites link
to each other *and* to the non-family (TELEMETRx) sites; non-family sites link only to non-family.
So the bar has two groups: "More from the family" (live `sites` in `family.json`) and "Greg's
other sites" (every live section in `../suite-nav/suite.json`, read at build time). TELEMETRx's own
chrome never lists family sites. Keystone reaches the bar through suite.json, not a hand entry.

| id | Carries the bar | Linked to | Note |
|---|---|---|---|
| foxy-females | yes | yes | `02-Maintain/foxy-females/docs/index.html` |
| trump-corpus | yes | yes | `02-Maintain/trump/site/_quarto.yml`, `include-in-header` |
| bristol | **no** | yes, marked "(sign-in)" | Fullscreen 3D world; a bar would interfere. Behind the shared family password. |
| dads80th | yes (top strip) | yes, marked "(sign-in)" | Cloudflare Pages `dads80th.pages.dev` behind the shared family password; source repo private. |
| family-tree | yes | yes, marked "(sign-in)" | Cloudflare Pages `family-tree-8fn.pages.dev` behind the shared family password; built by `01-Active-Projects/family-tree/site/build.py` |
| family-casino | yes | yes | GitHub Pages `gcicc.github.io/family-casino/` (public); built by `02-Maintain/family-casino/src/build.py` |
| breath-and-elements | yes | yes | `02-Maintain/breath-and-elements/index.html` |
| yoga | yes, with top strip | yes | `02-Maintain/yoga/yoga.qmd`, `include-in-header` |
| astrology | yes, with top strip | yes | `02-Maintain/astrology/styles/header.html` |
| where-math-goes | yes | yes | `04-Personal/Family/Richie/build.py` writes `site/index.html` |
| vesper-9000 | yes | yes | `04-Personal/Family/Jessie/vesper-9000/site/index.html` (hand-written, no build) |
| jersey-getaway | yes | yes | `src/jersey-getaway/index.html` (hand-written), copied to `docs/jersey-getaway/` by `build.py` |
| falling-notes | yes | yes | `01-Active-Projects/music-appreciation/falling-notes/build.py --public` writes `src/falling-notes/` (licks and generated arrangements only), copied to `docs/falling-notes/` by `build.py` |

## Add a site

1. Add an entry to `family.json` (`live: false` until its URL serves 200).
2. `python build.py`, then publish `docs/` to `gcicc/family`.
3. In the site's generator (never in generated output), before `</head>`:
   ```html
   <script src="https://gcicc.github.io/family/family-nav.js" data-site="<id>" defer></script>
   ```
   For a long page, add `data-top="1"` to also get a compact, collapsible strip at the top
   (yoga and astrology use it; their pages run 10,000 to 140,000 px on a phone).
4. Flip `live: true`, rebuild, publish. Every other site shows the new link on its next page
   load; none is rebuilt.

## What keeps this current

- `family.json` is the single list. A site going offline: set `live: false`, rebuild, publish.
- **dads80th:** render the book (`qrender.py 02-Maintain/dads80th`), then
  `python gated_deploy.py --project dads80th --dir ../../02-Maintain/dads80th/_book --gate password`.
- **Shared family password (2026-11-29):** Bristol and dads80th use one password, the Pages
  secret `FAMILY_PASSWORD` on each project, checked by `password_worker.js`. Runbook:
  `GATED-SITES.md`. AJ's Shell stays on the Access email allow-list.

## More from the author (`docs/more/`)

The one stable address for everything Greg makes for the family:
https://gcicc.github.io/family/more/. Printed cards and booklets carry a QR to this page
rather than to individual links, so a link that moves is fixed in `family.json`, never by
reprinting. Built from the `author` block in `family.json`: each item has `name`, `kind`,
`url`, `blurb` and `section` (`new` for this season, `also` for the rest). An item with an
empty `url` is held back until its link exists. Each season, re-sort the `section` values.
Never change the slug: it is printed on paper.

## Bristol residency brochure (`docs/bristol/`)

Public front door for the gated Bristol model: https://gcicc.github.io/family/bristol/.
Source in `src/bristol/` (page + screenshots); `build.py` copies it to `docs/bristol/` and fills
the Apply buttons with `bristol_preview.access_email` from `family.json` (CORTEX Gmail). No
address, no page. Approving an applicant: reply with `src/bristol/ACCESS-REPLY.md` (not copied
to docs), typing the family password into the reply by hand. The page names
no one and leaves out the unit number and the viewshed report.
