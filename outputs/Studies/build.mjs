import fs from "node:fs";
const read = (f) => fs.readFileSync(f, "utf8");
fs.mkdirSync("site", { recursive: true });
let script = ["graph", "field", "icons", "fiction", "extended"]
  .map((f) =>
    read("public/" + f + ".js")
      .replace(/^import .*$/gm, "")
      .replace("export default ", "const " + f + "=")
      .replace(/^export /gm, ""),
  )
  .join("\n;\n");
fs.writeFileSync(
  "site/index.html",
  `<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width, initial-scale=1,viewport-fit=cover"><title>ONEIR · Interface studies</title><style>${read("study.css")}</style><body><main></main><dialog></dialog><script type=module>${script}
;${read("study.js")}</script></body></html>`,
);
