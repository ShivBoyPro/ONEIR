// A deterministic view over the existing mutual-neighbor components.
// Keep original record identities for graph, calendar, search and reader.
function neighborhoodLayout(records, components, portrait, original = false) {
  const pos = new Map(records.map((d) => [d, d.xyz.slice()]));
  const buckets = new Map(),
    owner = new Map();
  const mean = (rows, fn) =>
    [0, 1, 2].map((i) => rows.reduce((v, d) => v + fn(d)[i], 0) / rows.length);
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const center = (rows) => mean(rows, (d) => pos.get(d));
  for (const c of components)
    for (const d of c.group) {
      owner.set(d, c);
      for (const name of d.places
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)) {
        if (!buckets.has(name)) buckets.set(name, []);
        buckets.get(name).push(d);
      }
    }
  const membership = new Map(),
    regions = [];
  const threshold =
    records.length > 100 ? Math.ceil(records.length * 0.015) : 2;
  for (const [name, rows] of [...buckets].sort(
    (a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0], "en"),
  )) {
    const group = rows.filter((d) => !membership.has(d));
    if (group.length < threshold) continue;
    const origin = center(group);
    const radii = group.map((d) => dist(d.xyz, origin)).sort((a, b) => a - b);
    const radius = radii.at(-1);
    const region = {
      name,
      group,
      origin,
      radius,
      components: new Set(group.map((d) => owner.get(d))),
      traits: new Set(group.flatMap((d) => d.themes.toLowerCase().split(", "))),
    };
    regions.push(region);
    group.forEach((d) => membership.set(d, region));
  }
  // Bound overlap in model space and in the opening projection. No random seeds.
  if (!original && regions.length > 1) {
    const unit =
      regions.reduce((s, g) => s + g.radius, 0) / regions.length || 1;
    for (const g of regions) {
      const [x, y, z] = g.origin;
      g.anchor = [x * 3, y * 1.85, z * 3];
      g.at = g.anchor.slice();
      g.bound = Math.max(g.radius, unit * 0.62);
    }
    const pairs = [];
    regions.forEach((a, i) =>
      regions.slice(0, i).forEach((b) => {
        const shared =
          [...a.components].some((c) => b.components.has(c)) ||
          [...a.traits].some((t) => t && b.traits.has(t));
        pairs.push({ a, b, shared });
      }),
    );
    for (let pass = 0; pass < 85; pass++) {
      for (const { a, b, shared } of pairs) {
        const delta = a.at.map((x, i) => x - b.at[i]);
        const length = Math.hypot(...delta) || 1;
        const xy = Math.hypot(delta[0], delta[1]);
        const gap = (a.bound + b.bound) * (shared ? 1.12 : 1.29);
        // Reserve depth for the side view too, without changing local shape.
        const side = Math.hypot(delta[1], delta[2]);
        const dz =
          side < gap ? (gap - side) * 0.15 * (delta[2] >= 0 ? 1 : -1) : 0;
        a.at[2] += dz;
        b.at[2] -= dz;
        const push =
          Math.max(0, gap - length) * 0.22 -
          (shared ? Math.max(0, length - gap) * 0.009 : 0);
        for (let i = 0; i < 3; i++) {
          const step =
            (delta[i] / length) * push +
            (i < 2
              ? (xy ? delta[i] / xy : i === 0 ? 1 : 0) *
                Math.max(0, gap - xy) *
                0.32
              : 0);
          a.at[i] += step;
          b.at[i] -= step;
        }
      }
      for (const g of regions)
        g.at = g.at.map((v, i) => v + (g.anchor[i] - v) * 0.018);
    }
    for (const g of regions) {
      // Give every neighborhood a local tangent plane derived from its
      // centroid direction. Rigid rotations preserve pairwise distances.
      const azimuth = Math.atan2(g.origin[1], g.origin[0]);
      const tilt =
        g.group.length > 20
          ? Math.atan2(g.origin[0], Math.hypot(g.origin[2], g.origin[1]) + 0.25)
          : 0;
      const stretch =
        records.length < 100 ? (portrait ? 1.68 : 2.1) : portrait ? 1.04 : 1.18;
      g.at[0] *= stretch;
      if (portrait) {
        g.at[0] *= 1.26;
        g.at[1] *= 1.2;
      }
      for (const d of g.group) {
        const [x, y, z] = d.xyz.map((x, i) => x - g.origin[i]);
        const u = x * Math.cos(tilt) - z * Math.sin(tilt),
          v = z * Math.cos(tilt) + x * Math.sin(tilt);
        const turn = tilt ? azimuth : 0;
        pos.set(d, [
          g.at[0] + u * Math.cos(turn) - y * Math.sin(turn),
          g.at[1] + y * Math.cos(turn) + u * Math.sin(turn),
          g.at[2] + v,
        ]);
      }
      // Keep local depth. Only relax records that would obscure one another.
      const spacing = unit * (g.group.length > 20 ? 0.132 : 0.29);
      for (let pass = 0; pass < 6; pass++)
        g.group.forEach((d, i) => {
          const a = pos.get(d);
          for (let j = 0; j < i; j++) {
            const b = pos.get(g.group[j]),
              x = a[0] - b[0],
              y = a[1] - b[1] - 0.16 * (a[2] - b[2]),
              r = Math.hypot(x, y);
            if (r >= spacing) continue;
            const step = (spacing - r) * 0.45,
              dx = step * (r ? x / r : 1),
              dy = step * (r ? y / r : 0);
            a[0] += dx;
            b[0] -= dx;
            a[1] += dy;
            b[1] -= dy;
          }
        });
    }
    if (portrait) for (const [d, [x, y, z]] of pos) pos.set(d, [-y, x, z]);
    const points = [...pos.values()];
    const mid = [0, 1, 2].map((i) => {
      const values = points.map((p) => p[i]);
      return (Math.min(...values) + Math.max(...values)) / 2;
    });
    for (const p of points) mid.forEach((m, i) => (p[i] -= m));
  }
  for (const g of regions) {
    g.center = center(g.group);
    const children = new Map();
    for (const d of g.group) {
      const c = owner.get(d);
      if (!children.has(c)) children.set(c, []);
      children.get(c).push(d);
    }
    g.children = [...children.values()].filter(
      (a) => a.length >= 4 && a.length < g.group.length * 0.9,
    );
  }
  return { regions, pos, membership };
}
// Stable place colors across both fictional archives. Alternate views use
// the same positions, with neutral ink for missing information.
function mapPigments(records, layout, mode) {
  const colors = [
    "83baff",
    "ff9d8f",
    "82d8ad",
    "d2a5ff",
    "edd282",
    "6ed6e4",
    "f19cc6",
    "c2d786",
    "a3a4ff",
    "f8b481",
  ];
  const places = [
    "Tidal library",
    "Winter market",
    "Orchard",
    "Radio tower",
    "Night bakery",
    "Glass school",
    "Museum",
    "Blue stairwell",
    "North platform",
    "East pier",
  ];
  const key = (s) => s.toLowerCase();
  const palette = new Map(places.map((p, i) => [key(p), i]));
  const assigned = new Set(layout.regions.map((g) => palette.get(key(g.name))));
  for (const g of layout.regions)
    if (!palette.has(key(g.name))) {
      const index = colors.findIndex((_, i) => !assigned.has(i));
      palette.set(key(g.name), index);
      assigned.add(index);
    }
  const feelings = Array.from(
    new Set(records.map((d) => d.during).filter(Boolean)),
  )
    .sort(
      (a, b) =>
        records.filter((d) => d.during === b).length -
        records.filter((d) => d.during === a).length,
    )
    .slice(0, 8);
  return new Map(
    records.map((d, i) => {
      const index =
        mode === "time"
          ? Math.floor((i * 5) / records.length)
          : mode === "emotion"
            ? feelings.indexOf(d.during)
            : palette.get(key(layout.membership.get(d)?.name || ""));
      const hex =
        mode === "time"
          ? ["f6d697", "e8a68e", "ce94c3", "a3a1dc", "7daada"][index]
          : index >= 0
            ? colors[index % colors.length]
            : "bdbcb7";
      const rgb = hex.match(/../g).map((x) => parseInt(x, 16) / 255);
      return [d, [rgb, rgb.map((x) => Math.max(0.07, x * 0.76 - 0.28))]];
    }),
  );
}
