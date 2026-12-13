import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import {
  randomUUID,
  randomBytes,
  scryptSync,
  createCipheriv,
  createDecipheriv,
} from "node:crypto";
process.umask(0o077);
export const root = path.resolve(
    process.env.ONEIR_HOME ||
      path.join(os.homedir(), "Library/Application Support/ONEIR"),
  ),
  file = path.join(root, "archive.sqlite"),
  dir = path.join(root, "backups");
const tables = ["profile", "draft", "revision", "analysis", "report"];
const schema = `CREATE TABLE profile(id TEXT PRIMARY KEY,prefs TEXT NOT NULL);
CREATE TABLE draft(slot TEXT PRIMARY KEY,data TEXT NOT NULL);
CREATE TABLE revision(id TEXT,v INTEGER,created TEXT,data TEXT,xyz TEXT,PRIMARY KEY(id,v));
CREATE TABLE analysis(job INTEGER PRIMARY KEY,id TEXT,v INTEGER,status TEXT,result TEXT,FOREIGN KEY(id,v) REFERENCES revision);
CREATE TABLE report(id TEXT PRIMARY KEY,data TEXT);
PRAGMA user_version=1;`;
const migrations = {
  1: "CREATE INDEX IF NOT EXISTS analysis_revision ON analysis(id,v,job); CREATE INDEX IF NOT EXISTS analysis_pending ON analysis(status,job); PRAGMA user_version=2;",
};
function verify(d) {
  if (
    d.prepare("pragma integrity_check").get().integrity_check !== "ok" ||
    d.prepare("pragma foreign_key_check").get() ||
    ![1, 2].includes(d.prepare("pragma user_version").get().user_version) ||
    d.prepare("select count(*) n from profile").get().n !== 1
  )
    throw Error("Invalid archive");
  for (let t of tables) d.prepare("select * from " + t).get();
}
function inspect(f) {
  let d = new DatabaseSync(f, { readOnly: true });
  try {
    verify(d);
  } finally {
    d.close();
  }
}
export function create(name, rows) {
  fs.mkdirSync(root, { recursive: true });
  if (!rows && fs.readdirSync(root).length)
    throw Error("Archive directory occupied");
  const temp = file + "." + randomUUID();
  let d = new DatabaseSync(temp);
  try {
    d.exec("begin;" + schema);
    if (rows) {
      if (rows.format !== "ONEIR-1") throw Error("Wrong format");
      for (let t of tables) {
        let cols = d
          .prepare("pragma table_info(" + t + ")")
          .all()
          .map((c) => c.name);
        let put = d.prepare(
          "insert into " + t + " values(" + cols.map(() => "?").join() + ")",
        );
        for (let r of rows[t]) {
          for (let k of ["data", "prefs", "xyz", "result"])
            if (cols.includes(k) && r[k] != null) JSON.parse(r[k]);
          put.run(...cols.map((k) => r[k]));
        }
      }
    } else
      d.prepare("insert into profile values(?,?)").run(
        randomUUID(),
        JSON.stringify({ name, keep: 30 }),
      );
    d.exec("commit");
    verify(d);
  } finally {
    d.close();
  }
  fs.linkSync(temp, file);
  fs.unlinkSync(temp);
}
export let db;
export function open() {
  inspect(file);
  db = new DatabaseSync(file);
  db.exec(
    "PRAGMA journal_mode=WAL;PRAGMA synchronous=FULL;PRAGMA busy_timeout=4000;PRAGMA foreign_keys=ON",
  );
  let v = db.prepare("pragma user_version").get().user_version;
  while (migrations[v]) {
    transaction(() => db.exec(migrations[v]));
    v++;
  }
}
export const all = (sql, ...a) => db.prepare(sql).all(...a),
  run = (sql, ...a) => db.prepare(sql).run(...a);
export function transaction(fn) {
  db.exec("begin immediate");
  try {
    let r = fn();
    db.exec("commit");
    return r;
  } catch (e) {
    db.exec("rollback");
    throw e;
  }
}
export function dump() {
  return {
    format: "ONEIR-1",
    ...Object.fromEntries(tables.map((t) => [t, all("select * from " + t)])),
  };
}
export function copies() {
  return fs.existsSync(dir)
    ? fs
        .readdirSync(dir)
        .filter((x) => /^oneir-[0-9TZ.-]+\.sqlite$/.test(x))
        .sort()
    : [];
}
function seal(bytes) {
  let salt = randomBytes(16),
    iv = randomBytes(12),
    c = createCipheriv(
      "aes-256-gcm",
      scryptSync(process.env.ONEIR_SECRET, salt, 32),
      iv,
    );
  return Buffer.concat([salt, iv, c.update(bytes), c.final(), c.getAuthTag()]);
}
export function backup() {
  fs.mkdirSync(dir, { recursive: true });
  let name =
      "oneir-" + new Date().toISOString().replaceAll(":", "-") + ".sqlite",
    dest = path.join(dir, name);
  db.prepare("VACUUM INTO ?").run(dest + ".part");
  inspect(dest + ".part");
  fs.renameSync(dest + ".part", dest);
  if (process.env.ONEIR_EXTERNAL) {
    if (!process.env.ONEIR_SECRET) throw Error("Missing secret");
    fs.writeFileSync(
      path.join(process.env.ONEIR_EXTERNAL, name + ".enc"),
      seal(fs.readFileSync(dest)),
      { flag: "wx" },
    );
  }
  let count = Number(
    JSON.parse(all("select prefs from profile")[0].prefs).keep,
  );
  if (Number.isInteger(count) && count >= 3)
    for (let old of copies().slice(0, -count))
      fs.unlinkSync(path.join(dir, old));
}
export function restore(source) {
  if (fs.existsSync(file))
    throw Error("Restore requires an unused destination");
  if (source.endsWith(".json"))
    return create("", JSON.parse(fs.readFileSync(source)));
  fs.mkdirSync(root, { recursive: true });
  let bytes = fs.readFileSync(source);
  if (source.endsWith(".enc")) {
    let c = createDecipheriv(
      "aes-256-gcm",
      scryptSync(process.env.ONEIR_SECRET, bytes.subarray(0, 16), 32),
      bytes.subarray(16, 28),
    );
    c.setAuthTag(bytes.subarray(-16));
    bytes = Buffer.concat([c.update(bytes.subarray(28, -16)), c.final()]);
  }
  let temp = file + "." + randomUUID();
  fs.writeFileSync(temp, bytes);
  inspect(temp);
  fs.linkSync(temp, file);
  fs.unlinkSync(temp);
}
