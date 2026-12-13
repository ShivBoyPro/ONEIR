import fs from "node:fs";
const read = (f) => fs.readFileSync(f, "utf8");
fs.mkdirSync("site", { recursive: true });
let script = ["graph", "field", "icons", "fiction", "extended"]
  .map((f) =>
    read((f === "field" ? "Hybrid/" : "public/") + f + ".js")
      .replace(/^import .*$/gm, "")
      .replace("export default ", "const " + f + "=")
      .replace(/^export /gm, ""),
  )
  .join("\n;\n");
script +=
  "\n;const archiveStats=(()=>{" +
  read("public/reports.js")
    .replace(/^import .*$/gm, "")
    .replace(/^export /gm, "") +
  "\nreturn {report,ask}})();";
fs.writeFileSync(
  "site/hybrid.html",
  `<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width, initial-scale=1,viewport-fit=cover"><title>ONEIR · Dream archive</title><style>${read("Hybrid/design.css")}</style><body><main></main><dialog></dialog><script type=module>${script}
;${read("Hybrid/interface.js")}</script></body></html>`,
);
