import type { Place } from "@/types";
import worldMap from "./world-map.json";

/** places.json country names that the map data spells differently. */
const MAP_NAMES: Record<string, string> = {
  "United States": "United States of America",
};

/** Countries as SVG paths in map units, with every country I've been to shaded. Server-rendered. */
export function WorldMap({ places }: { places: Place[] }) {
  const visited = new Set(places.map((place) => MAP_NAMES[place.country] ?? place.country));
  return (
    <>
      {worldMap.map((country) => (
        <path
          key={country.name}
          d={country.d}
          className={visited.has(country.name) ? "fill-brand-200" : "fill-brand-100"}
          stroke="var(--color-brand-300)"
          strokeWidth={0.75}
          strokeLinejoin="round"
          // Borders stay hairlines however far the map is zoomed.
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </>
  );
}
