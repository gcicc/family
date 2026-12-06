"""gated_deploy.py -- publish a static folder to Cloudflare Pages, FAMILY ONLY (behind Cloudflare Access).

A pages.dev address is public by default. This script REFUSES to upload unless the live hostname
already answers an anonymous request with a redirect to the Cloudflare Access login. There is no
flag to skip that check. After upload it checks the per-deployment URL (<hash>.<project>.pages.dev)
is gated too.

Generalised 2026-11-29 from 02-Areas/bristol/bristol-drive/scripts/deploy.py for the per-child
hubs (AJ's Shell; Ellie's next). Runbook: GATED-SITES.md beside this file.

    python gated_deploy.py --project aj-shell --dir ../../04-Personal/Family/AJ/aj-hub/site --build
    python gated_deploy.py --project aj-shell --dir ../../04-Personal/Family/AJ/aj-hub/site

The folder can be the same one published as a claude.ai artifact: any .html file that has no
<!doctype> (artifact pages are written without a skeleton) gets a minimal one here.
"""

from __future__ import annotations

import argparse
import re
import shutil
import subprocess
import sys
import tempfile
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

MAX_FILE = 25 * 1024 * 1024      # Cloudflare Pages free tier, as of 2026-09 (verify before relying)
MAX_FILES = 20000
UA = "family-gated-deploy-check/1.0"   # Cloudflare 403s the default Python-urllib UA before Access runs

SKELETON_HEAD = ('<!doctype html><html lang="en"><head><meta charset="utf-8">'
                 '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">'
                 '<style>:root{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}'
                 'body{margin:0}img{max-width:100%}[hidden]{display:none!important}</style></head><body>')


WORKER = Path(__file__).resolve().parent / "password_worker.js"


def build(src: Path, project: str, password: bool = False) -> Path:
    dist = Path(tempfile.gettempdir()) / f"{project}-dist"   # outside Dropbox: no sync locks
    if dist.exists():
        shutil.rmtree(dist)
    shutil.copytree(src, dist, ignore=shutil.ignore_patterns("Thumbs.db", ".DS_Store", "*.tmp", "desktop.ini"))
    wrapped = 0
    for p in dist.rglob("*.html"):
        t = p.read_text(encoding="utf-8")
        if not re.match(r"\s*<!doctype", t, flags=re.I):
            p.write_text(SKELETON_HEAD + t + "</body></html>", encoding="utf-8")
            wrapped += 1
    if password:
        if not WORKER.is_file():
            sys.exit(f"refusing: the password gate {WORKER} is missing")
        shutil.copyfile(WORKER, dist / "_worker.js")   # Pages runs it before every request
    files = [p for p in dist.rglob("*") if p.is_file()]
    big = [(p, p.stat().st_size) for p in files if p.stat().st_size > MAX_FILE]
    total = sum(p.stat().st_size for p in files)
    print(f"built {dist}: {len(files)} files, {total / 1e6:.1f} MB, largest "
          f"{max(p.stat().st_size for p in files) / 1e6:.1f} MB; {wrapped} page(s) given a doctype skeleton")
    if big or len(files) > MAX_FILES:
        for p, s in big:
            print(f"  TOO BIG for Pages: {p.relative_to(dist)} {s / 1e6:.1f} MB")
        sys.exit("refusing: over the Cloudflare Pages limits")
    return dist


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a, **k):
        return None


def gated(host: str, path: str = "", password: bool = False) -> bool:
    """True only if an anonymous request is bounced to Cloudflare Access, or, with password=True,
    gets the family password page (401 with X-Family-Gate: password)."""
    op = urllib.request.build_opener(_NoRedirect)
    url = f"https://{host}/{urllib.parse.quote(path)}"
    try:
        r = op.open(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=20)
        print(f"  {url} answered {r.status} to an anonymous request -- NOT gated")
        return False
    except urllib.error.HTTPError as e:
        loc = e.headers.get("Location", "")
        if password and e.code == 401 and e.headers.get("X-Family-Gate") == "password":
            print(f"  {url} shows the family password page -- gated")
            return True
        if e.code in (301, 302, 303, 307, 308) and "cloudflareaccess.com" in loc:
            print(f"  {host} redirects to Access ({loc.split('/')[2]}) -- gated")
            return True
        print(f"  {host} answered {e.code} {loc[:80]} -- NOT gated")
        return False
    except OSError as e:
        print(f"  {host} unreachable ({e}) -- cannot confirm the gate")
        return False


def secret_set(project: str) -> bool:
    """True if the Pages project lists the FAMILY_PASSWORD secret (names only; values never shown)."""
    r = subprocess.run(["npx", "wrangler", "pages", "secret", "list", "--project-name", project],
                       capture_output=True, text=True, encoding="utf-8", errors="replace",
                       shell=(sys.platform == "win32"), cwd=tempfile.mkdtemp())
    return "FAMILY_PASSWORD" in r.stdout


def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")   # wrangler prints emoji
    ap = argparse.ArgumentParser()
    ap.add_argument("--project", required=True, help="Cloudflare Pages project name (host = <project>.pages.dev)")
    ap.add_argument("--dir", required=True, type=Path, help="static folder to publish")
    ap.add_argument("--build", action="store_true", help="build and check limits only (no network)")
    ap.add_argument("--host", help="the project's pages.dev host when Cloudflare added a suffix "
                    "(e.g. family-tree-8fn.pages.dev); default <project>.pages.dev")
    ap.add_argument("--gate", choices=("access", "password"), default="access",
                    help="access: email allow-list (default); password: the shared family password")
    a = ap.parse_args()
    host = a.host or f"{a.project}.pages.dev"
    pw = a.gate == "password"
    dist = build(a.dir.resolve(), a.project, password=pw)
    if a.build:
        return
    files = sorted(p.relative_to(dist).as_posix() for p in dist.rglob("*") if p.is_file()
                   and p.name not in ("index.html", "_worker.js"))
    deep = files[0] if files else ""
    if pw:
        print(f"checking the FAMILY_PASSWORD secret on {a.project} ...")
        if not secret_set(a.project):
            sys.exit("refusing to upload: set the secret first: npx wrangler pages secret put "
                     f"FAMILY_PASSWORD --project-name {a.project}")
    else:
        print(f"checking the family gate on {host} ...")
        if not gated(host):
            sys.exit("refusing to upload: put Cloudflare Access on this hostname first (GATED-SITES.md, step 3)")
    r = subprocess.run(["npx", "wrangler", "pages", "deploy", str(dist), "--project-name", a.project,
                        "--branch", "main", "--commit-dirty=true"], capture_output=True, text=True,
                       encoding="utf-8", errors="replace", shell=(sys.platform == "win32"))
    print(r.stdout[-1500:], r.stderr[-800:])
    if r.returncode:
        sys.exit("wrangler pages deploy failed")
    hosts = sorted(set(re.findall(r"https://([a-z0-9-]+\." + re.escape(host) + r")", r.stdout)))
    for h in hosts + ([host] if pw else []):
        if not (gated(h, password=pw) and gated(h, deep, password=pw)):
            sys.exit(f"WARNING: deployment URL {h} is NOT gated -- add *.{host} to the Access app now, "
                     "or delete the deployment in the dashboard")
    print(f"deployed. Family link: https://{host}/")


if __name__ == "__main__":
    main()
