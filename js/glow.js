/* Glowing line map of the Philippines. Local GeoJSON only: no raster tiles.
   Coast + provinces: geoBoundaries (NAMRIA/PSA/OCHA), CC BY 3.0 IGO.
   Night keeps a deep navy canvas and luminous flag colors. Day uses a light
   sky canvas with the same flag hues and softer halos so the lines stay vivid. */
let _glowData, _cities;
function glowData() {
  _glowData ||= Promise.all([
    fetch("/data/geo_coast.json").then(r => { if (!r.ok) throw new Error("coast"); return r.json(); }),
    fetch("/data/geo_provinces.json").then(r => { if (!r.ok) throw new Error("provinces"); return r.json(); }),
  ]);
  return _glowData;
}
function cityData() {
  _cities ||= fetch("/data/geo_cities.json").then(r => { if (!r.ok) throw new Error("cities"); return r.json(); });
  return _cities;
}
const GLOW_LINE = { smoothFactor: 0.2, lineJoin: "round", lineCap: "round" };
const LINE_THEME = {
  night: {
    grid: "#FCD116", gridOp: 0.2,
    prov: "#0038A8", provW: 1.05, provOp: 0.95, provFill: 0.18,
    halo: "#0038A8", haloW: 8, haloOp: 0.5,
    mid: "#CE1126", midW: 3.1, midOp: 0.8,
    core: "#FFFFFF", coreW: 1.25, coreOp: 1,
    city: "#0038A8", cityW: 1.35, cityOp: 0.95,
    hubStroke: "#FFFFFF", hubFill: "#FCD116",
    glow: "drop-shadow(0 0 2px #0038A8) drop-shadow(0 0 8px rgba(0,56,168,.85)) drop-shadow(0 0 14px rgba(206,17,38,.35))",
    midGlow: "drop-shadow(0 0 2px rgba(206,17,38,.7))",
    coreGlow: "drop-shadow(0 0 1px #fff) drop-shadow(0 0 3px rgba(252,209,22,.4))",
    cityGlow: "none"
  },
  day: {
    grid: "#D99B00", gridOp: 0.38,
    prov: "#0038A8", provW: 1.2, provOp: 1, provFill: 0.07,
    halo: "#0038A8", haloW: 7, haloOp: 0.28,
    mid: "#CE1126", midW: 2.7, midOp: 1,
    core: "#D99B00", coreW: 1.45, coreOp: 1,
    city: "#0038A8", cityW: 1.55, cityOp: 1,
    hubStroke: "#0038A8", hubFill: "#FCD116",
    glow: "drop-shadow(0 0 2px rgba(0,56,168,.55)) drop-shadow(0 0 8px rgba(0,56,168,.28)) drop-shadow(0 0 12px rgba(206,17,38,.16))",
    midGlow: "drop-shadow(0 0 2px rgba(206,17,38,.4))",
    coreGlow: "drop-shadow(0 0 2px rgba(217,155,0,.75)) drop-shadow(0 0 7px rgba(252,209,22,.55))",
    cityGlow: "drop-shadow(0 0 1px rgba(0,56,168,.45)) drop-shadow(0 0 4px rgba(0,56,168,.25))"
  }
};
function lineMode() { return document.documentElement.dataset.theme === "day" ? "day" : "night"; }
function glowPane(map, name, z) {
  const pane = map.createPane(name);
  pane.style.zIndex = String(z);
  pane.style.pointerEvents = "none";
  return name;
}
function paintLineMap(map) {
  const pack = map && map._civiPaint;
  if (!pack) return;
  const t = LINE_THEME[lineMode()], near = map.getZoom() < 9;
  pack.grid.setStyle({ color: t.grid, opacity: t.gridOp });
  pack.prov.setStyle({ ...GLOW_LINE, color: t.prov, weight: t.provW, opacity: t.provOp, fillColor: t.prov, fillOpacity: t.provFill });
  pack.halo.setStyle({ ...GLOW_LINE, color: t.halo, weight: t.haloW, opacity: t.haloOp, fill: false });
  pack.mid.setStyle({ ...GLOW_LINE, color: t.mid, weight: t.midW, opacity: t.midOp, fill: false });
  pack.core.setStyle({ ...GLOW_LINE, color: t.core, weight: t.coreW, opacity: t.coreOp, fill: false });
  pack.hubs.forEach(h => h.setStyle({ color: t.hubStroke, fillColor: t.hubFill, fillOpacity: 1, weight: 1 }));
  if (pack.city) pack.city.setStyle({ ...GLOW_LINE, smoothFactor: 0.12, color: t.city, weight: t.cityW, opacity: t.cityOp, fill: false });
  const g = map.getPane("phglow"), md = map.getPane("phmid"), co = map.getPane("phcoast"), cy = map.getPane("phcity");
  if (g) g.style.filter = near ? t.glow : "none";
  if (md) md.style.filter = near ? t.midGlow : "none";
  if (co) co.style.filter = near ? t.coreGlow : "none";
  if (cy) cy.style.filter = t.cityGlow;
}
window.civiLineTheme = () => { if (window._civiMap?._civiPaint) paintLineMap(window._civiMap); };
window.civiLineMap = function (map) {
  if (!map || map._civiLine) return map && map._civiLine;
  window._civiMap = map;
  map.getContainer().classList.add("civi-line");
  const grid = glowPane(map, "phgrid", 190);
  const segs = [];
  for (let lat = 6; lat <= 20; lat += 2) segs.push([[lat, 116.5], [lat, 127]]);
  for (let lng = 118; lng <= 126; lng += 2) segs.push([[4.5, lng], [20.5, lng]]);
  const gridLayer = L.polyline(segs, { pane: grid, color: "#FCD116", weight: 0.7, opacity: 0.2, interactive: false }).addTo(map);
  map.attributionControl?.addAttribution('Line map: <a href="https://www.geoboundaries.org/" rel="noopener">geoBoundaries</a> (NAMRIA/PSA/OCHA, CC BY 3.0 IGO)');
  map._civiLine = glowData().then(([coast, prov]) => {
    if (!map._container) return;
    const provPane = glowPane(map, "phprov", 220);
    const halo = glowPane(map, "phglow", 340);
    const mid = glowPane(map, "phmid", 448);
    const core = glowPane(map, "phcoast", 455);
    const hubsPane = glowPane(map, "phhub", 470);
    const provLayer = L.geoJSON(prov, { pane: provPane, interactive: false, style: { ...GLOW_LINE, color: "#0038A8", weight: 1.05, opacity: 0.95, fillColor: "#0038A8", fillOpacity: 0.18 } }).addTo(map);
    const haloLayer = L.geoJSON(coast, { pane: halo, interactive: false, style: { ...GLOW_LINE, color: "#0038A8", weight: 8, opacity: 0.5, fill: false } }).addTo(map);
    const midLayer = L.geoJSON(coast, { pane: mid, interactive: false, style: { ...GLOW_LINE, color: "#CE1126", weight: 3.1, opacity: 0.8, fill: false } }).addTo(map);
    const coreLayer = L.geoJSON(coast, { pane: core, interactive: false, style: { ...GLOW_LINE, color: "#FFFFFF", weight: 1.25, opacity: 1, fill: false } }).addTo(map);
    const hubs = [[14.5995, 120.9842], [10.3157, 123.8854], [7.0731, 125.6128], [16.4023, 120.596], [6.9214, 122.079]].map(ll =>
      L.circleMarker(ll, { pane: hubsPane, radius: 2.7, weight: 1, color: "#FFFFFF", fillColor: "#FCD116", fillOpacity: 1, interactive: false }).addTo(map));
    // Drop-shadow glow is crisp at country scale and gets clipped by the browser once the
    // archipelago is larger than the filter buffer, so it turns off when zoomed into a city.
    let cityLayer = null, cityLoading = null;
    map._civiPaint = { grid: gridLayer, prov: provLayer, halo: haloLayer, mid: midLayer, core: coreLayer, hubs, city: null };
    const syncCities = () => {
      if (!map._container) return;
      if (map.getZoom() < 8) { if (cityLayer && map.hasLayer(cityLayer)) map.removeLayer(cityLayer); return; }
      if (cityLayer) { if (!map.hasLayer(cityLayer)) cityLayer.addTo(map); paintLineMap(map); return; }
      if (cityLoading) return;
      cityLoading = cityData().then(cities => {
        if (!map._container) return;
        if (!map.getPane("phcity")) glowPane(map, "phcity", 236);
        cityLayer = L.geoJSON(cities, { pane: "phcity", interactive: false, style: { ...GLOW_LINE, smoothFactor: 0.12, color: "#0038A8", weight: 1.35, opacity: 0.95, fill: false } });
        map._civiPaint.city = cityLayer;
        if (map.getZoom() >= 8) cityLayer.addTo(map);
        paintLineMap(map);
      }).catch(() => { cityLoading = null; _cities = null; });
    };
    map.on("zoomend", () => { paintLineMap(map); syncCities(); });
    paintLineMap(map);
    syncCities();
  }).catch(() => { _glowData = null; });
  return map._civiLine;
};
