# ONEIR

A local-first dream journal for macOS with a spatial map, private search and a fictional demonstration archive.

## Run the application

With Node.js 22.13 or newer, run these commands from the repository root.

```sh
cd outputs/ONEIR
node server.mjs
```

Open [ONEIR](http://127.0.0.1:4731) or [the isolated demo](http://127.0.0.1:4731/#demo). See the [application guide](outputs/ONEIR/README.md) for the optional Apple embedding helper and backup instructions. Run `node test.mjs` from the application folder to test storage and recovery with temporary data.

## Explore the UI studies

Open [hybrid.html](outputs/Studies/site/hybrid.html) locally in a browser. The study is read-only and includes fictional records. [Source and review notes](outputs/Studies/Hybrid/README.md) · [Earlier designs](outputs/Studies/README.md)

```sh
cd outputs/Studies
node assemble.mjs
```

The repository excludes personal archives, device credentials, TLS certificates, backups and compiled macOS helpers. The sample narratives in dreams.txt supply the fictional demo.
