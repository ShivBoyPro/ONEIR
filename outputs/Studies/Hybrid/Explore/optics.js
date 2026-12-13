// A fixed photographic exposure behind the interactive canvases. The signed
// distance to a folded sheet controls scatter on either side of its edge.
function expose(world) {
  const film = document.createElement("canvas"),
    grain = document.createElement("canvas");
  film.className = "film";
  grain.className = "grain";
  world.prepend(film, grain);
  for (const el of [film, grain]) el.setAttribute("aria-hidden", "true");
  const noise = grain.getContext("2d");
  grain.width = grain.height = 256;
  const tile = noise.createImageData(256, 256);
  let seed = 1021;
  for (let i = 0; i < tile.data.length; i += 4) {
    seed = (1664525 * seed + 1013904223) >>> 0;
    tile.data.fill(seed >>> 24, i, i + 3);
    tile.data[i + 3] = 255;
  }
  noise.putImageData(tile, 0, 0);
  world.style.setProperty("--grain", "url(" + grain.toDataURL() + ")");
  grain.remove();
  let key;
  const paint = () => {
    const light = document.body.classList.contains("light"),
      narrow = innerWidth < 760;
    if (key === light + ":" + narrow) return;
    key = light + ":" + narrow;
    const w = (film.width = narrow ? 400 : 960),
      h = (film.height = narrow ? 800 : 600);
    const ctx = film.getContext("2d"),
      image = ctx.createImageData(w, h);
    const bell = (v) => Math.exp(-v * v);
    for (let j = 0, k = 0; j < h; j++) {
      const y = j / h;
      for (let i = 0; i < w; i++, k += 4) {
        const x = i / w,
          u = narrow ? x * 0.81 + 0.04 : x;
        const curve =
          0.705 +
          0.6 * u -
          0.13 * Math.cos(u * 9 + 0.46) -
          0.076 * Math.exp(-u * 19) +
          0.02 * Math.sin(17 * u);
        const d = y - curve,
          focus = 0.035 + 0.19 * u + 0.04 * Math.sin(9 * u);
        const arc = bell((u - 0.04) / 0.28);
        const ember = arc * bell(d / (focus + (d < 0 ? 0.13 : 0.018)));
        const rim = arc * bell((d + 0.012) / (focus * 0.43));
        const fold =
          bell(
            (d - 0.13 + 0.055 * Math.sin(19 * u + 0.4)) / (0.064 + 0.45 * u),
          ) * bell((u - 0.11) / 0.185);
        const veil =
          bell((y - 0.945 + 0.09 * Math.sin(6 * u + 0.3)) / 0.114) *
          bell((u - 0.42) / 0.26);
        const flood = bell((u - 0.26) / 0.3) * bell((d + 0.05) / 0.21);
        const shadow = bell((d - 0.14) / 0.13) * arc;
        const top =
          bell((x - 0.91 + 0.29 * y + 0.055 * Math.sin(8 * y)) / 0.18) *
          bell((y + 0.06) / 0.31);
        const silver =
          bell((x - 0.95 + 0.31 * y) / 0.32) * bell((y + 0.08) / 0.45);
        const edge =
          bell((x - 0.95 + 0.49 * y + 0.04 * Math.sin(7 * y)) / 0.085) *
          bell(y / 0.21);
        const glow = 0.45 * top + 0.5 * silver + 0.3 * edge;
        const ambient = bell((x - 0.39) / 0.55) * bell((y - 0.91) / 0.52);
        const a = narrow ? 0.69 : 1;
        if (light) {
          image.data[k] = 238 + 10 * flood - 23 * glow - 13 * shadow;
          image.data[k + 1] =
            236 -
            16 * fold -
            22 * veil -
            72 * ember -
            24 * flood +
            24 * rim -
            25 * glow -
            28 * shadow;
          image.data[k + 2] =
            228 -
            22 * fold -
            28 * veil -
            116 * ember -
            51 * flood +
            30 * rim -
            24 * glow -
            32 * shadow;
        } else {
          image.data[k] =
            9 +
            ambient * 11 +
            a *
              (fold * 36 +
                veil * 31 +
                ember * 121 +
                rim * 53 +
                flood * 55 +
                shadow * 32) +
            glow * 69;
          image.data[k + 1] =
            10 +
            ambient * 6 +
            a *
              (fold * 7 +
                veil * 9 +
                ember * 41 +
                rim * 39 +
                flood * 13 +
                shadow * 5) +
            glow * 69;
          image.data[k + 2] =
            10 +
            ambient * 5 +
            a * (veil * 3 + ember * 11 + rim * 23 + flood * 4) +
            glow * 56;
        }
        image.data[k + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
  };
  paint();
  const watcher = new MutationObserver(() =>
    world.isConnected ? paint() : watcher.disconnect(),
  );
  watcher.observe(document.body, {
    attributes: true,
    attributeFilter: ["class"],
  });
  const narrow = matchMedia("(max-width:759px)");
  narrow.onchange = paint;
  const nav = document.querySelector("nav");
  // The lower wall reflects a shortened, defocused copy of each engraving.
  for (const svg of nav.querySelectorAll("svg")) {
    const copy = svg.cloneNode(true);
    copy.classList.add("reflection");
    svg.after(copy);
  }
  nav.onpointermove = (e) => {
    if (!reduce.matches)
      nav.style.setProperty(
        "--glint",
        e.clientX - nav.getBoundingClientRect().left + "px",
      );
  };
  return () => {
    watcher.disconnect();
    narrow.onchange = null;
  };
}
