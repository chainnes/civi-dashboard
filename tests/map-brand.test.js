import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = rel => readFile(path.join(root, rel), "utf8");

async function jsFiles(dir) {
  const out = [];
  for (const ent of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...await jsFiles(p));
    else if (ent.name.endsWith(".js")) out.push(p);
  }
  return out;
}

test("map code does not request raster tiles", async () => {
  const banned = /tile\.openstreetmap\.org|basemaps\.cartocdn|L\.tileLayer\(/;
  for (const file of await jsFiles(path.join(root, "js"))) {
    const text = await readFile(file, "utf8");
    assert.equal(banned.test(text), false, path.relative(root, file));
  }
});

test("geolocation is requested on the main map and denial is silent", async () => {
  const hub = await read("js/hub.js");
  assert.match(hub, /navigator\.geolocation\.getCurrentPosition/);
  assert.match(hub, /enableHighAccuracy:\s*true/);
  assert.doesNotMatch(hub, /toast\([^)]*locat/i);
  assert.match(hub, /id="zLoc"/);
  assert.match(hub, /id="zHome"/);
});

test("bundled coast and province geometry is local GeoJSON", async () => {
  const coast = JSON.parse(await read("data/geo_coast.json"));
  const prov = JSON.parse(await read("data/geo_provinces.json"));
  assert.equal(coast.type, "FeatureCollection");
  assert.ok(coast.features.length >= 1);
  assert.equal(coast.features[0].geometry.type === "Polygon" || coast.features[0].geometry.type === "MultiPolygon", true);
  assert.ok(prov.features.length >= 80);
  const cities = JSON.parse(await read("data/geo_cities.json"));
  assert.ok(cities.features.length >= 1500);
  assert.ok(cities.features.some(f => f.properties.name === "Quezon City"));
  assert.match(coast.source, /geoBoundaries/);
  assert.match(prov.source, /CC BY 3.0 IGO/);
});

test("menu and map controls use one outline icon set", async () => {
  const icons = await read("js/icons.js");
  assert.match(icons, /fill="none"/);
  assert.match(icons, /stroke="currentColor"/);
  assert.match(icons, /stroke-width="1\.7"/);
  assert.match(icons, /stroke-linecap="round"/);
  assert.match(icons, /stroke-linejoin="round"/);
  for (const name of ["map", "directory", "lounge", "academy", "empower", "saved", "help", "more", "news", "sun", "moon", "gear", "chart", "tag", "flag", "chat"]) {
    assert.match(icons, new RegExp(`${name}:`));
  }
  const index = await read("index.html");
  const dock = index.match(/<nav class="dock[\s\S]*?<\/nav>/)[0];
  assert.doesNotMatch(dock, /\p{Extended_Pictographic}/u);
  assert.match(dock, /data-ico="map"/);
  assert.match(dock, /data-ico="saved"/);
  assert.doesNotMatch(index, /id="briefBtn"[^>]*>[^<]*\p{Extended_Pictographic}/u);
  const hub = await read("js/hub.js");
  assert.match(hub, /id="lblAll"/);
  assert.match(hub, /id="lblNone"/);
  assert.match(hub, /id="legAll"/);
  assert.match(hub, /id="legNone"/);
  assert.match(hub, /id="locSheet"/);
  assert.match(hub, /civiRenderLoc/);
  assert.doesNotMatch(hub, /L\.popup\(\{ maxWidth: 380, autoPan: false \}\)/);
});

test("prototype header has no login gate", async () => {
  const index = await read("index.html");
  assert.doesNotMatch(index, /id="authBtn"/);
  assert.doesNotMatch(index, />\s*Log in\s*</);
  const hub = await read("js/hub.js");
  assert.match(hub, /const needLogin = \(\) => false/);
  assert.doesNotMatch(hub, /toast\(t\("need_login"\)\)/);
  const briefing = await read("js/briefing.js");
  assert.doesNotMatch(briefing, /Log in first|Log in to save/);
});

test("chrome uses frosted glass with a glowing edge", async () => {
  const css = await read("css/hub.css");
  assert.match(css, /--glow-edge:/);
  assert.match(css, /--glow-soft:/);
  assert.match(css, /backdrop-filter:blur\(18px\) saturate\(165%\)/);
  assert.match(css, /\.glass\{[^}]*box-shadow:var\(--glow-soft\)/);
  assert.match(css, /html\[data-theme=day\] body\{[^}]*--glass:rgba\(255,252,247,\.58\)/);
});

test("line map follows day and night", async () => {
  const glow = await read("js/glow.js");
  assert.match(glow, /window\.civiLineTheme/);
  assert.match(glow, /#D99B00/);
  assert.match(glow, /#CE1126/);
  assert.match(glow, /#0038A8/);
  assert.match(glow, /#FCD116/);
  const css = await read("css/hub.css");
  assert.match(css, /#F5F8FC/);
  assert.match(css, /#EEF3F9/);
  assert.match(css, /html\[data-theme=day\] #map,html\[data-theme=day\] body \.leaflet-container\.civi-line\{background:/);
  assert.doesNotMatch(css, /html\[data-theme=day\] #map,html\[data-theme=day\] body \.leaflet-container\.civi-line\{background:[^}]*#070b14/);
  const map2 = await read("js/map2.js");
  assert.match(map2, /civiLineTheme\?\.\(\)/);
});

test("brand marks are strictly one color", async () => {
  const icon = await read("icons/icon.svg");
  assert.doesNotMatch(icon, /gradient|url\(/i);
  const hex = [...icon.matchAll(/#[0-9a-fA-F]{3,8}/g)].map(m => m[0].toLowerCase());
  assert.deepEqual([...new Set(hex)], ["#0038a8"]);
  const index = await read("index.html");
  const logo = index.match(/<span class="logo"[\s\S]*?<\/span>/)[0];
  assert.match(logo, /fill="currentColor"/);
  assert.doesNotMatch(logo, /#[0-9a-fA-F]{3,8}|gradient/);
  const email = await read("email/briefing.html");
  const mark = email.match(/class="brand-mark"[\s\S]*?<\/span>/)[0];
  assert.doesNotMatch(mark, /gradient|url\(/i);
  const markHex = [...mark.matchAll(/#[0-9a-fA-F]{3,8}/g)].map(m => m[0].toLowerCase());
  assert.deepEqual([...new Set(markHex)], ["#e6f1ff"]);
  for (const rel of ["auth-callback.html", "functions/api/briefing/unsubscribe.js"]) {
    const svg = (await read(rel)).match(/<svg[\s\S]*?<\/svg>/g) || [];
    assert.ok(svg.length >= 1, rel);
    for (const el of svg) {
      assert.doesNotMatch(el, /gradient|url\(/i);
      const cols = [...el.matchAll(/#[0-9a-fA-F]{3,8}/g)].map(m => m[0].toLowerCase());
      assert.deepEqual([...new Set(cols)], ["#e6f1ff"], rel);
    }
  }
});
