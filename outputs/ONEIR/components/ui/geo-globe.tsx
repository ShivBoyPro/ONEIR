import land from "../../spatial/land.json";
/** A place on the globe. Connections refer to it by `id`. */
export interface GlobeLocation {
  /** Unique id. Connections use it in `from` and `to`, and it is the selection value. */
  readonly id: string;
  /** Name shown in the chip and used as the marker's accessible name. */
  readonly label: string;
  /** Latitude in degrees, -90 to 90. */
  readonly lat: number;
  /** Longitude in degrees, east positive. */
  readonly lon: number;
}
// GeoGlobe's location and projection helpers adapted to a hollow, record-only lattice.
type Vec3 = [number, number, number];
type GlobeView = { rotation: number[]; cx: number; cy: number; radius: number };
type ScreenPoint = { x: number; y: number; z: number };
const wrapLongitude = (v: number) => ((((v + 180) % 360) + 360) % 360) - 180;
const isValidLatLon = (p: GlobeLocation) =>
  Math.abs(p.lat) <= 90 && Number.isFinite(p.lon);
/** Valid, unique locations with wrapped longitudes. Invalid entries are skipped. */
function normalizeLocations(list: readonly GlobeLocation[]): GlobeLocation[] {
  const seen = new Set<string>();
  const result: GlobeLocation[] = [];
  for (const place of list) {
    if (!place || typeof place.id !== "string" || seen.has(place.id)) continue;
    if (!isValidLatLon(place)) continue;
    seen.add(place.id);
    result.push({
      id: place.id,
      label: String(place.label ?? place.id),
      lat: place.lat,
      lon: wrapLongitude(place.lon),
    });
  }
  return result;
}

function projectGlobeVector(view: GlobeView, v: Vec3, out: ScreenPoint) {
  const m = view.rotation;
  const x = m[0] * v[0] + m[1] * v[1] + m[2] * v[2];
  const y = m[3] * v[0] + m[4] * v[1] + m[5] * v[2];
  const z = m[6] * v[0] + m[7] * v[1] + m[8] * v[2];
  out.x = view.cx + x * view.radius;
  out.y = view.cy - y * view.radius;
  out.z = z;
  return z > 0;
}

export const radius = 100;
const rad = Math.PI / 180;
const view = { cx: 0, cy: 0, radius, rotation: [1, 0, 0, 0, -1, 0, 0, 0, 1] };
export function surface(lat: number, lon: number): Vec3 {
  const p = { x: 0, y: 0, z: 0 },
    r = Math.cos(lat * rad);
  projectGlobeVector(
    view,
    [r * Math.sin(lon * rad), Math.sin(lat * rad), r * Math.cos(lon * rad)],
    p,
  );
  return [p.x, p.y, p.z * radius];
}
// Rasterize only for containment tests. No mask pixels enter the renderer.
// Sample uniform spherical area in a low-discrepancy sequence, rejecting water.
let coast: Path2D | undefined;
function landSlots(count:number) {
  if (!coast) {
    coast = new Path2D();
    for (const polygon of land) for (const ring of polygon) {
      ring.forEach(([x,y],i)=>i ? coast!.lineTo(x,y) : coast!.moveTo(x,y));
      coast.closePath();
    }
  }
  const ctx = document.createElement("canvas").getContext("2d")!;
  const places: GlobeLocation[] = [];
  function radicalInverse(i:number,base:number) {
    let value=0, scale=1;
    while(i>0) {
      scale/=base;
      value+=(i%base)*scale;
      i=Math.floor(i/base);
    }
    return value;
  }
  for(let i=1;places.length<count;i++){
    const lat=Math.asin(2*radicalInverse(i,2)-1)/rad;
    const lon=360*radicalInverse(i,3)-180;
    if(ctx.isPointInPath(coast,lon,lat,"evenodd"))
      places.push({id:String(i),label:"",lat,lon});
  }
  return normalizeLocations(places).map(p=>surface(p.lat,p.lon));
}
// Recursively match semantic coordinates to geographic slots by median.
export function globeLocations(records: { id: string; xyz: Vec3 }[]) {
  const slots = landSlots(records.length);
  const result: Vec3[] = [];
  function assign(ids: number[], cells: Vec3[], axis: number) {
    if (ids.length <= 1) {
      if (ids.length) result[ids[0]] = cells[0];
      return;
    }
    ids.sort(
      (a, b) =>
        records[a].xyz[axis] - records[b].xyz[axis] ||
        String(records[a].id).localeCompare(String(records[b].id)),
    );
    cells.sort((a, b) => a[axis] - b[axis]);
    const k = ids.length >> 1;
    assign(ids.slice(0, k), cells.slice(0, k), (axis + 1) % 3);
    assign(ids.slice(k), cells.slice(k), (axis + 1) % 3);
  }
  assign(
    records.map((_, i) => i),
    slots,
    0,
  );
  return result;
}
