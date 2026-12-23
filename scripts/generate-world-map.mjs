// Turns public/data/countries-50m.json into the projected SVG paths the places map draws: one per
// country (so visited countries can be shaded; its outline is the coast and its borders).
// Run once after changing the projection: node scripts/generate-world-map.mjs
import fs from "fs";
import path from "path";
import { feature } from "topojson-client";
import { MAP_WIDTH, project } from "../src/components/places/projection.ts";

const OUT = path.join(process.cwd(), "src", "components", "places", "world-map.json");

const topology = JSON.parse(fs.readFileSync(path.join(process.cwd(), "public", "data", "countries-50m.json"), "utf8"));
// Antarctica sits below the map's bottom edge.
topology.objects.countries.geometries = topology.objects.countries.geometries.filter(
  (g) => g.properties?.name !== "Antarctica",
);
const countries = topology.objects.countries;

/** Longitudes made continuous, so a line crossing the antimeridian (Russia, Fiji) does not jump. */
function unwrap(line) {
  let offset = 0;
  return line.map(([lng, lat], i) => {
    if (i > 0) {
      const delta = lng - line[i - 1][0];
      if (delta > 180) offset -= 360;
      else if (delta < -180) offset += 360;
    }
    return [lng + offset, lat];
  });
}

/** A line, plus a copy shifted by a full turn when it runs past either edge. The map frame clips the overhang. */
function copies(line) {
  const pts = unwrap(line);
  const lngs = pts.map((p) => p[0]);
  const out = [pts];
  if (Math.min(...lngs) < -180) out.push(pts.map(([lng, lat]) => [lng + 360, lat]));
  if (Math.max(...lngs) > 180) out.push(pts.map(([lng, lat]) => [lng - 360, lat]));
  return out;
}

const round = (n) => Math.round(n * 10) / 10;
/** Points closer than this to the last kept one, in map units, are dropped. About 3px at full zoom. */
const TOLERANCE = 0.3;
const fmt = (n) => String(round(n));

/** Projected, rounded to 0.1 map units, with near-duplicate points dropped and relative moves to stay small. */
function toPath(lines) {
  let d = "";
  let last = [0, 0];
  for (const line of lines) {
    let start = null;
    for (const [lng, lat] of line) {
      // Miller's x is linear in longitude, so points past +-180 simply land just outside the map.
      const px = round(((lng + 180) / 360) * MAP_WIDTH);
      const py = round(project(0, lat)[1]);
      if (start && Math.abs(px - last[0]) < TOLERANCE && Math.abs(py - last[1]) < TOLERANCE) continue;
      d += `${start ? "l" : "m"}${fmt(px - last[0])} ${fmt(py - last[1])}`;
      last = [px, py];
      start ??= last;
    }
    // "z" returns the pen to the ring's first point, so the next relative move starts from there.
    if (start) {
      d += "z";
      last = start;
    }
  }
  return d;
}

const shapes = feature(topology, countries).features.map((country) => {
  const g = country.geometry;
  const polygons = !g ? [] : g.type === "Polygon" ? [g.coordinates] : g.type === "MultiPolygon" ? g.coordinates : [];
  return { name: country.properties.name, d: toPath(polygons.flat().flatMap(copies)) };
});
fs.writeFileSync(OUT, JSON.stringify(shapes.filter((s) => s.d)) + "\n");
console.log(`✅ Generated ${path.relative(process.cwd(), OUT)} (${shapes.length} countries)`);
