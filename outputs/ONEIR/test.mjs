import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { analyze, position } from "./analysis.mjs";
import { ask, report } from "./public/reports.js";

const base = fs.mkdtempSync(path.join(os.tmpdir(), "oneir-"));
process.env.ONEIR_HOME = base;
process.env.ONEIR_EXTERNAL = base;
process.env.ONEIR_SECRET = "synthetic test passphrase";
const s = await import("./storage.mjs");
assert.throws(s.open);
assert.ok(!fs.existsSync(s.file));
s.create("Synthetic");
s.open();
assert.equal(s.db.prepare("pragma user_version").get().user_version, 2);
const first = "  I swam in the ocean.\n\n  My friend Ada was there.\n";
const old = {
  id: "one",
  date: "2025-12-09",
  text: first,
  time: "",
  people: "Ada",
  correction: "Two friends share the name Ada.",
};
const current = {
  ...old,
  text: first + "I reached the shore.",
  nightmare: "No",
  vivid: "4",
  v: 2,
};
const next = {
  id: "two",
  date: "2025-12-10",
  text: "I went swimming near the beach.",
  time: "",
  nightmare: "Yes",
  v: 1,
};
const lexical = await analyze(current, [], {});
const nextAnalysis = await analyze(next, [current], {});
assert.equal(nextAnalysis.memory[0].correction, current.correction);
assert.ok(lexical.observations.every((o) => current.text.includes(o.excerpt)));
assert.deepEqual(position(old, []), [0, 0, 0]);
const issue = report([next, current], "2025-12-01", "2025-12-31", () => []);
assert.equal(issue.sample.length, 2);
assert.deepEqual(issue.rows.find((r) => r.label === "Nightmare").ids, ["two"]);
assert.equal(
  ask(
    "first record ocean",
    [next, current],
    () => [],
    () => [],
    "2025-12-12",
  ).ds[0].id,
  "one",
);
s.transaction(() => {
  s.run(
    "insert into draft values(?,?)",
    "new",
    JSON.stringify({ v: 0, data: { text: "Unfinished fragment" } }),
  );
  for (const [d, v] of [
    [old, 1],
    [current, 2],
    [next, 1],
  ])
    s.run(
      "insert into revision values(?,?,?,?,?)",
      d.id,
      v,
      d.date,
      JSON.stringify(d),
      "[0,0,0]",
    );
  s.run(
    "insert into analysis(id,v,status,result) values(?,?,?,?)",
    "one",
    2,
    "done",
    JSON.stringify(lexical),
  );
  s.run("insert into analysis(id,v,status) values(?,?,?)", "two", 1, "queued");
  s.run("insert into report values(?,?)", "report", JSON.stringify(issue));
});
s.backup();
const expected = JSON.stringify(s.dump());
fs.writeFileSync(path.join(base, "test.json"), expected);
const copies = [
  "test.json",
  "backups/" + s.copies()[0],
  s.copies()[0] + ".enc",
];
for (const [index, source] of copies.entries()) {
  const dest = path.join(base, "restore-" + index);
  const child = spawnSync(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      `import * as s from './storage.mjs';
   if(process.argv[1])s.restore(process.argv[1]);
   s.open();console.log(JSON.stringify(s.dump()));`,
      path.join(base, source),
    ],
    { env: { ...process.env, ONEIR_HOME: dest } },
  );
  assert.equal(child.status, 0, child.stderr.toString());
  assert.equal(child.stdout.toString().trim(), expected);
}
assert.throws(() => s.restore(path.join(base, "test.json")));
s.db.close();
fs.renameSync(s.file, s.file + ".preserved");
assert.throws(s.open);
assert.ok(!fs.existsSync(s.file));
fs.renameSync(s.file + ".preserved", s.file);
s.open();
assert.equal(JSON.stringify(s.dump()), expected);
s.db.close();
console.log(
  "Passed: exact narrative preservation, migrations, pending jobs, corrections, deterministic counts, JSON/SQLite/encrypted restore and missing database protection.",
);
