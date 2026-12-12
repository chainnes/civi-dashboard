/* Glowing line map of the Philippines. Local GeoJSON only: no raster tiles.
   Coast + provinces: geoBoundaries (NAMRIA/PSA/OCHA), CC BY 3.0 IGO. */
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
function glowPane(map, name, z) {
  const pane = map.createPane(name);
  pane.style.zIndex = String(z);
  pane.style.pointerEvents = "none";
  return name;
}
window.civiLineMap = function (map) {
  if (!map || map._civiLine) return map && map._civiLine;
  map.getContainer().classList.add("civi-line");
  const grid = glowPane(map, "phgrid", 190);
  const segs = [];
  for (let lat = 6; lat <= 20; lat += 2) segs.push([[lat, 116.5], [lat, 127]]);
  for (let lng = 118; lng <= 126; lng += 2) segs.push([[4.5, lng], [20.5, lng]]);
  L.polyline(segs, { pane: grid, color: "#FCD116", weight: 0.7, opacity: 0.2, interactive: false }).addTo(map);
  map.attributionControl?.addAttribution('Line map: <a href="https://www.geoboundaries.org/" rel="noopener">geoBoundaries</a> (NAMRIA/PSA/OCHA, CC BY 3.0 IGO)');
  map._civiLine = glowData().then(([coast, prov]) => {
    if (!map._container) return;
    const provPane = glowPane(map, "phprov", 220);
    const halo = glowPane(map, "phglow", 340);
    const mid = glowPane(map, "phmid", 448);
    const core = glowPane(map, "phcoast", 455);
    const hubs = glowPane(map, "phhub", 470);
    L.geoJSON(prov, { pane: provPane, interactive: false, style: { ...GLOW_LINE, color: "#0038A8", weight: 1.05, opacity: 0.95, fillColor: "#0038A8", fillOpacity: 0.18 } }).addTo(map);
    L.geoJSON(coast, { pane: halo, interactive: false, style: { ...GLOW_LINE, color: "#0038A8", weight: 8, opacity: 0.5, fill: false } }).addTo(map);
    L.geoJSON(coast, { pane: mid, interactive: false, style: { ...GLOW_LINE, color: "#CE1126", weight: 3.1, opacity: 0.8, fill: false } }).addTo(map);
    L.geoJSON(coast, { pane: core, interactive: false, style: { ...GLOW_LINE, color: "#FFFFFF", weight: 1.25, opacity: 1, fill: false } }).addTo(map);
    [[14.5995, 120.9842], [10.3157, 123.8854], [7.0731, 125.6128], [16.4023, 120.596], [6.9214, 122.079]].forEach(ll => {
      L.circleMarker(ll, { pane: hubs, radius: 2.7, weight: 1, color: "#FFFFFF", fillColor: "#FCD116", fillOpacity: 1, interactive: false }).addTo(map);
    });
    // Drop-shadow glow is crisp at country scale and gets clipped by the browser once the
    // archipelago is larger than the filter buffer, so it turns off when zoomed into a city.
    let cityLayer = null, cityLoading = null;
    const applyGlow = () => {
      if (!map._container) return;
      const near = map.getZoom() < 9;
      const g = map.getPane("phglow"), md = map.getPane("phmid"), co = map.getPane("phcoast");
      if (g) g.style.filter = near ? "drop-shadow(0 0 2px #0038A8) drop-shadow(0 0 8px rgba(0,56,168,.85)) drop-shadow(0 0 14px rgba(206,17,38,.35))" : "none";
      if (md) md.style.filter = near ? "drop-shadow(0 0 2px rgba(206,17,38,.7))" : "none";
      if (co) co.style.filter = near ? "drop-shadow(0 0 1px #fff) drop-shadow(0 0 3px rgba(252,209,22,.4))" : "none";
    };
    const syncCities = () => {
      if (!map._container) return;
      if (map.getZoom() < 8) { if (cityLayer && map.hasLayer(cityLayer)) map.removeLayer(cityLayer); return; }
      if (cityLayer) { if (!map.hasLayer(cityLayer)) cityLayer.addTo(map); return; }
      if (cityLoading) return;
      cityLoading = cityData().then(cities => {
        if (!map._container) return;
        if (!map.getPane("phcity")) glowPane(map, "phcity", 236);
        cityLayer = L.geoJSON(cities, { pane: "phcity", interactive: false, style: { ...GLOW_LINE, smoothFactor: 0.12, color: "#0038A8", weight: 1.35, opacity: 0.95, fill: false } });
        if (map.getZoom() >= 8) cityLayer.addTo(map);
      }).catch(() => { cityLoading = null; _cities = null; });
    };
    map.on("zoomend", () => { applyGlow(); syncCities(); });
    applyGlow();
    syncCities();
  }).catch(() => { _glowData = null; });
  return map._civiLine;
};
