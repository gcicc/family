/* Family Shelf: a bar at the foot of each family site linking to the others.
 * Built by ../build.py, which replaces {"network": "Family Shelf", "sites": [{"id": "dads80th", "name": "This Is Your Life, Vic", "url": "https://dads80th.pages.dev/", "purpose": "Dad's 80th birthday biography", "live": true, "gated": true}, {"id": "family-tree", "name": "Our Family", "url": "https://family-tree-8fn.pages.dev/", "purpose": "Pick your name and see how everyone in the family is related to you", "live": true, "gated": true}, {"id": "family-casino", "name": "The Grand: A Multi-Generational Family Guide", "url": "https://gcicc.github.io/family-casino/", "purpose": "Senior deals, home help, scam warnings, Adulting 101, and a play-money casino", "live": true, "gated": false}, {"id": "foxy-females", "name": "Uncle Frankie's FOXy Females", "url": "https://gcicc.github.io/foxy-females/", "purpose": "Trading-card fan site for Uncle Frankie", "live": true, "gated": false}, {"id": "trump-corpus", "name": "Trump: In His Own Words", "url": "https://gcicc.github.io/trump-corpus/", "purpose": "Archive of public messaging, for family reading", "live": true, "gated": false}, {"id": "breath-and-elements", "name": "Breath and Elements", "url": "https://gcicc.github.io/breath-and-elements/", "purpose": "Breath, the four elements and the roots of yoga, one card at a time", "live": true, "gated": false}, {"id": "yoga", "name": "Yoga, Sourced", "url": "https://gcicc.github.io/yoga/", "purpose": "Which yoga ideas are old, which are recent, and where each one first appears", "live": true, "gated": false}, {"id": "astrology", "name": "Astrology, Sourced", "url": "https://gcicc.github.io/astrology/", "purpose": "Run a chart, and see where the element-tally doctrine first appears in print", "live": true, "gated": false}, {"id": "bristol", "name": "Bristol", "url": "https://bristol-family.pages.dev/", "purpose": "3D model of Bristol, PA", "live": true, "gated": true}, {"id": "where-math-goes", "name": "Where Math Goes", "url": "https://gcicc.github.io/where-math-goes/", "purpose": "Where math can take you: jobs, courses, schools and scholarships", "live": true, "gated": false}, {"id": "vesper-9000", "name": "Vesper-9000", "url": "https://gcicc.github.io/vesper-9000/", "purpose": "Uncle Greg's parody gothic wedding planner, now with superintelligence", "live": true, "gated": false}, {"id": "jersey-getaway", "name": "Tweeter and the Monkey Man", "url": "https://gcicc.github.io/family/jersey-getaway/", "purpose": "A one-player Jersey getaway game, after the Traveling Wilburys song", "live": true, "gated": false}, {"id": "falling-notes", "name": "Falling Notes piano", "url": "https://gcicc.github.io/family/falling-notes/", "purpose": "Falling-notes piano practice: runs, rock licks and smooth-jazz grooves with chords", "live": false, "gated": false}], "nonfamily": [{"name": "GRUDGE", "url": "https://gcicc.github.io/GRUDGE/", "purpose": "The tabloid desk: drama-scored headlines, Drudge style."}, {"name": "Wire", "url": "https://gcicc.github.io/newsscraper/", "purpose": "Everything on Drudge, Fox and the financial wires, plus headlines by category. No ads."}, {"name": "Hangar", "url": "https://gcicc.github.io/hangar/", "purpose": "SpaceX and Tesla: stated targets against the launch and production record."}, {"name": "Overhang", "url": "https://gcicc.github.io/overhang/", "purpose": "AI: what has been claimed against what has been measured."}, {"name": "Uplift", "url": "https://gcicc.github.io/uplift/", "purpose": "Human enhancement and longevity, through registered clinical trials."}, {"name": "ClinTrialist", "url": "https://clintrialist.github.io/clintrialist-report/", "purpose": "Daily pharma and biostatistics aggregator."}, {"name": "Telemetry", "url": "https://gcicc.github.io/telemetry/", "purpose": "Market console: technicals, measured sentiment and rule-based teaching cards."}, {"name": "HEADROOM", "url": "https://gcicc.github.io/headroom/", "purpose": "Open models: where the field is heading, and what runs on an 8 GB laptop GPU."}, {"name": "Bible Study", "url": "https://gcicc.github.io/bible-study/", "purpose": "Scripture as a network: citations, people, themes and genealogies across fourteen panels."}, {"name": "World History", "url": "https://gcicc.github.io/world-history/", "purpose": "Who and where across history, with the spread of mathematics and statistics."}, {"name": "Claude Trends", "url": "https://gcicc.github.io/claude-trends/", "purpose": "What is new in how people use Claude, sweep by sweep."}, {"name": "Teleprompter", "url": "https://gcicc.github.io/pga-teleprompter/", "purpose": "Chord sheets and lyrics for 1,215 songs, on stage."}, {"name": "Keystone", "url": "https://gcicc.github.io/keystone-apps/", "purpose": "The small-apps shelf: timers, simulations and trainers."}]} with family.json.
 * Usage: <script src="https://gcicc.github.io/family/family-nav.js" data-site="<id>" defer></script>
 * Optional data-top="1" also puts a compact, collapsible strip at the top of the page, for
 * long pages where the foot bar is out of reach (yoga, astrology).
 * Rendered in a shadow root so it never touches the host page's styles. */
(function () {
  "use strict";
  var REG = {"network": "Family Shelf", "sites": [{"id": "dads80th", "name": "This Is Your Life, Vic", "url": "https://dads80th.pages.dev/", "purpose": "Dad's 80th birthday biography", "live": true, "gated": true}, {"id": "family-tree", "name": "Our Family", "url": "https://family-tree-8fn.pages.dev/", "purpose": "Pick your name and see how everyone in the family is related to you", "live": true, "gated": true}, {"id": "family-casino", "name": "The Grand: A Multi-Generational Family Guide", "url": "https://gcicc.github.io/family-casino/", "purpose": "Senior deals, home help, scam warnings, Adulting 101, and a play-money casino", "live": true, "gated": false}, {"id": "foxy-females", "name": "Uncle Frankie's FOXy Females", "url": "https://gcicc.github.io/foxy-females/", "purpose": "Trading-card fan site for Uncle Frankie", "live": true, "gated": false}, {"id": "trump-corpus", "name": "Trump: In His Own Words", "url": "https://gcicc.github.io/trump-corpus/", "purpose": "Archive of public messaging, for family reading", "live": true, "gated": false}, {"id": "breath-and-elements", "name": "Breath and Elements", "url": "https://gcicc.github.io/breath-and-elements/", "purpose": "Breath, the four elements and the roots of yoga, one card at a time", "live": true, "gated": false}, {"id": "yoga", "name": "Yoga, Sourced", "url": "https://gcicc.github.io/yoga/", "purpose": "Which yoga ideas are old, which are recent, and where each one first appears", "live": true, "gated": false}, {"id": "astrology", "name": "Astrology, Sourced", "url": "https://gcicc.github.io/astrology/", "purpose": "Run a chart, and see where the element-tally doctrine first appears in print", "live": true, "gated": false}, {"id": "bristol", "name": "Bristol", "url": "https://bristol-family.pages.dev/", "purpose": "3D model of Bristol, PA", "live": true, "gated": true}, {"id": "where-math-goes", "name": "Where Math Goes", "url": "https://gcicc.github.io/where-math-goes/", "purpose": "Where math can take you: jobs, courses, schools and scholarships", "live": true, "gated": false}, {"id": "vesper-9000", "name": "Vesper-9000", "url": "https://gcicc.github.io/vesper-9000/", "purpose": "Uncle Greg's parody gothic wedding planner, now with superintelligence", "live": true, "gated": false}, {"id": "jersey-getaway", "name": "Tweeter and the Monkey Man", "url": "https://gcicc.github.io/family/jersey-getaway/", "purpose": "A one-player Jersey getaway game, after the Traveling Wilburys song", "live": true, "gated": false}, {"id": "falling-notes", "name": "Falling Notes piano", "url": "https://gcicc.github.io/family/falling-notes/", "purpose": "Falling-notes piano practice: runs, rock licks and smooth-jazz grooves with chords", "live": false, "gated": false}], "nonfamily": [{"name": "GRUDGE", "url": "https://gcicc.github.io/GRUDGE/", "purpose": "The tabloid desk: drama-scored headlines, Drudge style."}, {"name": "Wire", "url": "https://gcicc.github.io/newsscraper/", "purpose": "Everything on Drudge, Fox and the financial wires, plus headlines by category. No ads."}, {"name": "Hangar", "url": "https://gcicc.github.io/hangar/", "purpose": "SpaceX and Tesla: stated targets against the launch and production record."}, {"name": "Overhang", "url": "https://gcicc.github.io/overhang/", "purpose": "AI: what has been claimed against what has been measured."}, {"name": "Uplift", "url": "https://gcicc.github.io/uplift/", "purpose": "Human enhancement and longevity, through registered clinical trials."}, {"name": "ClinTrialist", "url": "https://clintrialist.github.io/clintrialist-report/", "purpose": "Daily pharma and biostatistics aggregator."}, {"name": "Telemetry", "url": "https://gcicc.github.io/telemetry/", "purpose": "Market console: technicals, measured sentiment and rule-based teaching cards."}, {"name": "HEADROOM", "url": "https://gcicc.github.io/headroom/", "purpose": "Open models: where the field is heading, and what runs on an 8 GB laptop GPU."}, {"name": "Bible Study", "url": "https://gcicc.github.io/bible-study/", "purpose": "Scripture as a network: citations, people, themes and genealogies across fourteen panels."}, {"name": "World History", "url": "https://gcicc.github.io/world-history/", "purpose": "Who and where across history, with the spread of mathematics and statistics."}, {"name": "Claude Trends", "url": "https://gcicc.github.io/claude-trends/", "purpose": "What is new in how people use Claude, sweep by sweep."}, {"name": "Teleprompter", "url": "https://gcicc.github.io/pga-teleprompter/", "purpose": "Chord sheets and lyrics for 1,215 songs, on stage."}, {"name": "Keystone", "url": "https://gcicc.github.io/keystone-apps/", "purpose": "The small-apps shelf: timers, simulations and trainers."}]};
  var me = document.currentScript && document.currentScript.dataset.site;
  var wantTop = document.currentScript && document.currentScript.dataset.top === "1";

  function render() {
    if (document.getElementById("family-shelf")) return;
    var others = REG.sites.filter(function (s) { return s.live && s.id !== me; });
    if (!others.length) return;

    var host = document.createElement("div");
    host.id = "family-shelf";
    var root = host.attachShadow ? host.attachShadow({ mode: "open" }) : host;

    var css =
      ":host{all:initial;display:block}" +
      "nav{box-sizing:border-box;width:100%;padding:14px 16px;background:#1d1a16;color:#efe6d6;" +
      "font:14px/1.5 system-ui,-apple-system,'Segoe UI',sans-serif;text-align:center;border-top:3px solid #c9a24a}" +
      ".lbl{display:block;font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#c9a24a;margin-bottom:6px}" +
      "ul{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;justify-content:center;gap:6px 18px}" +
      "a{color:#efe6d6;text-decoration:none;border-bottom:1px solid rgba(239,230,214,.35)}" +
      "a:hover,a:focus-visible{color:#fff;border-bottom-color:#c9a24a;outline:none}" +
      ".lock{font-size:11px;color:#b8ad99;margin-left:4px}" +
      ".lbl2{margin-top:12px}";

    root.innerHTML = '<style>' + css + '</style><nav aria-label="' + esc(REG.network) + '">' +
      '<span class="lbl">More from the family</span>' + links(others) + nonFamily() + '</nav>';
    document.body.appendChild(host);
    if (wantTop) renderTop(others, css);
  }

  function links(items) {
    var html = '<ul>';
    items.forEach(function (s) {
      html += '<li><a href="' + esc(s.url) + '" title="' + esc(s.purpose) + '">' + esc(s.name) + '</a>' +
        (s.gated ? '<span class="lock" title="Family sign-in required">(sign-in)</span>' : '') + '</li>';
    });
    return html + '</ul>';
  }

  // Family sites also link to the non-family (TELEMETRx) sites; never the reverse.
  function nonFamily() {
    var nf = REG.nonfamily || [];
    return nf.length ? '<span class="lbl lbl2">Greg’s other sites</span>' + links(nf) : '';
  }

  // Compact strip at the top: one line, the same links behind a tap.
  function renderTop(others, baseCss) {
    if (document.getElementById("family-shelf-top")) return;
    var host = document.createElement("div");
    host.id = "family-shelf-top";
    var root = host.attachShadow ? host.attachShadow({ mode: "open" }) : host;
    var css = baseCss +
      "details{box-sizing:border-box;width:100%;padding:6px 16px;background:#1d1a16;color:#efe6d6;" +
      "font:14px/1.5 system-ui,-apple-system,'Segoe UI',sans-serif;border-bottom:1px solid rgba(201,162,74,.55)}" +
      "summary{cursor:pointer;list-style:none;min-height:32px;display:flex;align-items:center;" +
      "font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#c9a24a}" +
      "summary::-webkit-details-marker{display:none}" +
      "summary::after{content:'\\25BE';margin-left:6px}" +
      "details[open] summary::after{content:'\\25B4'}" +
      "details ul{justify-content:flex-start;padding:4px 0 8px}" +
      "details .lbl2{margin-top:6px}";
    root.innerHTML = '<style>' + css + '</style><details><summary>More from the family</summary>' +
      links(others) + nonFamily() + '</details>';
    document.body.insertBefore(host, document.body.firstChild);
  }

  function esc(t) {
    return String(t).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", render);
  else render();
})();
