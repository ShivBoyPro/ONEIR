import assert from "node:assert/strict";
import { searchArchive } from "./public/search.js";
import { indexQuery } from "./search.mjs";
import { nearest, pair, communities, rebuild } from "./public/graph.js";
import { position } from "./analysis.mjs";
import rows from "./public/extended.js";
let ds = structuredClone(rows.slice(0, 14));
ds[0].people = "Mira";
ds[7].nightmare = "Yes";
ds[7].date = "2026-11-04";
const run = (q) => searchArchive(q, ds, indexQuery);
const hi = await run("Did I ever say hi?");
assert.match(hi.text, /1 first-person/);
assert.equal(hi.ds[0], ds[0]);
assert.equal((await run('"a train pulled"')).ds[0], ds[9]);
assert.equal(
  (await run("How often did I record nightmares in November?")).ds.length,
  1,
);
assert.equal((await run("did I ever say")).ds.length, 0);
assert.equal((await run("predict my future")).ds.length, 0);
assert.equal(
  (await run("water without mentioning the ocean")).ds.includes(ds[6]),
  false,
);
assert.equal((await run("Mira")).ds.includes(ds[10]), false);
assert.equal((await run("swim")).ds.includes(ds[6]), false);
const other = rows.slice(20, 120);
const saved = JSON.stringify(other.map((d) => d.xyz));
position(ds[1], other);
assert.equal(saved, JSON.stringify(other.map((d) => d.xyz)));
assert.deepEqual(rebuild(other), rebuild(other));
assert(communities(other).length > 0);
for (let d of other)
  for (let n of nearest(d, other).filter((n) => n.score > 0.09))
    assert(Object.keys(n.breakdown).length);
const id = pair(ds[1], ds[5]);
assert(!nearest(ds[1], ds, { [id]: "no" }).some((n) => n.x === ds[5]));
assert(nearest(ds[1], ds, { [id]: "yes" })[0].manual);
let cases = [
  ["spiral staircase", [12, 13]],
  ["the line was dead", [4]],
  ["couldn't reach someone", [4, 5]],
  ["train station", [9]],
  ["gardener", [11]],
  ["swimming in water", [7]],
  ["telephone connection failed", [4, 5]],
  ["classmate", [10]],
];
let scores = {};
for (let [q, truth] of cases) {
  let cached;
  for (let method of ["lexical", "semantic", "hybrid"]) {
    const r = await searchArchive(
      q,
      ds,
      async (b) => (cached ??= await indexQuery(b)),
      method,
    );
    let top = r.ds.slice(0, 3).map((d) => ds.indexOf(d)),
      hits = top.filter((i) => truth.includes(i)),
      rank = top.findIndex((i) => truth.includes(i));
    const m = (scores[method] ??= { recall: 0, precision: 0, mrr: 0 });
    m.recall += hits.length / truth.length / cases.length;
    m.precision += hits.length / 3 / cases.length;
    m.mrr += (rank < 0 ? 0 : 1 / (rank + 1)) / cases.length;
    console.log(q, method, top.join(","));
  }
}
console.table(scores);
