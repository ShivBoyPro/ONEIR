import seed from "./fiction.js";
import { report } from "./reports.js";
import { split, nearest } from "./graph.js";
const size = Number(location.hash.slice(5)) || 30;
if ([100, 300, 1000].includes(size))
  seed.push(...(await import("./extended.js")).default.slice(0, size - 30));
let db;
function open() {
  return new Promise((resolve, reject) => {
    let r = indexedDB.open(
      (typeof PUBLIC_DEMO !== "undefined" && PUBLIC_DEMO
        ? "oneir-studies-cosmos-v1"
        : "oneir-fiction-v1") + (size === 30 ? "" : "-" + size),
      1,
    );
    r.onupgradeneeded = () => r.result.createObjectStore("demo");
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}
export async function demoApi(key, b, buckets) {
  db ??= await open();
  return new Promise((resolve, reject) => {
    let tx = db.transaction("demo", "readwrite"),
      store = tx.objectStore("demo"),
      req = store.get(1),
      out;
    tx.onabort = () => reject(Error("Demo write failed"));
    tx.oncomplete = () => resolve(out);
    req.onsuccess = () => {
      let s = req.result;
      if (!s || key === "reset") {
        let dreams = structuredClone(seed);
        s = {
          dreams,
          prefs: { name: "Demo reader", keep: 30 },
          jobs: [],
          drafts: {},
          versions: {},
          reports: [
            ["2026-07-01", "2026-12-31"],
            ["2026-11-01", "2026-11-30"],
            ["2026-10-01", "2026-10-31"],
          ].map(([a, z]) => report(dreams, a, z, buckets)),
        };
      }
      let d = s.dreams.find((x) => x.id === b.id);
      if (key === "history") {
        const versions = [d, ...(s.versions[d.id] || [])];
        out = {
          versions: versions.map((x) => ({ v: x.v, data: JSON.stringify(x) })),
          jobs: versions
            .filter((x) => x.analysis)
            .map((x) => ({
              v: x.v,
              status: "done",
              result: JSON.stringify(x.analysis),
            })),
        };
        return;
      }
      if (key === "draft") s.drafts[b.slot] = b.data;
      if (key === "discard") delete s.drafts[b.slot];
      if (key === "profile") s.prefs = b;
      if (key === "report") s.reports.unshift(b);
      function revise(x) {
        (s.versions[x.id] ??= []).unshift(structuredClone(x));
        x.v++;
        delete x.analysis;
        delete x.embedding;
      }
      if (key === "tag")
        for (let x of s.dreams.filter((x) => b.ids.includes(x.id))) {
          revise(x);
          x[b.k] = [...split(x[b.k]).filter((v) => v !== b.old), b.name]
            .filter(Boolean)
            .join(", ");
        }
      if (key === "save") {
        if (d) revise(d);
        else {
          let i = s.dreams.length,
            n = nearest(b.data, s.dreams)[0]?.x.xyz || [0, 0, 0];
          d = {
            id: crypto.randomUUID(),
            v: 1,
            xyz: [n[0] + 0.4 * Math.cos(i), n[1] + 0.4 * Math.sin(i), n[2]],
          };
          s.dreams.push(d);
        }
        if (d.text !== b.data.text) delete d.embedding;
        Object.assign(d, b.data);
        delete s.drafts[b.id || "new"];
        s.dreams.sort((a, b) => b.date.localeCompare(a.date));
      }
      store.put(s, 1);
      out = s;
    };
  });
}
