import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { accessToken, refreshToken, setSession, clearSession } from "./_lib.js";

const { habiStorageKey, habiMigrateStore } = createRequire(import.meta.url)("../js/migrate-storage.js");
const req = (cookie) => ({ headers: { get: (h) => (h === "cookie" ? cookie : null) } });

test("session cookies prefer habi and still accept civi", () => {
  assert.equal(accessToken(req("civi_at=old-access")), "old-access");
  assert.equal(refreshToken(req("civi_rt=old-refresh")), "old-refresh");
  assert.equal(accessToken(req("habi_at=new-access; civi_at=old-access")), "new-access");
  assert.equal(refreshToken(req("civi_rt=old; habi_rt=new-refresh")), "new-refresh");
  assert.equal(accessToken(req("")), "");
  assert.equal(refreshToken(req(null)), "");
});

test("new sessions write habi cookies and expire civi cookies", () => {
  const issued = setSession({ access_token: "a", refresh_token: "r", expires_in: 10 });
  assert.ok(issued.some((c) => c.startsWith("habi_at=") && c.includes("Max-Age=10")));
  assert.ok(issued.some((c) => c.startsWith("habi_rt=") && c.includes("Path=/api/auth")));
  assert.ok(issued.some((c) => c.startsWith("civi_at=;") && c.includes("Max-Age=0")));
  assert.ok(issued.some((c) => c.startsWith("civi_rt=;") && c.includes("Max-Age=0")));
  const cleared = clearSession();
  for (const name of ["habi_at", "habi_rt", "civi_at", "civi_rt"]) {
    assert.ok(cleared.some((c) => c.startsWith(name + "=;") && c.includes("Max-Age=0")));
  }
});

test("storage key migration copies civi keys and skips unrelated words", () => {
  assert.equal(habiStorageKey("civi.favs"), "habi.favs");
  assert.equal(habiStorageKey("civi.demo.user"), "habi.demo.user");
  assert.equal(habiStorageKey("civi.badge.course.earn"), "habi.badge.course.earn");
  assert.equal(habiStorageKey("civic"), null);
  assert.equal(habiStorageKey("civil"), null);
  assert.equal(habiStorageKey("fg.loc"), null);
  const data = { "civi.favs": "[1]", "civi.lang": "tl", "habi.lang": "en", other: "x" };
  const store = {
    getItem: (k) => (Object.prototype.hasOwnProperty.call(data, k) ? data[k] : null),
    setItem: (k, v) => { data[k] = v; },
    key: (i) => Object.keys(data)[i] ?? null,
    get length() { return Object.keys(data).length; },
  };
  habiMigrateStore(store);
  assert.equal(data["habi.favs"], "[1]");
  assert.equal(data["habi.lang"], "en");
  assert.equal(data["civi.favs"], "[1]");
  assert.equal(data.other, "x");
});
