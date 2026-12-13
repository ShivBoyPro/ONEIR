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
  `<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width, initial-scale=1,viewport-fit=cover"><title>ONEIR · Dream archive</title><style>${read("Hybrid/design.css")} @font-face{font-family:Archive;src:url(data:font/woff2;base64,${fs.readFileSync("public/inter.woff2").toString("base64")}) format("woff2");font-weight:100 900}${read("Hybrid/Explore/optics.css")}</style><body><main></main><dialog></dialog><script type=module>${script}
;${read("Hybrid/Explore/optics.js")};${read("Hybrid/interface.js")}</script></body></html>`,
);
