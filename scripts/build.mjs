// Production check for the static site. Cloudflare Pages publishes this directory
// (pages_build_output_dir = "."); there is no bundler step.
import { readdir, readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const fail = m => { console.error(m); process.exit(1); };

async function jsFiles(dir) {
  const out = [];
  for (const ent of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...await jsFiles(p));
    else if (ent.name.endsWith(".js")) out.push(p);
  }
  return out;
}

const files = [...await jsFiles(path.join(root, "js")), ...await jsFiles(path.join(root, "functions"))];
for (const file of files) {
  const r = spawnSync(process.execPath, ["--check", file], { encoding: "utf8" });
  if (r.status !== 0) fail(r.stderr || `syntax error in ${file}`);
}

const banned = /tile\.openstreetmap\.org|basemaps\.cartocdn|tile\.openstreetmap\.fr|mt\d\.google\.com\/vt|arcgisonline\.com/i;
for (const file of files) {
  const text = await readFile(file, "utf8");
  if (banned.test(text)) fail(`raster tile URL in ${path.relative(root, file)}`);
  if (/\bL\.tileLayer\(/.test(text)) fail(`L.tileLayer in ${path.relative(root, file)}`);
}

for (const rel of ["data/geo_coast.json", "data/geo_provinces.json", "data/geo_cities.json", "data/geo_regions.json", "icons/icon.svg", "js/glow.js"]) {
  const text = await readFile(path.join(root, rel), "utf8");
  if (!text.trim()) fail(`empty ${rel}`);
}
const coast = JSON.parse(await readFile(path.join(root, "data/geo_coast.json"), "utf8"));
const prov = JSON.parse(await readFile(path.join(root, "data/geo_provinces.json"), "utf8"));
if (coast.type !== "FeatureCollection" || !coast.features?.length) fail("geo_coast.json is not a feature collection");
if (prov.features?.length < 80) fail("geo_provinces.json is missing provincial boundaries");
const cities = JSON.parse(await readFile(path.join(root, "data/geo_cities.json"), "utf8"));
if (cities.features?.length < 1500) fail("geo_cities.json is missing city boundaries");

const icon = await readFile(path.join(root, "icons/icon.svg"), "utf8");
if (/gradient|url\(/i.test(icon)) fail("favicon logo uses a gradient");
const fills = [...icon.matchAll(/#[0-9a-fA-F]{3,8}/g)].map(m => m[0].toLowerCase());
if (new Set(fills).size !== 1) fail(`favicon logo is not one color: ${[...new Set(fills)].join(", ")}`);

const index = await readFile(path.join(root, "index.html"), "utf8");
const logo = index.match(/<span class="logo"[\s\S]*?<\/span>/);
if (!logo || !/fill="currentColor"/.test(logo[0]) || /#[0-9a-fA-F]{3,8}/.test(logo[0])) fail("header logo is not a single currentColor mark");
const hub = await readFile(path.join(root, "js/hub.js"), "utf8");
if (!/navigator\.geolocation\.getCurrentPosition/.test(hub)) fail("map does not request geolocation");
if (!/js\/event-dates\.js/.test(index)) fail("index.html does not load event dates");
if (!/freshenDataFile/.test(hub) || !/filterUpcoming/.test(hub)) fail("map does not filter events to upcoming Manila dates");

console.log(`civi-ph build ok (${files.length} scripts, ${prov.features.length} provinces, static output /)`);
