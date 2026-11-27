/* Family Shelf: a bar at the foot of each family site linking to the others.
 * Built by ../build.py, which replaces __REGISTRY__ with family.json.
 * Usage: <script src="https://gcicc.github.io/family/family-nav.js" data-site="<id>" defer></script>
 * Optional data-top="1" also puts a compact, collapsible strip at the top of the page, for
 * long pages where the foot bar is out of reach (yoga, astrology).
 * Rendered in a shadow root so it never touches the host page's styles. */
(function () {
  "use strict";
  var REG = __REGISTRY__;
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
