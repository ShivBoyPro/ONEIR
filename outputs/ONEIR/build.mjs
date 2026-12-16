import { build } from "esbuild";
import tailwind from "tailwindcss";
import postcss from "postcss";
import { readFile, readdir, writeFile, mkdir, copyFile } from "node:fs/promises";
const demo = process.argv.includes("--fictional");
const dir = demo ? "dist-fictional" : "public";
await mkdir(dir, { recursive: true });
const assets = [
  "index.html",
  "extended.js",
  "style.css",
  "inter.woff2",
  "cormorant-garamond.woff2",
];
if (demo) {
  const allowed = new Set([
    ...assets,
    "oneir.js",
    "cobe-map.png",
    "utilities.css",
    "_headers",
    "notices.txt",
  ]);
  for (const item of await readdir(dir, { withFileTypes: true })) {
    if (!item.isFile() || !allowed.has(item.name))
      throw Error("Unapproved public file: " + item.name);
  }
  await copyFile("THIRD-PARTY.txt", dir + "/notices.txt");
}
const css = await postcss([
  tailwind({
    theme: {
      extend: {
        animation: {
          "flip-text": "flip-text .34s cubic-bezier(.22,.7,.2,1) both",
        },
      },
    },
    content: ["./components/ui/*.tsx", "!./components/ui/warp-carousel.tsx"],
    corePlugins: { preflight: false },
  }),
]).process("@tailwind utilities;", { from: undefined });
await writeFile(dir + "/utilities.css", css.css);
await build({
  entryPoints: ["public/app.js"],
  bundle: true,
  // Keep COBE's exact embedded land texture while honoring self-only image CSP.
  plugins: [{
    name: "local-cobe-texture",
    setup(builder) {
      builder.onLoad({filter:/cobe\/dist\/index\.esm\.js$/},async ({path})=>{
        const source=await readFile(path,"utf8");
        const texture=source.match(/data:image\/png;base64,([a-z0-9+/=]+)/i);
        if (!texture) throw new Error("COBE texture missing");
        await writeFile(dir+"/cobe-map.png",Buffer.from(texture[1],"base64"));
        return {contents:source.replace(texture[0],"/cobe-map.png"),loader:"js"};
      });
    }
  }],
  external: ["./extended.js"],
  minify: true,
  format: "esm",
  target: "es2022",
  outfile: dir + "/oneir.js",
  legalComments: "inline",
  define: { PUBLIC_DEMO: String(demo), "process.env.NODE_ENV": '"production"' },
});
if (demo) {
  for (const file of assets) await copyFile("public/" + file, dir + "/" + file);
  await writeFile(
    dir + "/_headers",
    "/*\n  Content-Security-Policy: default-src 'self'; connect-src 'none'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'none'\n  Referrer-Policy: no-referrer\n  Cache-Control: no-cache\n",
  );
}
