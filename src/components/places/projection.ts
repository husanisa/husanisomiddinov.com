/**
 * Miller cylindrical projection, cropped to the inhabited latitudes. Plain TypeScript with no
 * imports, so scripts/generate-world-dots.mjs can import it directly and the dots and the place
 * markers always share one projection.
 */
export const LAT_MAX = 84;
export const LAT_MIN = -58;
/** Map width in SVG user units. The height follows from the projection. */
export const MAP_WIDTH = 1000;

const RAD = Math.PI / 180;
const miller = (lat: number) => 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * lat * RAD));
const Y_TOP = miller(LAT_MAX);
const Y_BOTTOM = miller(LAT_MIN);
const SCALE = MAP_WIDTH / (2 * Math.PI);

export const MAP_HEIGHT = Math.round((Y_TOP - Y_BOTTOM) * SCALE);

export function project(lng: number, lat: number): [number, number] {
  return [(lng + 180) * RAD * SCALE, (Y_TOP - miller(lat)) * SCALE];
}

export function unproject(x: number, y: number): [number, number] {
  const my = Y_TOP - y / SCALE;
  const lat = (2.5 * Math.atan(Math.exp(0.8 * my)) - 0.625 * Math.PI) / RAD;
  return [x / SCALE / RAD - 180, lat];
}
