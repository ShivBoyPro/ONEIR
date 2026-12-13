import { communities } from "./graph.js";
// Point sprites and time-based camera damping adapted from Cineverse fb520fe.
function renderer(canvas) {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: false });
  if (!gl) return null;
  const grid =
    !!gl.getExtension("OES_standard_derivatives") &&
    gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT).precision >
      0;
  const program = gl.createProgram();
  for (const [type, src] of [
    [
      gl.VERTEX_SHADER,
      `attribute vec4 point;attribute vec3 tint;varying mediump vec4 col;
 void main(){gl_Position=vec4(point.xy,0.,1.);gl_PointSize=point.z;col=vec4(tint,point.w);}`,
    ],
    [
      gl.FRAGMENT_SHADER,
      `${grid ? "#extension GL_OES_standard_derivatives : enable\nprecision highp float;" : "precision mediump float;"} varying mediump vec4 col;
${
  grid
    ? `uniform vec4 view, lens, pivot, lod;
float ruled(vec2 p){
vec2 footprint=max(fwidth(p),vec2(.00001));
vec2 dist=abs(fract(p-.5)-.5)/footprint;
vec2 ink=(1.-smoothstep(vec2(.05),vec2(1.05),dist))*(1.-smoothstep(vec2(.12),vec2(.6),footprint));
return max(ink.x,ink.y);
}
vec4 ground(){
vec2 screen=gl_FragCoord.xy/view.z-view.xy;
float a=lens.x,b=lens.y;
vec3 forward=vec3(sin(a)*cos(b),sin(b),cos(a)*cos(b));
vec3 right=vec3(cos(a),0.,-sin(a));
vec3 eye=pivot.xyz+lens.z*forward;
vec3 ray=(right*screen.x+cross(forward,right)*screen.y)/view.w-forward;
float t=-eye.y/(abs(ray.y)<.00001?.00001:ray.y);
vec2 uv=(eye+t*ray).xz/lens.w;
float coverage=mix(ruled(uv)*.65+ruled(uv*.2)*.9,ruled(uv*5.)*.65+ruled(uv)*.9,smoothstep(.15,.94,lod.x));
vec2 ax=abs(uv)/max(fwidth(uv),vec2(.0001));
coverage=max(coverage,lod.y*(1.-smoothstep(.1,1.25,min(ax.x,ax.y))));
float fade=step(.001,t)*(1.-smoothstep(1.25,6.,t/lens.z))*smoothstep(.002,.066,abs(ray.y));
return vec4(col.rgb,pivot.w*coverage*fade);
}`
    : ""
}
void main(){${grid ? "if(col.a< -1.5){gl_FragColor=ground();return;}" : ""}if(col.a<0.){gl_FragColor=vec4(col.rgb,-col.a);return;}float d=length(gl_PointCoord-.5);
float aa=${grid ? "max(.025,fwidth(d)*.55)" : ".1"};
gl_FragColor=vec4(col.rgb,col.a*(1.-smoothstep(.37-aa,.37+aa,d)));}`,
    ],
  ]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  for (const [name, size, offset] of [
    ["point", 4, 0],
    ["tint", 3, 16],
  ]) {
    const i = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, size, gl.FLOAT, false, 28, offset);
  }
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(
    gl.SRC_ALPHA,
    gl.ONE_MINUS_SRC_ALPHA,
    gl.ONE,
    gl.ONE_MINUS_SRC_ALPHA,
  );
  return (data, lines, plane) => {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (grid && plane) {
      for (let key of ["view", "lens", "pivot", "lod"])
        gl.uniform4fv(gl.getUniformLocation(program, key), plane[key]);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array(
          [
            [-1, -1],
            [3, -1],
            [-1, 3],
          ].flatMap((x) => [...x, 1, -2, ...plane.tint]),
        ),
        gl.DYNAMIC_DRAW,
      );
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(lines), gl.DYNAMIC_DRAW);
    gl.drawArrays(gl.LINES, 0, lines.length / 7);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.DYNAMIC_DRAW);
    gl.drawArrays(gl.POINTS, 0, data.length / 7);
  };
}
export function field({
  canvas,
  overlay,
  records,
  prefs,
  title,
  related,
  pick,
  review,
}) {
  const paint = renderer(canvas),
    ctx = overlay.getContext("2d"),
    reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let reveal = 0,
    leaving = false,
    w,
    h,
    dpr,
    frame,
    last = 0,
    items = records,
    points = [],
    active,
    hover,
    links = [],
    timeline = false,
    history = [],
    base,
    angle = 0,
    pitch = 0.16,
    yawGoal = 0,
    pitchGoal = 0.16,
    fade = 0,
    mix = 0;
  let emphasis = 0,
    labelFade = new Map(),
    segments = [],
    edge,
    previewOrigin,
    highlights = new Set(),
    flight,
    level = 1,
    clusters = communities(records, prefs.decisions);
  let camera = [0, 0, 1, 0, 0, 0],
    goal = [...camera];
  let layout,
    basePortrait,
    extent,
    pigments,
    colorMode = "place";
  const coords = (d) => layout.pos.get(d);
  const badge = document.createElement("output");
  badge.className = "placeName";
  const regionLayer = document.querySelector("#regions");
  function configure() {
    basePortrait = w < h;
    layout = neighborhoodLayout(
      records,
      clusters,
      basePortrait,
      new URLSearchParams(location.search).get("layout") === "original",
    );
    pigments = mapPigments(records, layout, colorMode);
    extent = Math.max(1, ...records.map((d) => Math.hypot(...coords(d))));
    regionLayer.replaceChildren(badge);
    for (const g of layout.regions) {
      const el = (g.el = document.createElement("button"));
      el.className = "region";
      el.textContent = g.name;
      const count = document.createElement("small");
      count.textContent = g.group.length;
      el.append(count);
      el.setAttribute("aria-label", g.name + ", " + g.group.length + " dreams");
      el.onclick = () => {
        remember();
        stopFlight();
        goal = [
          0,
          0,
          Math.max(
            3.5,
            Math.min(9, (Math.min(w, h) * 0.33) / (g.radius * base)),
          ),
          ...g.center,
        ];
        flight = { from: [...camera], start: performance.now(), ms: 740 };
        schedule();
      };
      regionLayer.append(el);
    }
  }
  function annotate(light) {
    const placed = [];
    ctx.save();
    ctx.font =
      w < 600 ? "500 12px Archive, system-ui" : "500 14px Archive, system-ui";
    const zoomed = layout.regions.find(
      (g) =>
        Math.abs(camera[0]) < w * 0.32 &&
        Math.abs(camera[1]) < h * 0.32 &&
        camera[2] > 2.3 &&
        g.center.every((x, i) => Math.abs(x - camera[3 + i]) < 0.01),
    );
    badge.hidden = !zoomed || !!active || timeline || highlights.size > 0;
    if (!badge.hidden)
      badge.textContent =
        zoomed.name + "  ·  " + zoomed.group.length + " dreams";
    const visible = new Map(points.map((p) => [p.d, p]));
    for (const g of layout.regions) {
      const el = g.el;
      if (timeline || active || highlights.size || camera[2] > 2.3) {
        el.hidden = true;
        continue;
      }
      const group = g.group
        .map((d) => visible.get(d))
        .filter((p) => p && p.x > 0 && p.x < w && p.y > 0 && p.y < h);
      if (group.length < 2) {
        el.hidden = true;
        continue;
      }
      const xs = group.map((p) => p.x),
        ys = group.map((p) => p.y);
      const width =
        Math.ceil(ctx.measureText(g.name).width) + (w < 600 ? 15 : 42);
      const mid = xs.reduce((a, b) => a + b) / xs.length;
      const gap = w < 600 ? 19 : 22,
        above = Math.min(...ys) - gap,
        below = Math.max(...ys) + gap;
      let best = Infinity,
        y,
        x;
      const preferAbove = w < 600 && below < h * 0.45;
      for (const v of [
        ...(preferAbove ? [above, below] : [below, above]),
        below + 14,
        above - 14,
        below + 30,
        above - 30,
      ]) {
        if (v < 86 || v > h - (w < 760 ? 151 : 99)) continue;
        for (const shift of [0, -18, 18]) {
          const u = Math.max(
            width / 2 + 5,
            Math.min(w - width / 2 - 5, mid + shift),
          );
          if (
            placed.some(
              (q) =>
                Math.abs(u - q.x) < (width + q.width) / 2 + 3 &&
                Math.abs(v - q.y) < 32,
            )
          )
            continue;
          let score =
            Math.abs(shift) / 40 +
            Math.min(Math.abs(v - above), Math.abs(v - below)) / 25;
          for (const p of points)
            if (Math.abs(p.y - v) < 15 && Math.abs(p.x - u) < width / 2)
              score++;
          if (score < best) {
            best = score;
            y = v;
            x = u;
          }
          if (!best) break;
        }
        if (!best) break;
      }
      el.hidden = y === undefined || best > (w < 600 ? 5 : 2.5);
      if (el.hidden) continue;
      placed.push({ x, y, width });
      el.style.transform =
        "translate3d(" + x + "px," + y + "px,0) translate(-50%,-50%)";
      el.style.color =
        colorMode === "place"
          ? "rgb(" +
            pigments
              .get(g.group[0])
              [Number(light)].map((x) => Math.round(x * 255))
              .join(",") +
            ")"
          : "var(--fg)";
    }
    ctx.restore();
    return placed;
  }
  function project([x, y, z], compass = false) {
    if (!compass) {
      x -= camera[3];
      y -= camera[4];
      z -= camera[5];
    }
    const u = x * Math.cos(angle) - z * Math.sin(angle),
      v = x * Math.sin(angle) + z * Math.cos(angle);
    const ratio = compass
      ? 0
      : ((v * Math.cos(pitch) + y * Math.sin(pitch)) * camera[2]) /
        (extent * 5);
    if (ratio > 0.975) return [-1e6, -1e6];
    const scale = base / (1 - ratio);
    return [u * scale, (v * Math.sin(pitch) - y * Math.cos(pitch)) * scale];
  }
  // Chronological columns. Each mark remains the same record. Vertical slots
  // pack records within a calendar interval, ordered from oldest to newest.
  let inset = 0,
    indexTarget = 0,
    calendar,
    calendarKey = "";
  function calendarAt(scale) {
    const day = 86400000,
      lo = Date.parse(items.at(-1).date),
      hi = Date.parse(items[0].date),
      span = Math.max(1, (hi - lo) / day);
    const step = (w * 0.8 * scale) / span;
    const unit =
      step >= 54 ? "day" : step >= 8 ? "week" : step >= 1.02 ? "month" : "year";
    const key = [unit, w, h, items.length].join("-");
    if (key === calendarKey) return calendar;
    const groups = new Map(),
      dates = new Map();
    for (const d of [...items].reverse()) {
      let t = Date.parse(d.date),
        dt = new Date(t);
      if (unit === "week") t -= ((dt.getUTCDay() + 6) % 7) * day;
      if (unit === "month")
        t = Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), 1);
      if (unit === "year") t = Date.UTC(dt.getUTCFullYear(), 0, 1);
      if (!groups.has(t)) groups.set(t, []);
      groups.get(t).push(d);
    }
    const max = Math.max(...Array.from(groups.values(), (g) => g.length));
    const columns = Math.max(
      1,
      Math.ceil(max / Math.max(10, Math.floor((h * 0.38) / 11))),
    );
    const stride = Math.min(
        13,
        (h * 0.38) / Math.ceil(max / columns),
        unit === "year"
          ? (w * 0.68) / Math.max(1, groups.size - 1) / columns
          : 13,
        (w * 0.18) / columns,
      ),
      rows = Math.ceil(max / columns);
    const baseY = Math.min(h * 0.67, h * 0.5 + ((rows - 1) * stride) / 2);
    const start = [...groups.keys()][0],
      end = [...groups.keys()].at(-1);
    let ticks = [];
    for (const [t, group] of groups) {
      const x =
        end === start ? 0 : ((t - start) / (end - start) - 0.5) * w * 0.8;
      const label = new Date(t).toLocaleDateString("en-US", {
        timeZone: "UTC",
        ...(unit === "year"
          ? { year: "numeric" }
          : unit === "month"
            ? { month: "short", year: "2-digit" }
            : { month: "short", day: "numeric" }),
      });
      ticks.push({
        x,
        label,
        count: group.length,
        height: Math.ceil(group.length / columns) * stride,
      });
      group.forEach((d, i) =>
        dates.set(d, {
          x,
          offset:
            ((i % columns) - (Math.min(columns, group.length) - 1) / 2) *
            stride,
          y: baseY - h / 2 - Math.floor(i / columns) * stride,
        }),
      );
    }
    calendarKey = key;
    return (calendar = { dates, ticks, unit, stride, baseY });
  }
  function location(d, i, z = camera[2]) {
    const xy = project(coords(d));
    if (!mix) return xy;
    const p = calendarAt(z).dates.get(d);
    return [
      xy[0] * (1 - mix) + (p.x + p.offset / z) * mix,
      xy[1] * (1 - mix) + (p.y / z) * mix,
    ];
  }
  function drawCalendar(dx, dy, z, ink) {
    const { unit, ticks, baseY } = calendarAt(z);
    const baseline = baseY + dy + 17;
    ctx.save();
    ctx.strokeStyle = ink;
    ctx.fillStyle = ink;
    ctx.font = "450 13px Archive, system-ui";
    ctx.textAlign = "left";
    ctx.globalAlpha = 0.72 * mix;
    ctx.fillText("By " + unit + "   ·   One dot per dream", 24, 105);
    ctx.textAlign = "center";
    ctx.globalAlpha = 0.18 * mix;
    ctx.beginPath();
    ctx.moveTo(0, baseline);
    ctx.lineTo(w, baseline);
    ctx.stroke();
    let prev = -100;
    for (const tick of ticks) {
      const x = w / 2 + dx + tick.x * z;
      if (x < 20 || x > w - 20) continue;
      ctx.globalAlpha = 0.28 * mix;
      ctx.beginPath();
      ctx.moveTo(x, baseline);
      ctx.lineTo(x, baseline + 6);
      ctx.stroke();
      if (x - prev < (w < 550 ? 65 : 78)) continue;
      prev = x;
      ctx.globalAlpha = 0.82 * mix;
      ctx.fillText(tick.label, x, baseline + 26);
      if (tick.count > 1)
        ctx.fillText(String(tick.count), x, baseline - 25 - tick.height);
    }
    ctx.restore();
  }

  function guides(dx, dy, z, light) {
    const lines = [],
      c = light ? 0 : 1,
      R = extent * 1.17;
    function vertex(v, a) {
      let [x, y] = project(v);
      lines.push(
        (2 * (x * z + dx)) / w,
        (-2 * (y * z + dy)) / h,
        1,
        -Math.max(0.00001, a * (1 - mix)),
        c,
        c,
        c,
      );
    }
    for (let i = 0; i < 3; i++) {
      let unit = [0, 0, 0];
      unit[i] = 1;
      if (prefs.axes !== "Off") {
        if (i === 1)
          for (let j = -10; j < 10; j++)
            for (let k of [j, j + 1])
              vertex(
                unit.map((x) => (x * k * R) / 10),
                (0.028 + fade * 0.052) * (1 - Math.abs(k / 10) ** 4),
              );
        const [x, y] = project(unit.map((x) => x * R));
        ctx.globalAlpha = (0.23 + fade * 0.38) * (1 - mix);
        ctx.fillText("XYZ"[i], x * z + w / 2 + dx, y * z + h / 2 + dy);
      }
      if (prefs.indicator !== "Off" && h > 440) {
        let [x, y] = project(unit, true);
        x = (x / base) * 25;
        y = (y / base) * 25;
        ctx.font = "500 11px Archive, system-ui";
        ctx.globalAlpha = 0.81 * (1 - mix);
        ctx.beginPath();
        ctx.moveTo(58 + prefs.rail, w < 760 ? 112 : h - 127);
        ctx.lineTo(58 + prefs.rail + x, (w < 760 ? 112 : h - 127) + y);
        ctx.strokeStyle = ctx.fillStyle;
        ctx.stroke();
        ctx.fillText(
          "XYZ"[i],
          58 + prefs.rail + x * 1.45,
          (w < 760 ? 116 : h - 123) + y * 1.45,
        );
      }
    }
    ctx.globalAlpha = 1;
    return lines;
  }

  function draw(now) {
    const t = reduced.matches
      ? 1
      : 1 - Math.exp(-Math.min(40, now - last || 16) / 85);
    last = now;
    const damp = (v, end) =>
      Math.abs(v - end) < 0.0005 ? end : v + (end - v) * t;
    reveal = reduced.matches
      ? Number(!!active && !leaving)
      : leaving
        ? damp(reveal, 0)
        : active
          ? Math.min(1, reveal + t * 0.29)
          : 0;
    if (leaving && !reveal) {
      leaving = false;
      active = null;
      links = [];
    }
    angle = damp(angle, yawGoal);
    pitch = damp(pitch, pitchGoal);
    mix = damp(mix, Number(timeline));
    fade = reduced.matches || fade < 0.001 ? 0 : fade * (1 - t * 0.34);
    if (flight) {
      const u = reduced.matches
          ? 1
          : Math.min(1, Math.max(0, (now - flight.start) / flight.ms)),
        k = u * u * u * (10 + u * (-15 + 6 * u));
      camera = flight.from.map((x, i) =>
        i === 2
          ? Math.exp(Math.log(x) * (1 - k) + Math.log(goal[i]) * k)
          : x + (goal[i] - x) * k,
      );
      if (u === 1) {
        flight = null;
        camera = [...goal];
      }
    } else
      camera = camera.map((x, i) =>
        Math.abs(goal[i] - x) < 0.0004 ? goal[i] : x + (goal[i] - x) * t,
      );
    inset = damp(inset, indexTarget);
    const [pan, dy, z] = camera,
      dx = pan + inset;

    level = z < 1.55 ? 1 : z < (items.length > 100 ? 3.3 : 2.3) ? 2 : 3;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const light = getComputedStyle(document.body).color === "rgb(24, 24, 24)",
      ink = light ? "#181818" : "#eaeaea";
    ctx.font = "13px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = ink;
    const lines = guides(dx, dy, z, light);
    points = items.map((d, i) => {
      let [x, y] = location(d, i, z);
      return { d, x: x * z + w / 2 + dx, y: y * z + h / 2 + dy };
    });
    const occupied = annotate(light);
    segments = [];
    emphasis = damp(emphasis, Number(!!hover || !!active));
    if (emphasis !== Number(!!hover || !!active)) schedule();
    const focus = points.find((p) => p.d === (active || hover)),
      connected = new Set(links.map((l) => l.x));
    if (focus && !timeline)
      for (const n of links) {
        const q = points.find((p) => p.d === n.x);
        if (!q) continue;
        if (q.x < -10000 || focus.x < -10000) continue;
        ctx.strokeStyle = n.manual
          ? light
            ? "#8e4900"
            : "#ffc072"
          : n.shared.some((s) => s.startsWith("people"))
            ? light
              ? "#835443"
              : "#edb486"
            : light
              ? "#565656"
              : "#c7c7c7";
        ctx.lineWidth = n.manual ? 2 : 1 + Math.min(0.9, n.score);
        ctx.globalAlpha =
          (active ? Math.max(0, (reveal - 0.22) / 0.78) : 1) * 0.62;
        if (active) segments.push({ a: focus, b: q, n });
        if (edge?.n === n) {
          ctx.globalAlpha = 1;
          ctx.lineWidth = 2.6;
        }
        ctx.setLineDash(n.manual ? [] : n.semantic ? [6, 4] : [2, 5]);
        ctx.beginPath();
        ctx.moveTo(focus.x, focus.y);
        const f = active ? 1 - (1 - reveal) ** 3 : 1;
        ctx.lineTo(
          focus.x + (q.x - focus.x) * f,
          focus.y + (q.y - focus.y) * f,
        );
        ctx.stroke();
      }
    ctx.setLineDash([]);
    ctx.lineWidth = 1;
    ctx.globalAlpha = 1;
    const data = [],
      labels = [];
    for (const p of points) {
      let { x, y, d } = p;
      if (x < -15 || y < -15 || x > w + 15 || y > h + 15) continue;
      let chosen = d === active || d === hover,
        alpha = !chosen && !connected.has(d) ? 0.96 - 0.68 * emphasis : 0.96;
      const rgb = pigments.get(d)[Number(light)];
      let perspective = 1;
      if (!chosen && !timeline) {
        const depth =
          ((coords(d)[0] - camera[3]) * Math.sin(angle) +
            (coords(d)[2] - camera[5]) * Math.cos(angle)) *
            Math.cos(pitch) +
          (coords(d)[1] - camera[4]) * Math.sin(pitch);
        perspective = Math.max(
          0.7,
          Math.min(1.35, 1 + (depth * 0.42) / extent),
        );
        alpha *= Math.min(1, Math.max(0.42, 0.89 + (0.34 * depth) / extent));
      }
      if (highlights.size && !highlights.has(d)) alpha = 0.17;
      if (chosen || highlights.has(d)) {
        ctx.save();
        ctx.strokeStyle = light ? "#303030" : "#eee";
        ctx.shadowColor = ctx.strokeStyle;
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.globalAlpha = d === hover ? 0.88 : 0.54;
        ctx.arc(x, y, chosen ? 14 + (1 - reveal) * 3 : 10, 0, 7);
        ctx.stroke();
        ctx.restore();
      }
      let size = chosen
        ? 14
        : Math.min(
            13,
            (items.length <= 10
              ? 11
              : items.length <= 50
                ? 12
                : w < 550
                  ? 3.6
                  : 6.6) * Math.sqrt(z),
          );
      size *= perspective;
      if (mix && !chosen)
        size += (Math.min(10, calendar.stride * 0.84) - size) * mix;
      data.push((2 * x) / w - 1, 1 - (2 * y) / h, size * dpr, alpha, ...rgb);
      if (!paint) {
        ctx.fillStyle =
          "rgb(" + rgb.map((v) => Math.round(v * 255)).join(",") + ")";
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(x, y, size * 0.42, 0, 7);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      if (chosen) {
        ctx.strokeStyle = ink;
        ctx.beginPath();
        ctx.arc(x, y, 10, 0, 7);
        ctx.stroke();
      }
      if (
        chosen ||
        (!timeline && connected.has(d)) ||
        (!timeline &&
          !active &&
          (highlights.has(d) ||
            level === 3 ||
            items.length < 9 ||
            (level === 2 && labels.length < (w < 550 ? 5 : 14))))
      )
        labels.push(p);
    }
    const distance = (extent * 5) / z;
    paint?.(
      data,
      lines,
      prefs.plane === "Off"
        ? null
        : {
            view: [w / 2 + dx, h / 2 - dy, dpr, base * extent * 5],
            lens: [
              angle,
              pitch,
              distance,
              extent / 6 / Math.pow(5, Math.floor(Math.log(z) / Math.log(5))),
            ],
            lod: [
              Math.log(z) / Math.log(5) - Math.floor(Math.log(z) / Math.log(5)),
              prefs.axes === "Off" ? 0 : 1.95,
              0,
              0,
            ],
            pivot: [
              ...camera.slice(3),
              (Number(prefs.opacity ?? 6) / 100) *
                (1 - mix) *
                (0.49 + 2.2 * fade),
            ],
            tint: light ? [0, 0, 0] : [1, 1, 1],
          },
    );
    // Intermediate scale: name recurring objects of distinct mutual-neighbor
    // components, suppressing ambiguous duplicates.
    if (level === 2 && !focus && !timeline && items.length > 100) {
      const projected = new Map(points.map((p) => [p.d, p])),
        seen = new Set();
      for (const g of layout.regions)
        for (const group of g.children) {
          const names = new Map();
          for (const d of group)
            if (d.objects)
              names.set(d.objects, (names.get(d.objects) || 0) + 1);
          const [caption, count] =
            [...names].sort((a, b) => b[1] - a[1])[0] || [];
          if (
            !caption ||
            count < Math.max(3, group.length * 0.45) ||
            seen.has(caption)
          )
            continue;
          const members = group
            .filter((d) => d.objects === caption)
            .map((d) => projected.get(d))
            .filter((p) => p && p.x > 0 && p.x < w && p.y > 0 && p.y < h);
          if (members.length < 3) continue;
          seen.add(caption);
          const x = members.reduce((s, p) => s + p.x, 0) / members.length;
          labels.unshift({
            x,
            y: Math.max(...members.map((p) => p.y)),
            caption,
            d: members[0].d,
          });
        }
    }
    const nextFade = new Map();
    let revealing = false;
    let used = points
      .filter((p) => p.x >= 0 && p.y >= 0 && p.x < w && p.y < h)
      .map((p) => ({ x: p.x, y: p.y + 4, width: 14 }))
      .concat(occupied);
    if (!timeline) used.push({ x: w / 2, y: h - 65, width: Math.min(w, 540) });
    for (let p of labels.sort(
      (a, b) =>
        Number(b.d === hover || b.d === active) -
        Number(a.d === hover || a.d === active),
    )) {
      if (nextFade.size >= (w < 600 ? 5 : 15) && !focus) break;
      ctx.fillStyle = p.caption ? (light ? "#505050" : "#fef5e5") : ink;
      ctx.font = p.caption
        ? "540 15px Archive, system-ui"
        : p.d === active
          ? "550 16px Archive, system-ui"
          : "450 13px Archive, system-ui";
      if (!p.caption && p.d !== active && p.d !== hover)
        ctx.fillStyle = light ? "#4c4944" : "#e3ddd4";
      let s = p.caption
        ? p.caption[0].toUpperCase() + p.caption.slice(1)
        : title(p.d);
      if (
        !p.caption &&
        p.d !== active &&
        p.d !== hover &&
        level === 3 &&
        s.includes(" · ")
      )
        s = s.split(" · ").at(-1) + " · " + p.d.date;
      if (s.length > 30) s = s.slice(0, 29) + "…";
      let width = ctx.measureText(s).width + 12,
        x = p.x,
        y = p.y + (p.d === active ? 35 : 29);
      if (w < 600) x = Math.max(width / 2 + 8, Math.min(w - width / 2 - 8, x));
      if (
        level === 3 ||
        p.caption ||
        connected.has(p.d) ||
        (w < 600 && items.length <= 50)
      ) {
        const offsets =
          w < 600 && p.y > h / 2 ? [30, -21, 46, -41] : [-22, 30, -41, 46];
        y =
          offsets
            .map((o) => p.y + o)
            .find(
              (v) =>
                v > 85 &&
                v < h - 70 &&
                !used.some(
                  (q) =>
                    Math.abs(q.x - x) < (q.width + width) / 2 &&
                    Math.abs(q.y - v) < 22,
                ),
            ) ?? y;
      }
      if (p.d === active || p.d === hover) {
        ctx.fillStyle = ink;
        ctx.fillText(
          s,
          Math.max(width / 2, Math.min(w - width / 2, x)),
          Math.min(h - 55, y),
        );
        used.push({ x, y, width });
        continue;
      }
      if (
        y > h - 70 ||
        y < 80 ||
        x < width / 2 ||
        x > w - width / 2 ||
        used.some(
          (q) =>
            Math.abs(q.x - x) < (q.width + width) / 2 && Math.abs(q.y - y) < 24,
        )
      )
        continue;
      if ((p.caption || !light) && level !== 1) {
        ctx.strokeStyle = light ? "#fafaf9" : "#0d090890";
        ctx.lineWidth = 4;
        ctx.lineJoin = "round";
        ctx.strokeText(s, x, y);
        ctx.lineWidth = 1;
      }
      const key = p.caption || p.d;
      const visibility = reduced.matches
        ? 1
        : Math.min(1, (labelFade.get(key) || 0) + t * 0.65);
      nextFade.set(key, visibility);
      if (visibility < 1) revealing = true;
      ctx.globalAlpha =
        visibility * (active ? (connected.has(p.d) ? reveal : 0.38) : 1);
      ctx.fillText(s, x, y);
      ctx.globalAlpha = 1;
      used.push({ x, y, width });
    }
    ctx.globalAlpha = 1;
    labelFade = nextFade;
    if (revealing) schedule();
    if (edge && active && !flight) {
      const caption = edge.n.manual
        ? "Confirmed connection"
        : edge.n.shared[0] || "Description similarity";
      ctx.font = "450 13px Archive, system-ui";
      let width = Math.min(w - 20, ctx.measureText(caption).width + 26),
        x = Math.max(width / 2 + 8, Math.min(w - width / 2 - 8, edge.x)),
        y = edge.y - 30;
      ctx.fillStyle = light ? "#ffffff" : "#222";
      ctx.fillRect(x - width / 2, y - 17, width, 32);
      ctx.fillStyle = ink;
      ctx.fillText(caption, x, y + 4, width - 12);
    }
    if (mix && items.length) drawCalendar(dx, dy, z, ink);
    if (
      (active && (leaving || reveal < 1)) ||
      inset !== indexTarget ||
      angle !== yawGoal ||
      pitch !== pitchGoal ||
      fade ||
      mix !== Number(timeline) ||
      camera.some((v, i) => v !== goal[i])
    )
      schedule();
  }
  function schedule() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(draw);
  }
  function center() {
    if (!active) return;
    const sheet = document.querySelector("#reader").getBoundingClientRect();
    const mobile = sheet.width > w * 0.8;
    const radius =
      links
        .map((n) =>
          Math.hypot(...coords(n.x).map((v, i) => v - coords(active)[i])),
        )
        .sort((a, b) => a - b)[2] || extent * 0.55;
    let z = timeline
      ? camera[2]
      : Math.max(
          1.65,
          Math.min(
            5,
            (Math.min(
              mobile ? w : w - sheet.width,
              mobile ? h - sheet.height : h,
            ) *
              0.44) /
              (radius * base),
          ),
        );
    const target = timeline ? calendarAt(z).dates.get(active) : null;
    const [x, y] = target
      ? [target.x + target.offset / z, target.y / z]
      : [0, 0];
    goal = [
      -x * z + (mobile ? 0 : sheet.width * (sheet.left > w / 2 ? -0.5 : 0.5)),
      -y * z - (mobile ? sheet.height * 0.5 - 32 : 0),
      z,
      ...(timeline ? [0, 0, 0] : coords(active)),
    ];
    const travel =
      Math.hypot(...goal.slice(3).map((v, i) => v - camera[i + 3])) / extent;
    flight = {
      from: [...camera],
      start: performance.now(),
      ms: Math.min(
        1350,
        340 + travel * 420 + Math.abs(Math.log(z / camera[2])) * 175,
      ),
    };
  }
  function stopFlight() {
    previewOrigin = null;
    if (flight) {
      flight = null;
      goal = [...camera];
    }
  }
  function resize() {
    w = overlay.clientWidth;
    indexTarget =
      document.body.classList.contains("indexed") && w > 760
        ? document.querySelector("#index").offsetWidth / 2 + 12
        : 0;
    h = overlay.clientHeight;
    dpr = Math.min(2, devicePixelRatio);
    if (!layout || basePortrait !== w < h) configure();
    base = 1;
    const stored = [angle, pitch, camera];
    angle = 0;
    pitch = 0.16;
    camera = [0, 0, 1, 0, 0, 0];
    const projected = records.map((d) => project(coords(d)));
    const rx = Math.max(...projected.map((p) => Math.abs(p[0]))),
      ry = Math.max(...projected.map((p) => Math.abs(p[1])));
    base = Math.min(
      (w * (w < 760 ? 0.414 : 0.41)) / (rx || 1),
      (h / 2 - (w < 760 ? 174 : 138)) / (ry || 1),
    );
    if (base < 1) base = (Math.min(w, h) * 0.31) / extent;
    [angle, pitch, camera] = stored;
    for (let c of [canvas, overlay]) {
      c.width = w * dpr;
      c.height = h * dpr;
    }
    center();
    schedule();
  }
  const hit = (e) => {
    let min = 23,
      result;
    for (const p of points) {
      let n = Math.hypot(e.clientX - p.x, e.clientY - p.y);
      if (n < min) {
        min = n;
        result = p.d;
      }
    }
    return result;
  };
  function zoom(f, x = w / 2, y = h / 2) {
    stopFlight();
    let z = Math.max(0.2, Math.min(timeline ? 420 : 30, goal[2] * f)),
      k = z / goal[2];
    goal = [
      goal[0] * k + (x - w / 2) * (1 - k),
      timeline ? 0 : goal[1] * k + (y - h / 2) * (1 - k),
      z,
      ...goal.slice(3),
    ];
    schedule();
  }
  const pointers = new Map();
  const trail = [];
  let wheelTime = 0;
  function remember() {
    if (active) return;
    trail.push({ goal: [...goal], yawGoal, pitchGoal });
    if (trail.length > 40) trail.shift();
    document.querySelector("#previous").hidden = false;
  }
  let moved = false;
  overlay.onwheel = (e) => {
    e.preventDefault();
    if (!wheelTime || performance.now() - wheelTime > 300) remember();
    wheelTime = performance.now();
    zoom(Math.exp(-e.deltaY * 0.0018), e.clientX, e.clientY);
  };
  overlay.onpointerdown = (e) => {
    stopFlight();
    hover = null;
    if (!active) links = [];
    overlay.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, e);
    moved = pointers.size > 1;
  };
  function edgeHit(e) {
    for (const { a, b, n } of segments) {
      let dx = b.x - a.x,
        dy = b.y - a.y,
        x = e.clientX - a.x,
        y = e.clientY - a.y,
        k = (dx * x + dy * y) / (dx * dx + dy * dy);
      if (k > 0 && k < 1 && Math.hypot(x - k * dx, y - k * dy) < 8)
        return { n, x: e.clientX, y: e.clientY };
    }
  }
  overlay.onpointermove = (e) => {
    let prev = pointers.get(e.pointerId);
    if (!prev) {
      let d = hit(e);
      const prior = edge;
      edge = !d && active ? edgeHit(e) : null;
      if (edge || prior) {
        schedule();
        overlay.style.cursor = edge ? "pointer" : "grab";
      }
      if (d !== hover) {
        hover = d;
        if (!active) links = d ? related(d) : [];
        overlay.style.cursor = d ? "pointer" : "grab";
        schedule();
      }
      return;
    }
    const other = [...pointers.values()].find(
      (p) => p.pointerId !== e.pointerId,
    );
    if (other) {
      const dist = (p) =>
        Math.hypot(p.clientX - other.clientX, p.clientY - other.clientY);
      zoom(dist(e) / Math.max(1, dist(prev)));
    } else {
      let x = e.clientX - prev.clientX,
        y = e.clientY - prev.clientY;
      if (!moved && Math.hypot(x, y) < 4) return;
      if (!moved) remember();
      moved = true;
      if (!e.shiftKey && !timeline) {
        yawGoal += x * 0.007;
        pitchGoal = Math.max(-1.45, Math.min(1.45, pitchGoal + y * 0.006));
        fade = 1;
      } else {
        goal[0] += x;
        if (!timeline) goal[1] += y;
      }
      schedule();
    }
    pointers.set(e.pointerId, e);
  };
  overlay.onpointerup = (e) => {
    pointers.delete(e.pointerId);
    let d = hit(e);
    if (!moved && d) pick(d);
    else if (!moved && active) {
      const hit = edgeHit(e);
      if (hit) review(hit.n.x);
    }
  };
  overlay.onpointercancel = (e) => pointers.delete(e.pointerId);
  overlay.onpointerleave = () => {
    edge = null;
    hover = null;
    if (!active) links = [];
    schedule();
  };
  overlay.onkeydown = (e) => {
    let i = items.indexOf(active);
    if (["[", "]"].includes(e.key) && items.length)
      pick(items[(i + (e.key === "]" ? 1 : -1) + items.length) % items.length]);
    if (e.key === "+" || e.key === "=") zoom(1.3);
    if (e.key === "-") zoom(0.77);
    if (e.key.startsWith("Arrow") && e.shiftKey) {
      e.preventDefault();
      yawGoal += 0.16 * ((e.key === "ArrowRight") - (e.key === "ArrowLeft"));
      pitchGoal += 0.12 * ((e.key === "ArrowDown") - (e.key === "ArrowUp"));
      fade = 1;
      schedule();
      return;
    }
    if (e.key.startsWith("Arrow")) {
      e.preventDefault();
      goal[0] += 40 * ((e.key === "ArrowRight") - (e.key === "ArrowLeft"));
      goal[1] += 40 * ((e.key === "ArrowDown") - (e.key === "ArrowUp"));
      schedule();
    }
  };
  document.fonts.load("500 14px Archive").then(() => {
    if (overlay.isConnected) schedule();
  });
  window.addEventListener("resize", resize);
  resize();
  return {
    zoom(f) {
      remember();
      zoom(f);
    },
    back() {
      stopFlight();
      if (trail.length) ({ goal, yawGoal, pitchGoal } = trail.pop());
      document.querySelector("#previous").hidden = !trail.length;
      schedule();
    },
    select(d) {
      if (!active || leaving)
        history.push({ goal: [...goal], yawGoal, pitchGoal });
      hover = null;
      leaving = false;
      reveal = 0;
      active = d;
      links = related(d);
      center();
      schedule();
    },
    close() {
      stopFlight();
      leaving = true;
      edge = null;
      hover = null;
      if (history.length) {
        ({ goal, yawGoal, pitchGoal } = history.pop());
        flight = { from: [...camera], start: performance.now(), ms: 540 };
      }
      schedule();
    },
    preview(d) {
      if (active || timeline) return;
      previewOrigin ??= [...camera];
      goal = [0, 0, Math.max(1.35, camera[2]), ...coords(d)];
      flight = { from: [...camera], ms: 430, start: performance.now() };
      schedule();
    },
    cancelPreview() {
      if (previewOrigin) {
        flight = null;
        goal = previewOrigin;
        previewOrigin = null;
        schedule();
      }
    },
    highlight(ds) {
      highlights = new Set(ds);
      schedule();
    },
    grid(show) {
      prefs.plane = show ? "On" : "Off";
      schedule();
    },
    frameIndex(show) {
      indexTarget =
        show && w > 760
          ? document.querySelector("#index").offsetWidth / 2 + 12
          : 0;
      schedule();
    },
    filter(ds) {
      items = ds;
      schedule();
    },
    colorBy(mode) {
      colorMode = mode;
      pigments = mapPigments(records, layout, mode);
      const legend = document.querySelector("#key");
      legend.replaceChildren();
      if (mode !== "place") {
        const rows = new Map();
        for (const d of records) {
          const pair = pigments.get(d),
            id = pair[0].join();
          if (!rows.has(id)) rows.set(id, { pair, items: [] });
          rows.get(id).items.push(d);
        }
        for (const { pair, items } of rows.values()) {
          const line = document.createElement("div");
          line.style.setProperty(
            "--dot",
            "rgb(" + pair[0].map((x) => Math.round(x * 255)).join(",") + ")",
          );
          line.style.setProperty(
            "--ink",
            "rgb(" + pair[1].map((x) => Math.round(x * 255)).join(",") + ")",
          );
          line.textContent =
            mode === "time"
              ? items.at(-1).date + " – " + items[0].date
              : !items[0].during ||
                  items.some((d) => d.during !== items[0].during)
                ? "Other or untagged"
                : items[0].during;
          legend.append(line);
        }
      }
      schedule();
    },
    fit() {
      if (timeline) return this.reset();
      stopFlight();
      const saved = camera;
      camera = [0, 0, 1, 0, 0, 0];
      const ps = records.map((d) => project(coords(d)));
      camera = saved;
      const x = Math.max(...ps.map((p) => Math.abs(p[0]))),
        y = Math.max(...ps.map((p) => Math.abs(p[1])));
      const fit = Math.min(
        (w * 0.405) / (x || 1),
        Math.max(h * 0.22, h / 2 - (w < 760 ? 170 : 135)) / (y || 1),
        1,
      );
      goal = [0, 0, fit, 0, 0, 0];
      yawGoal = angle;
      pitchGoal = pitch;
      schedule();
    },
    reset() {
      trail.length = 0;
      document.querySelector("#previous").hidden = true;

      stopFlight();
      yawGoal = 0;
      pitchGoal = 0.16;
      goal = [0, 0, 1, 0, 0, 0];
      schedule();
    },
    toggle() {
      trail.length = 0;
      document.querySelector("#previous").hidden = true;
      timeline = !timeline;
      this.reset();
      return timeline;
    },
    dispose() {
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(frame);
    },
  };
}
