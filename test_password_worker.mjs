// test_password_worker.mjs -- unit test for password_worker.js, no network, no wrangler.
//   node test_password_worker.mjs
// Uses a throwaway test password; the real one lives only in the Pages secret.
import worker from "./password_worker.js";

const PW = "test-only-pw";
const env = { FAMILY_PASSWORD: PW, ASSETS: { fetch: async (r) => new Response("ASSET " + new URL(r.url).pathname) } };
const B = "https://example.pages.dev";
let fails = 0;
const check = (name, ok, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  (" + detail + ")" : ""}`);
  if (!ok) fails++;
};
const get = (path, cookie) => worker.fetch(new Request(B + path, { headers: cookie ? { Cookie: cookie } : {} }), env);
const post = (fields) =>
  worker.fetch(new Request(B + "/__family_auth", { method: "POST", body: new URLSearchParams(fields) }), env);

for (const p of ["/", "/index.html", "/bristol-model/export/index.html", "/bristol-drive/assets/avatars/aunt.glb", "/_worker.js"]) {
  const r = await get(p);
  check(`anonymous ${p} -> password page`, r.status === 401 && r.headers.get("X-Family-Gate") === "password", String(r.status));
}
let r = await post({ password: "nope", next: "/" });
check("wrong password -> 401, no cookie", r.status === 401 && !r.headers.get("Set-Cookie"));
check("wrong password -> says so", (await r.text()).includes("not the password"));

r = await post({ password: PW, next: "/bristol-model/export/index.html?view=0" });
const cookie = (r.headers.get("Set-Cookie") || "").split(";")[0];
check("right password -> 303 to next", r.status === 303 && r.headers.get("Location") === "/bristol-model/export/index.html?view=0", r.headers.get("Location"));
check("cookie is HttpOnly; Secure; 30 days", /HttpOnly/.test(r.headers.get("Set-Cookie")) && /Secure/.test(r.headers.get("Set-Cookie")) && /Max-Age=2592000/.test(r.headers.get("Set-Cookie")));
check("cookie does not contain the password", !cookie.includes(PW));

r = await get("/bristol-drive/assets/avatars/aunt.glb", cookie);
check("with cookie -> asset served", r.status === 200 && (await r.text()) === "ASSET /bristol-drive/assets/avatars/aunt.glb");
r = await get("/bristol-drive/assets/avatars/aunt.glb", "family_gate=deadbeef");
check("forged cookie -> password page", r.status === 401);

for (const bad of ["//evil.example", "https://evil.example", "evil"]) {
  r = await post({ password: PW, next: bad });
  check(`next=${bad} -> redirect stays on site`, r.headers.get("Location") === "/", r.headers.get("Location"));
}
r = await get('/"><script>x</script>');
check("next is escaped in the page", !(await r.text()).includes("<script>x"));

r = await worker.fetch(new Request(B + "/"), { ASSETS: env.ASSETS });
check("no secret configured -> 503, fails closed", r.status === 503);

console.log(fails ? `${fails} FAILED` : "all passed");
process.exit(fails ? 1 : 0);
