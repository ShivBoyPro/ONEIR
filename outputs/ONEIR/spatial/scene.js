import { globeLocations } from "../components/ui/geo-globe";
import { field as originalTimeline } from "../public/field.js";
import { split, concepts } from "../public/graph.js";
import { current } from "./current.js";
import { Vector3 } from "three";
import { addPlane } from "./plane.js";
import { ArchiveGalaxy } from "./framing.js";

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
  const count = records.length;
  if (
    !count ||
    !canvas.getContext("webgl2", {
      antialias: false,
      alpha: false,
      powerPreference: "high-performance",
    })
  ) {
    canvas.dataset.ready = "fallback";
    return originalTimeline({
      canvas,
      overlay,
      records,
      prefs,
      title,
      related,
      pick,
      review,
    });
  }
  const indices = new Map(records.map((d, i) => [d.id, i]));
  const slots = globeLocations(records);
  const points = records.map((d, i) => {
    const keywords = split(d.themes);
    const name = keywords[0] || concepts(d)[0] || "Unclassified";
    const [x3, y3, z3] = slots[i];
    return {
      id: d.id,
      title: title(d),
      category: name[0].toUpperCase() + name.slice(1),
      keywords,
      similar: [],
      x3,
      y3,
      z3,
    };
  });
  const timelineCanvas = document.createElement("canvas");
  timelineCanvas.hidden = true;
  canvas.after(timelineCanvas);
  overlay.hidden = true;
  let timeline;
  let timelineOn = false;
  let selection;
  let subset = records;
  const header = document.querySelector("header");
  const measureHeader = () =>
    document.documentElement.style.setProperty(
      "--masthead-bottom",
      header.getBoundingClientRect().bottom + "px",
    );
  measureHeader();
  const galaxy = new ArchiveGalaxy(canvas, {
    compact: () => innerWidth < 760,
    viewport: () => {
      const top =
        document.querySelector(".searchline").getBoundingClientRect().bottom +
        18;
      const reader = document
        .querySelector("#reader:not([hidden]):not([inert])")
        ?.getBoundingClientRect();
      const bottom = Math.max(
        top + 80,
        Math.min(
          (document.querySelector("footer").getBoundingClientRect().top ||
            innerHeight) - 18,
          innerHeight - 94,
          innerWidth < 760 && reader ? reader.top - 14 : innerHeight,
        ),
      );
      const margin = innerWidth < 760 ? 36 : 64;
      return {
        top,
        bottom,
        left: reader && innerWidth >= 760 ? reader.right + 16 : margin,
        right: innerWidth - margin,
      };
    },
    onSelect: (i) => pick(records[i]),
    onHistory: (n) => {
      const el = document.querySelector("#previous");
      if (el) el.hidden = !n;
    },
    onHover: () => {},
    onIntent: () => {},
    onZoom: () => {
      if (canvas.dataset.ready !== "true") canvas.dataset.ready = "true";
      if (
        window.ONEIR_FRAME_TEST === true &&
        location.hash.startsWith("#demo")
      ) {
        document.dispatchEvent(
          new CustomEvent("archive-frame", { detail: galaxy }),
        );
      }
    },
  });
  galaxy.labelMode = "archive";

  galaxy.renderer.setClearColor(
    getComputedStyle(document.documentElement)
      .getPropertyValue("--spatial")
      .trim(),
  );
  galaxy.load({
    points,
    meta: {},
    stellarField: {
      config: {
        pointSize: count < 100 ? 1.9 : 1.35,
        brightness:
          document.documentElement.dataset.theme === "light" ? 0.55 : 1.4,
      },
    },
  });
  const update = current(galaxy);
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const compass = document.createElement("canvas");
  compass.className = "orientation";
  compass.width = compass.height = 176;
  if (prefs.indicator !== "Off") canvas.after(compass);
  const ctx = compass.getContext("2d");
  let previous = "", motionEnd;
  const draw = galaxy.render.bind(galaxy);
  galaxy.render = () => {
    if (!canvas.isConnected || timelineOn || canvas.dataset.ready === "lost")
      return;
    update();
    draw();
    const key = [...galaxy.camera.quaternion.toArray(),galaxy.camera.fov,galaxy.camera.position.length()].map(n=>n.toFixed(5)).join();
    if (previous && key!==previous) {
      plane.visible=prefs.plane!=="Off";
      axis.visible=prefs.axes!=="Off";
      compass.classList.add("moving");
      clearTimeout(motionEnd);
      motionEnd=setTimeout(()=>{
        plane.visible=axis.visible=false;
        compass.classList.remove("moving");
        galaxy.request();
      },320);
      if(motion.matches) galaxy.request();
    }
    if(!compass.isConnected) previous=key;
    if (key !== previous && compass.isConnected) {
      previous = key;
      ctx.clearRect(0, 0, 176, 176);
      ctx.strokeStyle = ctx.fillStyle = getComputedStyle(document.body).color;
      ctx.font = "20px Inter";
      ctx.textAlign = "center";
      for (let i = 0; i < 3; i++) {
        const axis = new Vector3()
          .setComponent(i, 1)
          .transformDirection(galaxy.camera.matrixWorldInverse);
        ctx.beginPath();
        ctx.moveTo(88, 88);
        ctx.lineTo(88 + axis.x * 52, 88 - axis.y * 52);
        ctx.stroke();
        ctx.fillText("XYZ"[i], 88 + axis.x * 70, 95 - axis.y * 70);
      }
    }
    if (!motion.matches && !document.hidden) galaxy.request();
  };
  canvas.addEventListener("webglcontextrestored", () => {
    canvas.dataset.ready = "restoring";
    galaxy.request();
  });
  const resume = () => galaxy.request();
  motion.addEventListener("change", resume);
  document.addEventListener("visibilitychange", resume);
  const previousObjects = new Set(galaxy.scene.children);
  addPlane(galaxy);
  const [plane, axis] = galaxy.scene.children.filter(
    (object) => !previousObjects.has(object),
  );
  plane.visible = axis.visible = false;
  if (prefs.opacity != null)
    plane.material.uniforms.opacityScale.value = Number(prefs.opacity) / 6;
  const resize = () => {
    measureHeader();
    galaxy.resize();
  };
  window.addEventListener("resize", resize);
  galaxy.render();
  document.fonts.ready.then(() => {
    if (canvas.isConnected) galaxy.request();
  });
  canvas.tabIndex = 0;
  canvas.setAttribute(
    "aria-label",
    "Dream map. Left and right arrows select dreams. Plus and minus zoom.",
  );
  canvas.addEventListener("pointerdown", () =>
    canvas.focus({ preventScroll: true }),
  );
  canvas.addEventListener("keydown", (event) => {
    if (event.key === "0") {
      event.preventDefault();
      galaxy.fit();
      return;
    }
    if (event.shiftKey && event.key.startsWith("Arrow")) {
      event.preventDefault();
      const axis =
        event.key === "ArrowUp" || event.key === "ArrowDown"
          ? new Vector3(1, 0, 0).applyQuaternion(galaxy.camera.quaternion)
          : galaxy.camera.up;
      const direction = galaxy.controls.object.position.clone();
      galaxy.fly(
        direction.applyAxisAngle(
          axis,
          ["ArrowUp", "ArrowRight"].includes(event.key) ? 0.16 : -0.16,
        ),
        direction.length(),
      );
      return;
    }
    if (["+", "-"].includes(event.key)) {
      event.preventDefault();
      galaxy.zoom(event.key === "+" ? 1.35 : 0.74);
    }
    if (
      ["ArrowLeft", "ArrowRight", "[", "]"].includes(event.key) &&
      subset.length
    ) {
      event.preventDefault();
      const step = ["ArrowRight", "]"].includes(event.key) ? 1 : -1;
      const index = subset.indexOf(selection);
      pick(
        subset[
          index < 0
            ? step > 0
              ? 0
              : subset.length - 1
            : (index + step + subset.length) % subset.length
        ],
      );
    }
  });
  const showTimeline = () => {
    if (!timeline) {
      timeline = originalTimeline({
        canvas: timelineCanvas,
        overlay,
        records,
        prefs,
        title,
        related,
        pick,
        review,
      });
      timeline.toggle();
    }
    timeline.filter(subset);
    if (selection) timeline.select(selection);
    else timeline.close();
  };
  return {
    zoom(f) {
      if (timelineOn) timeline.zoom(f);
      else galaxy.zoom(f);
    },
    back() {
      if (timelineOn) timeline.back();
      else galaxy.back();
    },
    select(d) {
      selection = d;
      if (timelineOn) {
        timeline.select(d);
        return;
      }
      const index = indices.get(d.id);
      const neighbors = related(d)
        .map(({ x }) => indices.get(x.id))
        .filter((i) => i !== undefined);
      points[index].similar = neighbors;
      galaxy.setSelection(index, -1, index, neighbors);
      galaxy.focusFilm(index);
    },
    close() {
      selection = null;
      if (timelineOn) timeline.close();
      else {
        galaxy.setSelection(-1);
        galaxy.fit();
      }
    },
    preview(d) {
      if (!timelineOn && !selection) galaxy.previewFilm(indices.get(d.id));
    },
    cancelPreview() {
      if (!timelineOn && galaxy.previewIndex >= 0 && !selection) {
        galaxy.previewIndex = -1;
        galaxy.setSelection(-1);
        galaxy.fit();
      }
    },
    highlight(ds) {
      if (timelineOn) timeline.highlight(ds);
      else if (!selection) {
        const shown = new Set(ds.length ? ds : subset);
        galaxy.setVisible(records.map((d) => shown.has(d)));
      }
    },
    filter(ds) {
      subset = ds;
      const allowed = new Set(ds);
      galaxy.setVisible(records.map((d) => allowed.has(d)));
      timeline?.filter(ds);
      if (!selection) galaxy.fit();
    },
    fit() {
      if (timelineOn) timeline.fit();
      else galaxy.fit();
    },
    toggle() {
      timelineOn = !timelineOn;
      compass.hidden = timelineOn;
      if (timelineOn) {
        overlay.hidden = false;
        timelineCanvas.hidden = false;
        showTimeline();
        canvas.classList.add("space-concealed");
        galaxy.labelLayer.hidden = true;
      } else {
        overlay.hidden = true;
        timelineCanvas.hidden = true;
        canvas.classList.remove("space-concealed");
        galaxy.labelLayer.hidden = false;
        if (selection) this.select(selection);
        else galaxy.fit();
      }
      return timelineOn;
    },
    dispose() {
      motion.removeEventListener("change", resume);
      document.removeEventListener("visibilitychange", resume);
      timeline?.dispose();
      window.removeEventListener("resize", resize);

      clearTimeout(galaxy.hoverTimer);
      clearTimeout(galaxy.touchLabelTimer);
      for (const frame of [
        galaxy.frame,
        galaxy.animation,
        galaxy.hoverFrame,
        galaxy.wheelFrame,
      ])
        cancelAnimationFrame(frame);
      galaxy.controls.dispose();
      galaxy.scene.traverse((node) => {
        node.geometry?.dispose();
        node.material?.map?.dispose();
        node.material?.dispose();
      });
      galaxy.renderer.dispose();
      galaxy.renderer.forceContextLoss();
      timelineCanvas.remove();
      clearTimeout(motionEnd);
      compass.remove();
      galaxy.labelLayer.remove();
    },
  };
}
