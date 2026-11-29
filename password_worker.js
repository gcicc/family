// password_worker.js -- one shared family password in front of a Cloudflare Pages site.
//
// Deployed as _worker.js at the root of the uploaded folder (Pages "advanced mode"), so it runs
// before EVERY request, static assets included (3D models, photos), not only HTML pages.
// The password is never in this file or in git: it is the Pages secret FAMILY_PASSWORD, set by
// Greg with `npx wrangler pages secret put FAMILY_PASSWORD --project-name <project>`.
//
// Fails closed: no secret configured -> 503 for everything.
// The cookie holds SHA-256(password + salt), not the password; changing the password logs
// everyone out. Every gated response carries `X-Family-Gate: password` so the deploy scripts
// can confirm the gate from outside. Runbook: GATED-SITES.md beside this file.

const COOKIE = "family_gate";
const SALT = ":family-shelf-v1";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days
const AUTH_PATH = "/__family_auth";

async function token(pw) {
  const data = new TextEncoder().encode(pw + SALT);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function readCookie(request, name) {
  const header = request.headers.get("Cookie") || "";
  for (const part of header.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return v.join("=");
  }
  return null;
}

function safeNext(next) {
  // only same-site paths, never an absolute URL
  return typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

function esc(s) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

function loginPage(next, wrong) {
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Family only</title>
<style>
  :root { --bg:#f7f4ee; --fg:#222; --muted:#666; --accent:#2f5d8a; --err:#a33; }
  @media (prefers-color-scheme: dark) { :root { --bg:#1b1b1d; --fg:#eee; --muted:#aaa; --accent:#7fb0e0; --err:#e88; } }
  body { margin:0; min-height:100vh; display:flex; align-items:center; justify-content:center;
         background:var(--bg); color:var(--fg); font:20px/1.4 Georgia, serif; padding:16px; box-sizing:border-box; }
  form { width:100%; max-width:420px; text-align:center; }
  h1 { font-size:30px; margin:0 0 8px; }
  p { color:var(--muted); margin:0 0 24px; }
  input { width:100%; box-sizing:border-box; font-size:24px; padding:14px; border:2px solid var(--muted);
          border-radius:10px; background:transparent; color:var(--fg); }
  button { margin-top:16px; width:100%; font-size:24px; padding:14px; border:0; border-radius:10px;
           background:var(--accent); color:#fff; cursor:pointer; }
  .err { color:var(--err); margin:0 0 16px; }
</style></head><body>
<form method="post" action="${AUTH_PATH}">
  <h1>Family only</h1>
  <p>Type the family password. This device will remember it for 30 days.</p>
  ${wrong ? '<p class="err">That is not the password. Try again.</p>' : ""}
  <input type="password" name="password" autocomplete="current-password" autofocus required aria-label="Family password">
  <input type="hidden" name="next" value="${esc(next)}">
  <button type="submit">Come in</button>
</form></body></html>`;
  return new Response(html, {
    status: 401,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow",
      "X-Family-Gate": "password",
    },
  });
}

export default {
  async fetch(request, env) {
    const secret = env.FAMILY_PASSWORD;
    if (!secret) {
      return new Response("Site gate is not configured.", {
        status: 503,
        headers: { "Cache-Control": "no-store", "X-Family-Gate": "unconfigured" },
      });
    }
    const url = new URL(request.url);
    const good = await token(secret);

    if (url.pathname === AUTH_PATH && request.method === "POST") {
      const form = await request.formData();
      const next = safeNext(form.get("next"));
      if ((await token(String(form.get("password") || ""))) === good) {
        return new Response(null, {
          status: 303,
          headers: {
            Location: next,
            "Cache-Control": "no-store",
            "Set-Cookie": `${COOKIE}=${good}; Path=/; Max-Age=${MAX_AGE}; HttpOnly; Secure; SameSite=Lax`,
          },
        });
      }
      return loginPage(next, true);
    }

    if (readCookie(request, COOKIE) === good) {
      return env.ASSETS.fetch(request);
    }
    return loginPage(url.pathname + url.search, false);
  },
};
