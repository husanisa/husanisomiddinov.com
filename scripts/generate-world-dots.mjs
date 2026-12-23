// Turns public/data/countries-50m.json into the dots the places map draws: a coarse grid for the
// whole world, and the dots of a grid twice as dense that sit between the coarse ones. The map
// fades those in as it zooms, so the coarse dots never move and density grows smoothly.
// Run once after changing the grid or projection: node scripts/generate-world-dots.mjs
import fs from "fs";
import path from "path";
import { feature } from "topojson-client";
import { MAP_HEIGHT, MAP_WIDTH, unproject } from "../src/components/places/projection.ts";

/** Distance between coarse dot centers, in map units (1000 wide), about 1.26 degrees of longitude. */
const STEP = 3.5;
const DIR = path.join(process.cwd(), "src", "components", "places");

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

const landAt = (cx, cy, step) => SAMPLES.some(([dx, dy]) => isLand(...unproject(cx + dx * step, cy + dy * step)));

/** Each dot is a zero-length round-capped stroke; relative moves keep the path short. */
function toPath(points) {
  let d = "";
  let last = [0, 0];
  for (const [x, y] of points) {
    d += `m${x - last[0]} ${y - last[1]}h0`;
    last = [x, y];
  }
  return d;
}

// The dense grid has its dots at multiples of STEP / 2. Coarse dots are the odd multiples on both
// axes (centers of STEP-sized cells); every other dense position is a "between" dot.
const half = STEP / 2;
const coarse = [];
const between = [];
for (let j = 1; j * half < MAP_HEIGHT; j++) {
  for (let i = 1; i * half < MAP_WIDTH; i++) {
    const x = i * half;
    const y = j * half;
    if (i % 2 === 1 && j % 2 === 1) {
      if (landAt(x, y, STEP)) coarse.push([x, y]);
    } else if (landAt(x, y, half)) {
      between.push([x, y]);
    }
  }
}

for (const [file, points, step] of [["world-dots.json", coarse, STEP], ["world-dots-between.json", between, half]]) {
  const out = path.join(DIR, file);
  fs.writeFileSync(out, JSON.stringify({ step, path: toPath(points) }) + "\n");
  console.log(`✅ Generated ${path.relative(process.cwd(), out)} (${points.length} dots)`);
}
