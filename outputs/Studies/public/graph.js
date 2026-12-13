export const groups = {
  Water:
    "ocean oceans sea seas wave waves river lake beach shore pool swim swimming swam water underwater tide flood",
  Flight: "flying fly flew floating floated soaring wings flight",
  Travel:
    "train car airport journey bus plane trip station driving drove road travel",
  School: "school classroom teacher exam homework college university",
  Home: "house home kitchen bedroom apartment garden",
  Pursuit: "chase chased chasing escape escaping hiding fled pursued",
  Family:
    "mother father mom dad sister brother parent parents grandmother grandfather",
  Falling: "fall fell falling dropped",
  Nature: "trees forest woods mountain mountains meadow flowers grass",
  Work: "office meeting boss colleague job work",
  Loss: "lost missing disappear disappeared forgot",
  Time: "late clock watch deadline time",
};
export const split = (s) => [
  ...new Set(
    (s || "")
      .split(",")
      .map((x) => x.trim().toLowerCase())
      .filter(Boolean),
  ),
];
export function words(text) {
  return [...new Set(text.toLowerCase().match(/[\p{L}]{3,}/gu) || [])].filter(
    (w) =>
      !"the was had and that this then were there with but for dream about from when could into some just very not like out they she him her his myself through after while before all did saw felt suddenly one where what who how would you our again being went back looked have been something seemed their them"
        .split(" ")
        .includes(w),
  );
}
export function concepts(d) {
  let w = new Set(words(d.text));
  return Object.keys(groups).filter((k) =>
    groups[k].split(" ").some((t) => w.has(t)),
  );
}
export const keys = [
  "people",
  "places",
  "objects",
  "themes",
  "during",
  "after",
];
export function vector(d) {
  let v = new Map();
  for (let t of words(d.text + " " + (d.title || ""))) v.set(t, 1);
  for (let k of concepts(d)) v.set("~" + k, 2.5);
  for (let k of keys) for (let t of split(d[k])) v.set(k + ":" + t, 3);
  let n = Math.hypot(...v.values()) || 1;
  return Object.fromEntries([...v].map(([k, x]) => [k, x / n]));
}

const events = {
  "failed contact":
    /couldn.t reach|no answer|line was dead|unanswered|wouldn.t connect/i,
  "missed departure": /missed (?:my|the) (?:bus|train|flight)|left without me/i,
  "lost route": /lost my way|couldn.t find (?:my|the) way|walked in circles/i,
  returning: /came back|returned to|back at/i,
};
export const pair = (a, b) => [a.id, b.id].sort().join("|");
const memo = new WeakMap();
function traits(d) {
  const signature = [d.text, ...keys.map((k) => d[k])].join("\\0");
  const saved = memo.get(d);
  if (saved?.signature === signature) return saved.m;

  const m = new Map();
  for (const [i, k] of keys.entries())
    for (const t of split(d[k]))
      m.set(k + " · " + t, [0.25, 0.27, 0.2, 0.17, 0.1, 0.08][i]);
  for (const t of concepts(d)) m.set("Motif · " + t, 0.14);
  for (let [k, re] of Object.entries(events))
    if (re.test(d.text)) m.set("Event · " + k, 0.32);
  memo.set(d, { signature, m });
  return m;
}
export function nearest(d, all, decisions = {}) {
  const a = traits(d);
  return all
    .filter((x) => x.id !== d.id)
    .map((x) => {
      const b = traits(x),
        shared = [...a.keys()].filter((k) => b.has(k));
      let decision = decisions[pair(d, x)],
        manual =
          decision === "yes" ||
          split(x.links).includes(d.id) ||
          split(d.links).includes(x.id);
      let cosine =
        d.embedding?.length && d.embedding.length === x.embedding?.length
          ? d.embedding.reduce((s, v, i) => s + v * x.embedding[i], 0)
          : 0;
      let semantic = cosine > 0.72;
      let breakdown = Object.fromEntries(shared.map((k) => [k, a.get(k)]));
      if (semantic)
        breakdown["Description similarity"] = Math.min(
          0.38,
          (cosine - 0.62) * 1.25,
        );
      if (manual) breakdown["Confirmed"] = 2;
      return {
        x,
        shared,
        semantic,
        manual,
        cosine,
        breakdown,
        rejected: decision === "no",
        score: Object.values(breakdown).reduce((a, b) => a + b, 0),
      };
    })
    .filter((n) => !n.rejected)
    .sort((a, b) => b.score - a.score);
}
// Stable local communities from bounded, reciprocal neighbors in a typed posting index.
export function communities(ds, decisions = {}) {
  let buckets = new Map(),
    links = new Map(),
    parents = new Map();
  for (const d of ds) {
    parents.set(d, d);
    for (const k of traits(d).keys()) {
      if (!buckets.has(k)) buckets.set(k, []);
      buckets.get(k).push(d);
    }
  }
  for (let d of ds) {
    let pool = new Set();
    for (let k of traits(d).keys()) {
      let group = buckets.get(k),
        i = group.indexOf(d);
      for (let x of group.slice(Math.max(0, i - 6), i + 7)) pool.add(x);
    }
    links.set(
      d,
      nearest(d, [...pool], decisions)
        .filter((n) => n.score >= 0.24)
        .slice(0, 4)
        .map((n) => n.x),
    );
  }
  function root(d) {
    while (parents.get(d) !== d) d = parents.get(d);
    return d;
  }
  for (let [d, ns] of links)
    for (let x of ns)
      if (ns.includes(x) && links.get(x).includes(d))
        parents.set(root(d), root(x));
  let result = new Map();
  for (let d of ds) {
    let r = root(d);
    if (!result.has(r)) result.set(r, []);
    result.get(r).push(d);
  }
  return [...result.values()]
    .filter((g) => g.length >= 2)
    .map((group) => {
      let counts = new Map();
      for (let d of group)
        for (let k of traits(d).keys()) counts.set(k, (counts.get(k) || 0) + 1);
      let [key, count] = [...counts].sort((a, b) => b[1] - a[1])[0];
      return { group, key, count };
    });
}

// Simultaneous bounded relaxation. Keep isolated nodes at their recorded positions.
export function rebuild(ds, decisions) {
  const points = Object.fromEntries(ds.map((d) => [d.id, d.xyz]));
  const patch = {};
  for (const g of communities(ds, decisions)) {
    for (const d of g.group) {
      const close = nearest(d, g.group, decisions)
        .filter((n) => n.score >= 0.24)
        .slice(0, 5);
      const total = close.reduce((s, n) => s + n.score, 0);
      if (total)
        patch[d.id] = points[d.id].map(
          (v, i) =>
            0.68 * v +
            (0.32 *
              close.reduce((s, n) => s + n.score * points[n.x.id][i], 0)) /
              total,
        );
    }
  }
  return { ...points, ...patch };
}
