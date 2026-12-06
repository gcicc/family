"""Build the Family Shelf kit from family.json into docs/.

    python build.py            # validate family.json, write docs/
    python build.py --check    # validate only

docs/ is what the gcicc/family Pages repo serves: family-nav.js (registry inlined),
index.html (a plain list of the sites) and, if family.json has an "author" block,
docs/<slug>/index.html: the "More from the author" page, the one stable address every
card and booklet links to; it carries the Family Shelf bar. Items with an empty url are held back. If author.sections has a
"telemetrx" key, every live site in ../suite-nav/suite.json is added there as a tile.
If family.json has a "bristol_preview" block with an access_email, src/bristol/ (the public
"virtual multi-generational living" brochure for the gated Bristol model) is copied to
docs/bristol/ with that address filled into its Apply buttons.
src/jersey-getaway/ (a one-page game) is copied to docs/jersey-getaway/ as is.
"""

from __future__ import annotations

import argparse
import html
import json
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
REGISTRY = ROOT / "family.json"
SRC = ROOT / "src" / "family-nav.js"
DIST = ROOT / "docs"
SITE_KEYS = {"id", "name", "url", "purpose", "live", "gated"}
# TELEMETRx registry: its live sites are promoted on the author page, one tile each,
# under the section key "telemetrx" (heading set in family.json author.sections).
SUITE = ROOT.parent / "suite-nav" / "suite.json"


def suite_items() -> list[dict]:
    if not SUITE.exists():
        return []
    suite = json.loads(SUITE.read_text(encoding="utf-8"))
    return [
        {"name": s["name"], "kind": s["group"], "url": s["url"], "blurb": s["purpose"],
         "section": "telemetrx"}
        for s in suite["sections"] if s.get("live")
    ]


def validate(reg: dict) -> list[str]:
    errors = [
        f"missing top-level key: {k}"
        for k in ("network", "home", "sites")
        if k not in reg
    ]
    if errors:
        return errors
    seen: set[str] = set()
    for i, s in enumerate(reg["sites"]):
        label = s.get("id", f"sites[{i}]")
        missing = SITE_KEYS - s.keys()
        if missing:
            errors.append(f"{label}: missing {sorted(missing)}")
            continue
        if s["id"] in seen:
            errors.append(f"{label}: duplicate id")
        seen.add(s["id"])
        if not s["url"].startswith("https://"):
            errors.append(f"{label}: url must be https")
        for flag in ("live", "gated"):
            if not isinstance(s[flag], bool):
                errors.append(f"{label}: {flag} must be true or false")
    return errors


def build(reg: dict) -> None:
    DIST.mkdir(exist_ok=True)
    public = {
        "network": reg["network"],
        "sites": [
            {k: s[k] for k in ("id", "name", "url", "purpose", "live", "gated")}
            for s in reg["sites"]
        ],
        # Linking rule (Greg, 2026-11-27): family sites link to each other AND to the
        # non-family (TELEMETRx) sites; TELEMETRx sites link only among themselves.
        # So the family bar carries every live TELEMETRx site, read from suite.json.
        "nonfamily": [{"name": i["name"], "url": i["url"], "purpose": i["blurb"]}
                      for i in suite_items()],
    }
    js = SRC.read_text(encoding="utf-8").replace(
        "__REGISTRY__", json.dumps(public, ensure_ascii=False)
    )
    (DIST / "family-nav.js").write_text(js, encoding="utf-8")

    items = "\n".join(
        f'<li><a href="{html.escape(s["url"])}">{html.escape(s["name"])}</a> '
        f"<span>{html.escape(s['purpose'])}{' (family sign-in)' if s['gated'] else ''}</span></li>"
        for s in reg["sites"]
        if s["live"]
    )
    (DIST / "index.html").write_text(
        f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{html.escape(reg["network"])}</title>
<style>
body{{margin:0;padding:32px 16px;background:#1d1a16;color:#efe6d6;font:16px/1.6 system-ui,sans-serif}}
main{{max-width:640px;margin:0 auto}} h1{{color:#c9a24a;font-weight:600}}
a{{color:#efe6d6}} li{{margin:10px 0}} span{{display:block;font-size:14px;color:#b8ad99}}
</style></head>
<body><main><h1>{html.escape(reg["network"])}</h1><ul>
{items}
</ul></main></body></html>
""",
        encoding="utf-8",
    )


AUTHOR_CSS = """
:root{--bg:#1d1a16;--card:#2a2520;--ink:#efe6d6;--soft:#b8ad99;--gold:#c9a24a;--red:#b8462e}
*{box-sizing:border-box}
body{margin:0;padding:28px 16px 48px;background:var(--bg);color:var(--ink);
  font:16px/1.55 system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:560px;margin:0 auto}
h1{margin:0 0 4px;color:var(--gold);font:600 32px/1.15 Georgia,"Times New Roman",serif}
.bio{margin:14px 0 22px;padding:0 0 18px;border-bottom:1px solid #3a332b}
.bio p{margin:0 0 12px;font:17px/1.6 Georgia,"Times New Roman",serif}
.lede{margin:0 0 8px;color:var(--soft)}
h2{margin:28px 0 12px;font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:var(--soft);font-weight:600}
a.tile{display:block;margin:0 0 12px;padding:14px 16px;background:var(--card);border-radius:12px;
  border-left:4px solid var(--red);color:var(--ink);text-decoration:none}
a.tile:active,a.tile:hover{background:#342e27}
.top{display:flex;justify-content:space-between;align-items:baseline;gap:12px}
.name{font-weight:600;font-size:17px}
.kind{flex:none;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--gold)}
.blurb{display:block;margin-top:2px;font-size:14px;color:var(--soft)}
footer{margin-top:28px;font-size:13px;color:var(--soft)}
footer a{color:var(--soft)}
"""


def build_author(reg: dict, home: str) -> tuple[int, list[str]]:
    """Write docs/<slug>/index.html from reg["author"]; items without a url wait."""
    page = reg["author"]
    ready = [i for i in page["items"] if i["url"]]
    if "telemetrx" in page["sections"]:
        ready += suite_items()
    waiting = [i["name"] for i in page["items"] if not i["url"]]

    def tile(i: dict) -> str:
        return (
            f'<a class="tile" href="{html.escape(i["url"])}">'
            f'<span class="top"><span class="name">{html.escape(i["name"])}</span>'
            f'<span class="kind">{html.escape(i["kind"])}</span></span>'
            f'<span class="blurb">{html.escape(i["blurb"])}</span></a>'
        )

    blocks = []
    for key, heading in page["sections"].items():
        items = [tile(i) for i in ready if i["section"] == key]
        if items:
            blocks.append(f"<h2>{html.escape(heading)}</h2>\n" + "\n".join(items))
    # "bio" picks which of "bios" is shown; switch it in family.json, rebuild, publish
    bio = "".join(f"<p>{html.escape(t)}</p>" for t in page["bios"][page["bio"]])
    out = DIST / page["slug"]
    out.mkdir(exist_ok=True)
    (out / "index.html").write_text(
        f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{html.escape(page["title"])}</title>
<style>{AUTHOR_CSS}</style>
<script src="{html.escape(home.rstrip("/"))}/family-nav.js" data-site="{html.escape(page["slug"])}" defer></script></head>
<body><main>
<h1>{html.escape(page["title"])}</h1>
<section class="bio">{bio}</section>
<p class="lede">{html.escape(page["greeting"])}</p>
{chr(10).join(blocks)}
<footer>Part of the <a href="{html.escape(home)}">{html.escape(reg["network"])}</a>.</footer>
</main></body></html>
""",
        encoding="utf-8",
    )
    return len(ready), waiting


def build_bristol_preview(reg: dict) -> str:
    """Copy src/bristol/ to docs/bristol/, filling in the access email. Returns a status line."""
    email = reg.get("bristol_preview", {}).get("access_email", "")
    if not email:
        return "bristol preview held back: no bristol_preview.access_email in family.json"
    out = DIST / "bristol"
    if out.exists():
        shutil.rmtree(out)
    shutil.copytree(ROOT / "src" / "bristol", out, ignore=shutil.ignore_patterns("*.md"))
    page = out / "index.html"
    page.write_text(
        page.read_text(encoding="utf-8").replace("__ACCESS_EMAIL__", email), encoding="utf-8"
    )
    return "wrote docs/bristol/ - access requests go to the configured address"


def main() -> int:
    ap = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    ap.add_argument("--check", action="store_true", help="validate only")
    args = ap.parse_args()
    reg = json.loads(REGISTRY.read_text(encoding="utf-8"))
    errors = validate(reg)
    if errors:
        print("family.json is invalid:\n  " + "\n  ".join(errors), file=sys.stderr)
        return 1
    if not args.check:
        build(reg)
        live = sum(s["live"] for s in reg["sites"])
        print(f"wrote docs/ - {len(reg['sites'])} sites ({live} live)")
        if "author" in reg:
            n, waiting = build_author(reg, reg["home"])
            print(f"wrote docs/{reg['author']['slug']}/ - {n} links")
            for name in waiting:
                print(f"  waiting for a url: {name}")
        print(build_bristol_preview(reg))
        shutil.copytree(ROOT / "src" / "jersey-getaway", DIST / "jersey-getaway", dirs_exist_ok=True)
        print("wrote docs/jersey-getaway/")
    return 0


if __name__ == "__main__":
    sys.exit(main())
