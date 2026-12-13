import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { communities } from "../../public/graph.js";
import small from "../../public/fiction.js";
import more from "../../public/extended.js";
const layout = runInNewContext(
  readFileSync(new URL("optics.js", import.meta.url), "utf8") +
    ";neighborhoodLayout",
);
const distance = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
function overlaps(view) {
  let count = 0;
  const spheres = view.regions.map((g) => ({
    c: g.center,
    r: Math.max(...g.group.map((d) => distance(view.pos.get(d), g.center))),
  }));
  spheres.forEach((a, i) =>
    spheres.slice(0, i).forEach((b) => {
      if (distance(a.c, b.c) < a.r + b.r) count++;
    }),
  );
  return count;
}
for (const rows of [small, small.concat(more)]) {
  const initial = JSON.stringify(rows.map((d) => d.xyz));
  const groups = communities(rows);
  const raw = layout(rows, groups, false, true);
  assert.equal(JSON.stringify([...raw.pos.values()]), initial);
  for (const portrait of [false, true]) {
    const view = layout(rows, groups, portrait);
    assert.equal(view.pos.size, rows.length);
    assert.equal(
      view.regions.length,
      new Set(view.regions.map((g) => g.name)).size,
    );
    assert.equal(
      JSON.stringify([...view.pos.values()]),
      JSON.stringify([...layout(rows, groups, portrait).pos.values()]),
    );
    assert.ok([...view.pos.values()].flat().every(Number.isFinite));
    assert.ok(overlaps(view) < overlaps(raw));
    console.log(
      rows.length,
      portrait ? "portrait" : "landscape",
      view.regions.length,
      "places, overlapping sphere pairs",
      overlaps(raw),
      "to",
      overlaps(view),
    );
  }
  assert.equal(JSON.stringify(rows.map((d) => d.xyz)), initial);
  assert.equal(
    JSON.stringify([...layout(rows, [], false).pos.values()]),
    initial,
  );
}
