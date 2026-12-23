// Turns public/data/countries-50m.json into the dot grids the places map draws: a coarse one for
// the whole world and a finer one swapped in once the map is zoomed.
// Run once after changing the grid or projection: node scripts/generate-world-dots.mjs
import fs from "fs";
import path from "path";
import { feature } from "topojson-client";
import { MAP_HEIGHT, MAP_WIDTH, unproject } from "../src/components/places/projection.ts";

/** Distance between dot centers, in map units (1000 wide). 3.5 is about 1.26 degrees of longitude. */
const GRIDS = [
  { step: 3.5, file: "world-dots.json" },
  { step: 1.75, file: "world-dots-fine.json" },
];

const topology = JSON.parse(fs.readFileSync(path.join(process.cwd(), "public", "data", "countries-50m.json"), "utf8"));

// Rings with longitudes unwrapped to be continuous, so a ring crossing the antimeridian still works.
const rings = [];
for (const country of feature(topology, topology.objects.countries).features) {
  const g = country.geometry;
  if (!g) continue;
  const polygons = g.type === "Polygon" ? [g.coordinates] : g.type === "MultiPolygon" ? g.coordinates : [];
  for (const polygon of polygons) {
    for (const ring of polygon) {
      let offset = 0;
      const pts = ring.map(([lng, lat], i) => {
        if (i > 0) {
          const delta = lng + offset - (ring[i - 1][0] + offset);
          if (delta > 180) offset -= 360;
          else if (delta < -180) offset += 360;
        }
        return [lng + offset, lat];
      });
      const lngs = pts.map((p) => p[0]);
      const lats = pts.map((p) => p[1]);
      rings.push({ pts, minLng: Math.min(...lngs), maxLng: Math.max(...lngs), minLat: Math.min(...lats), maxLat: Math.max(...lats) });
    }
  }
}

/** Even-odd rule over every ring, so holes (lakes, enclaves) cancel out. */
function isLand(lng, lat) {
  let inside = false;
  for (const ring of rings) {
    if (lat < ring.minLat || lat > ring.maxLat) continue;
    for (const shift of [0, 360, -360]) {
      const x = lng + shift;
      if (x < ring.minLng || x > ring.maxLng) continue;
      const { pts } = ring;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i];
        const [xj, yj] = pts[j];
        if (yi > lat !== yj > lat && x < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
      }
    }
  }
  return inside;
}

// A cell counts as land if its center or any of four inner points is, so small islands survive.
const SAMPLES = [[0, 0], [-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]];

for (const { step, file } of GRIDS) {
  const cols = Math.floor(MAP_WIDTH / step);
  const rows = Math.floor(MAP_HEIGHT / step);
  // Each dot is a zero-length round-capped stroke; relative moves keep the path short.
  let d = "";
  let count = 0;
  let last = [0, 0];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = (c + 0.5) * step;
      const cy = (r + 0.5) * step;
      if (SAMPLES.some(([dx, dy]) => isLand(...unproject(cx + dx * step, cy + dy * step)))) {
        d += `m${cx - last[0]} ${cy - last[1]}h0`;
        last = [cx, cy];
        count++;
      }
    }
  }
  const out = path.join(process.cwd(), "src", "components", "places", file);
  fs.writeFileSync(out, JSON.stringify({ step, path: d }) + "\n");
  console.log(`✅ Generated ${path.relative(process.cwd(), out)} (${count} dots, ${cols}x${rows} grid)`);
}
