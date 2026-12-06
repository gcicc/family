# Gated family sites (Cloudflare Pages + Access)

These are for pages that must stay family-only: per-child hubs with family photos and copyrighted
study material, and Bristol. A gated site is reachable only after an emailed one-time PIN for an
address on its allow-list. It is never published on GitHub Pages or any open URL.

Tool: `gated_deploy.py`, beside this file. It refuses to upload until the hostname is gated.
**The order is what matters: project, then gate, then deploy.**

| Site | Project | Source folder | Allow-list |
|---|---|---|---|
| Bristol | `bristol-family` | `02-Areas/bristol/bristol-drive` (its own `scripts/deploy.py`) | Shared family password since 2026-11-29 |
| AJ's Shell | `aj-shell` | `04-Personal/Family/AJ/aj-hub/site` (built by `aj-hub/build.py`) | Greg + AJ (AJ's address as on the Bristol policy; same team login, so one PIN flow for both sites) |
| Ellie's Studio | `ellie-studio` | `04-Personal/Family/Ellie/ellie-hub/site` (built by `ellie-hub/build.py`) | Greg + Ellie (policy "Ellie", 2026-11-29) |

## Two kinds of gate

| Gate | Sites | Who gets in | Tool |
|---|---|---|---|
| **Shared family password** (2026-11-29) | Bristol (`bristol-family`), dads80th (`dads80th`), Our Family tree (`family-tree`, host `family-tree-8fn.pages.dev`, 2026-12-05) | Anyone given the one family password | `password_worker.js` shipped as `_worker.js`; `gated_deploy.py --gate password` (Bristol: its own `scripts/deploy.py`) |
| **Access email allow-list** | AJ's Shell, Ellie's hub | Named addresses, emailed one-time PIN | Steps below; `gated_deploy.py` default |

Password sites: create the project (step 2 below, same trap), then Greg sets the secret in his
own terminal, never in chat or a file:
`npx wrangler pages secret put FAMILY_PASSWORD --project-name <project>`. The deploy refuses
without the secret, then checks `/` and a deep file as a stranger on the site and the
per-deployment URL. The worker fails closed (503) if the secret is missing. Changing the
password: re-run `secret put` on **both** projects (one password, Greg's call), which logs
everyone out. Unit test: `node test_password_worker.mjs`.

Switching a site from Access to the password: deploy with the worker while Access still stands,
delete the Access app, verify as a stranger, then delete every older deployment: they were built
without the worker and are open once nothing else covers their URLs.

## New gated site, once

1. **Log in.** `npx wrangler login` (interactive: Greg runs it as `! npx wrangler login`). Tokens expire; repeat when `npx wrangler whoami` says not logged in.
2. **Empty Pages project, from an EMPTY folder, with `--force`:**
   ```
   mkdir "$TEMP/empty-pages-create" && cd "$TEMP/empty-pages-create"
   npx wrangler pages project create <project> --production-branch main --force
   ```
   Without `--force`, wrangler (4.139 through at least 4.169) hands `project create` to Workers, which **deploys whatever directory it detects, publicly and ungated**, to `<project>.<account>.workers.dev`. Bristol escaped because that deploy failed. On 2026-11-29 it did not: run from `%TEMP%`, it found the `aj-shell` trial build and served it publicly for about 1-2 minutes. It was removed with `npx wrangler delete aj-shell`, and both the root and a deep link returned 404 afterwards.

   So: use an empty folder, pass `--force` (this one time only), and never stage a build in the folder you run it from. Afterwards, `npx wrangler pages project list` should show the project and the host should serve nothing (a 522 is normal).
3. **Gate.** In the Cloudflare dashboard:
   - Zero Trust -> Access controls -> Applications -> Create new application -> **Self-hosted**.
   - Public hostname: blank subdomain, domain `<project>.pages.dev`. Add a second hostname `*.<project>.pages.dev` so per-deployment URLs are covered too.
   - Policy: Allow, Include -> Emails, with the allow-list above.
   - The team domain is `withered-haze-60c2.cloudflareaccess.com`. Changes propagate in about a minute.
4. **Deploy.** `python gated_deploy.py --project <project> --dir <site folder>` (add `--host <name>-xxx.pages.dev` if Cloudflare suffixed the name, as it did for `family-tree`). It checks the gate, uploads, then checks the per-deployment URL is gated.
5. Open the link in a private window. Expect the Cloudflare login page, not the site.
6. Add the site to `family.json` with `"gated": true`, so the family bar marks it "(sign-in)".

## Every time after

Rebuild the site folder, then re-run step 4. Adding or removing a person is a policy edit in the dashboard; no redeploy is needed.

Free tier as of 2026-09 (verify before relying): 25 MiB per file, 20,000 files, 50 Access users.
