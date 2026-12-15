import { showLayer, hideLayer } from "./motion.js";
import { starMaterial } from "./stellar-renderer.js";
import { sanitizeFieldConfig, hashString } from "./galaxy-field.js";
import { categoryColor } from "./theme.js";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
const V = () => new THREE.Vector3();
export class Galaxy {
  constructor(canvas, callbacks) {
    this.canvas = canvas;
    this.cb = callbacks;
    this.points = [];
    this.selected = -1;
    this.hot = -1;
    this.history = [];
    this.labelsOn = true;
    this.labelMode = "hover";
    this.hoverFrame = 0;
    this.visibleRevision = 0;
    this.pickGridKey = "";
    this.regionCacheKey = "";
    this.recommendationSource = -1;
    this.flying = false;
    this.frame = 0;
    this.animation = 0;
    this.nodes = new Map();
    this.labelElements = new Map();
    this.pointerState = new Map();
    this.didDrag = false;
    this.hoverPoint = -1;
    this.hoverRegion = null;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      powerPreference: "high-performance",
    });
    this.renderer.setClearColor("#000000");
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      48,
      innerWidth / innerHeight,
      0.01,
      30000,
    );
    this.camera.position.set(800, 520, 1250);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = false;
    this.controls.minDistance = 0.02;
    this.controls.maxDistance = 9000;
    this.controls.rotateSpeed = 0.65;
    this.controls.zoomSpeed = 0.8;
    this.controls.screenSpacePanning = true;
    this.controls.mouseButtons = {
      LEFT: THREE.MOUSE.ROTATE,
      MIDDLE: THREE.MOUSE.DOLLY,
      RIGHT: THREE.MOUSE.PAN,
    };
    this.controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };
    canvas.addEventListener("wheel", (e) => this.smoothWheel(e), {
      capture: true,
      passive: false,
    });
    this.controls.addEventListener("change", () => this.request());
    this.controls.addEventListener("start", () => {
      this.cancelWheel();
      cancelAnimationFrame(this.animation);
      this.flying = false;
      this.clearHover();
    });
    this.raycaster = new THREE.Raycaster();
    this.projected = V();
    this.measure = document.createElement("canvas").getContext("2d");
    this.labelLayer = document.createElement("div");
    this.labelLayer.id = "world-labels";
    canvas.after(this.labelLayer);
    canvas.addEventListener(
      "pointerdown",
      (e) => {
        this.downPoint = this.flying
          ? this.pick(e.clientX, e.clientY, true)
          : null;
      },
      true,
    );
    canvas.addEventListener("pointerdown", (e) => {
      clearTimeout(this.hoverTimer);
      this.pointerState.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pointerState.size === 1) this.didDrag = false;
      else this.didDrag = true;
    });
    canvas.addEventListener("pointermove", (e) => {
      const p = this.pointerState.get(e.pointerId);
      if (p) {
        if (
          Math.hypot(e.clientX - p.x, e.clientY - p.y) >
          (e.pointerType === "touch" ? 8 : 4)
        )
          this.didDrag = true;
        return;
      }
      if (e.pointerType !== "touch") this.scheduleHover(e);
    });
    canvas.addEventListener("pointerup", (e) => {
      const origin = this.pointerState.get(e.pointerId),
        tap =
          !!origin &&
          this.pointerState.size === 1 &&
          !this.didDrag &&
          Math.hypot(e.clientX - origin.x, e.clientY - origin.y) <=
            (e.pointerType === "touch" ? 8 : 4);
      this.pointerState.delete(e.pointerId);
      if (tap && e.button === 0) {
        const i = this.downPoint ?? this.pick(e.clientX, e.clientY, true);
        if (i >= 0) {
          const n = this.pointRegion[i];
          if (e.pointerType === "touch") {
            this.hoverPoint = i;
            this.hoverRegion = n;
            this.request();
            clearTimeout(this.touchLabelTimer);
            this.touchLabelTimer = setTimeout(() => this.clearHover(), 1800);
          }
          this.cb.onSelect(i);
        }
      }
    });
    canvas.addEventListener("pointercancel", (e) =>
      this.pointerState.delete(e.pointerId),
    );
    canvas.addEventListener("pointerleave", (e) => {
      if (!this.labelLayer.contains(e.relatedTarget)) this.clearHover();
    });
    this.labelLayer.addEventListener("pointerleave", (e) => {
      if (e.relatedTarget !== canvas) this.clearHover();
    });
    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      if (canvas.isConnected) canvas.dataset.ready = "lost";
    });
    this.resize();
  }
  load(data) {
    this.homeDirection = data.meta.cameraView
      ? new THREE.Vector3(...data.meta.cameraView.direction).normalize()
      : null;
    this.homeTarget = data.meta.cameraView
      ? new THREE.Vector3(...data.meta.cameraView.target)
      : null;
    this.fieldConfig = sanitizeFieldConfig(
      data.stellarField?.config || {},
      data.points.length,
    );
    this.fieldStats = data.stellarField?.stats;
    this.points = data.points;
    if (!this.points.every((p) => Number.isFinite(p.z3)))
      throw Error(
        "The 3D coordinates are still being computed. Reload in a moment.",
      );
    this.visible = this.points.map(() => true);
    const positions = new Float32Array(this.points.length * 3),
      colors = new Float32Array(positions.length),
      alpha = new Float32Array(this.points.length);
    alpha.fill(0.85);
    const groups = new Map();
    this.points.forEach((p, i) => {
      positions.set([p.x3, p.y3, p.z3], i * 3);
      const c = new THREE.Color(categoryColor(p.category));
      colors.set([c.r, c.g, c.b], i * 3);
      if (!groups.has(p.category)) groups.set(p.category, []);
      groups.get(p.category).push(i);
    });
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute("alpha", new THREE.BufferAttribute(alpha, 1));
    geometry.computeBoundingSphere();
    this.worldSphere = geometry.boundingSphere.clone();
    const centroid = V();
    this.points.forEach((p, i) => centroid.add(this.position(i)));
    centroid.divideScalar(this.points.length);
    this.worldSphere.center.copy(
      this.homeTarget ||
        new THREE.Box3()
          .setFromBufferAttribute(geometry.attributes.position)
          .getCenter(V()),
    );
    this.worldSphere.radius = Math.max(
      ...this.points.map((p, i) =>
        this.position(i).distanceTo(this.worldSphere.center),
      ),
    );
    const appearance =
      data.stellarField?.appearance || new Float32Array(this.points.length * 4);
    if (!data.stellarField?.appearance)
      this.points.forEach((p, i) => {
        const h = hashString(p.id),
          u = (h >>> 16) / 65535,
          v = (h & 65535) / 65535;
        appearance.set(
          [0.72 + u * 0.36, 0.55 + v * 0.22, 0, v * 6.283185],
          i * 4,
        );
      });
    geometry.setAttribute("stellar", new THREE.BufferAttribute(appearance, 4));
    const material = starMaterial(
      this.renderer.getPixelRatio(),
      this.fieldConfig,
    );
    this.cloud = new THREE.Points(geometry, material);
    this.cloud.renderOrder = 1;
    this.scene.add(this.cloud);

    this.connections = new THREE.LineSegments(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({
        color: "#c2bba7",
        transparent: true,
        opacity: 0.18,
        depthTest: true,
      }),
    );
    this.scene.add(this.connections);
    this.highlight = new THREE.Points(
      new THREE.BufferGeometry(),
      new THREE.ShaderMaterial({
        transparent: true,
        depthTest: false,
        depthWrite: false,
        uniforms: { dpr: { value: this.renderer.getPixelRatio() } },
        vertexShader: `attribute vec3 color;attribute float chosen;varying float selectedDot;varying vec3 tint;uniform float dpr;void main(){selectedDot=chosen;tint=mix(color,vec3(1.),chosen*.90);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);gl_PointSize=4.0*dpr;}`,
        fragmentShader: `varying vec3 tint;varying float selectedDot;void main(){float r=length(gl_PointCoord-vec2(.5));if(r>.5)discard;float coverage=1.-smoothstep(.33,.5,r);gl_FragColor=vec4(tint,coverage*mix(.85,1.,selectedDot));
#include <colorspace_fragment>
}`,
      }),
    );
    this.highlight.renderOrder = 3;
    this.scene.add(this.highlight);
    this.initPopulationOrder();
    this.setParticleCount(this.fieldConfig.particleCount);
    this.roots = [...groups].map(([name, indices]) =>
      this.makeRegion(indices, name, 0),
    );
    this.fit(false);
    this.request();
  }
  initPopulationOrder() {
    const hashes = this.points.map((p) => hashString("draw:" + p.id));
    this.populationOrder = Uint32Array.from(
      Array.from({ length: this.points.length }, (_, i) => i).sort(
        (a, b) => hashes[a] - hashes[b],
      ),
    );
    this.cloud.geometry.setIndex(
      new THREE.BufferAttribute(this.populationOrder, 1),
    );
  }
  setParticleCount(count) {
    if (!this.cloud) return;
    this.fieldConfig.particleCount = Math.min(
      this.points.length,
      Math.max(1, Math.round(count)),
    );
    this.updatePopulation(true);
    this.request();
  }
  updatePopulation(force = false) {
    if (!this.cloud) return;
    // Only the atmospheric layer may be thinned.
    const budget = this.points.length;
    if (!force && budget === this.displayedCount) return;
    this.displayedCount = budget;
    this.renderedMask = new Uint8Array(this.points.length);
    for (let i = 0; i < budget; i++)
      this.renderedMask[this.populationOrder[i]] = 1;
    this.cloud.geometry.setDrawRange(0, budget);
    this.visibleRevision++;
    this.updateAlpha();
  }

  setAppearance(config) {
    this.fieldConfig = sanitizeFieldConfig(config, this.points.length);
    this.cloud.material.uniforms.uSize.value = this.fieldConfig.pointSize;
    this.cloud.material.uniforms.uBrightness.value =
      this.fieldConfig.brightness;
    this.setParticleCount(this.fieldConfig.particleCount);
    this.request();
  }
  applyField(result) {
    const active = this.selected;
    this.fieldConfig = result.config;
    this.fieldStats = result.stats;
    for (let i = 0; i < this.points.length; i++) {
      this.points[i].x3 = result.positions[i * 3];
      this.points[i].y3 = result.positions[i * 3 + 1];
      this.points[i].z3 = result.positions[i * 3 + 2];
    }
    const g = this.cloud.geometry;
    g.attributes.position.array.set(result.positions);
    g.attributes.position.needsUpdate = true;
    g.attributes.stellar.array.set(result.appearance);
    g.attributes.stellar.needsUpdate = true;
    g.computeBoundingSphere();
    this.homeDirection = new THREE.Vector3(
      ...result.home.direction,
    ).normalize();
    this.homeTarget = new THREE.Vector3(...result.home.target);
    this.worldSphere = g.boundingSphere.clone();
    this.worldSphere.center.copy(this.homeTarget);
    this.worldSphere.radius = Math.max(
      ...this.points.map((p, i) =>
        this.position(i).distanceTo(this.homeTarget),
      ),
    );
    this.nodes.clear();
    this.roots = [];
    const groups = new Map();
    this.points.forEach((p, i) => {
      if (!groups.has(p.category)) groups.set(p.category, []);
      groups.get(p.category).push(i);
    });
    this.roots = [...groups].map(([name, indices]) =>
      this.makeRegion(indices, name, 0),
    );
    this.pickGridKey = "";
    this.regionCacheKey = "";
    this.pointRegion = [];
    this.frontier = [];
    this.setParticleCount(result.config.particleCount);
    this.cloud.material.uniforms.uSize.value = result.config.pointSize;
    this.cloud.material.uniforms.uBrightness.value = result.config.brightness;
    this.selected = -2;
    this.setSelection(
      active,
      this.hot,
      this.recommendationSource,
      this.recommendationIndices,
    );
    this.fit();
  }
  cancelWheel() {
    cancelAnimationFrame(this.wheelFrame);
    this.wheelFrame = 0;
    this.wheelGoal = null;
  }
  smoothWheel(event) {
    if (!this.cloud || !event.deltaY) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    cancelAnimationFrame(this.animation);
    this.flying = false;
    this.clearHover();
    this.lastInteraction = performance.now();
    const units =
        event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1,
      delta = Math.max(-350, Math.min(350, event.deltaY * units)),
      current = this.camera.position.distanceTo(this.controls.target);
    this.wheelGoal = THREE.MathUtils.clamp(
      (this.wheelGoal ?? current) *
        Math.exp(delta * (event.ctrlKey ? 0.0025 : 0.0012)),
      0.025,
      this.controls.maxDistance,
    );
    if (this.wheelFrame) return;
    let previous = performance.now();
    const tick = (now) => {
      this.wheelFrame = 0;
      if (this.wheelGoal === null) return;
      const distance = this.camera.position.distanceTo(this.controls.target),
        goal = this.wheelGoal,
        dt = Math.max(1, Math.min(40, now - previous)),
        amount = matchMedia("(prefers-reduced-motion:reduce)").matches
          ? 1
          : 1 - Math.exp(-dt / 85),
        next = THREE.MathUtils.lerp(distance, goal, amount),
        direction = this.camera.position
          .clone()
          .sub(this.controls.target)
          .normalize();
      previous = now;
      this.camera.position
        .copy(this.controls.target)
        .addScaledVector(direction, next);
      this.controls.update();
      this.request();
      if (Math.abs(next - goal) > Math.max(0.001, goal * 0.0001))
        this.wheelFrame = requestAnimationFrame(tick);
      else this.wheelGoal = null;
    };
    this.wheelFrame = requestAnimationFrame(tick);
  }
  position(i) {
    const p = this.points[i];
    return new THREE.Vector3(p.x3, p.y3, p.z3);
  }
  makeRegion(indices, category, depth) {
    const box = new THREE.Box3();
    indices.forEach((i) => box.expandByPoint(this.position(i)));
    return {
      id: this.nodes.size,
      indices,
      category,
      depth,
      box,
      center: box.getCenter(V()),
      sphere: box.getBoundingSphere(new THREE.Sphere()),
      children: null,
      name: null,
      ...this.registerNode(),
    };
  }
  registerNode() {
    const id = this.nodes.size;
    this.nodes.set(id, null);
    return { id };
  }
  split(n) {
    if (n.children || n.indices.length <= 12) return n.children;
    const size = n.box.getSize(V()),
      axis =
        size.x >= size.y && size.x >= size.z
          ? "x3"
          : size.y >= size.z
            ? "y3"
            : "z3",
      ix = n.indices
        .slice()
        .sort((a, b) => this.points[a][axis] - this.points[b][axis]);
    let cut = Math.floor(ix.length / 2),
      gap = -1;
    for (
      let i = Math.max(4, Math.floor(ix.length * 0.15));
      i < Math.min(ix.length - 4, Math.ceil(ix.length * 0.85));
      i++
    ) {
      const g = this.points[ix[i]][axis] - this.points[ix[i - 1]][axis];
      if (g > gap) {
        gap = g;
        cut = i;
      }
    }
    n.children = [
      this.makeRegion(ix.slice(0, cut), n.category, n.depth + 1),
      this.makeRegion(ix.slice(cut), n.category, n.depth + 1),
    ];
    return n.children;
  }
  name(n) {
    if (n.name) return n.name;
    if (!n.depth) return n.category;
    const counts = new Map(),
      skip = new Set([
        "woman director",
        "independent film",
        "based on novel",
        "based on novel or book",
        "female nudity",
        "male nudity",
      ]);
    for (const i of n.indices)
      for (const k of this.points[i].keywords)
        if (k.length < 28 && !skip.has(k))
          counts.set(k, (counts.get(k) || 0) + 1);
    const k = [...counts].sort((a, b) => b[1] - a[1])[0]?.[0];
    return (n.name =
      (k ? k[0].toUpperCase() + k.slice(1) : n.category) +
      " · " +
      n.indices.length);
  }
  viewport() {
    return this.cb.viewport();
  }
  offsetCamera() {
    const v = this.viewport(),
      cx = (v.left + v.right) / 2,
      cy = (v.top + v.bottom) / 2;
    this.camera.setViewOffset(
      innerWidth,
      innerHeight,
      innerWidth / 2 - cx,
      innerHeight / 2 - cy,
      innerWidth,
      innerHeight,
    );
  }
  resize() {
    this.renderer.setSize(innerWidth, innerHeight, false);
    this.camera.aspect = innerWidth / innerHeight;
    this.offsetCamera();
    this.camera.updateProjectionMatrix();
    if (this.cloud && this.overviewMode) this.fit(false);
    this.request();
  }
  snapshot() {
    return {
      position: this.camera.position.clone(),
      target: this.controls.target.clone(),
      fov: this.camera.fov,
    };
  }
  save() {
    this.history.push(this.snapshot());
    if (this.history.length > 40) this.history.shift();
    this.cb.onHistory(this.history.length);
  }
  go(
    target,
    distance,
    remember = true,
    animate = true,
    directionOverride = null,
    minimumDistance = 0.025,
    finalFov = null,
  ) {
    this.cancelWheel();
    const fromFov = this.camera.fov,
      toFov =
        finalFov ??
        (this.overviewMode && remember
          ? 48
          : this.flying
            ? this.flightFov || fromFov
            : fromFov);
    if (toFov !== fromFov && finalFov === null) {
      distance *=
        Math.tan((fromFov * Math.PI) / 360) / Math.tan((toFov * Math.PI) / 360);
      this.overviewMode = false;
    }
    distance = Math.max(minimumDistance, distance);
    this.flightFov = toFov;
    this.flying = true;
    this.clearHover();
    if (remember) this.save();
    cancelAnimationFrame(this.animation);
    this.offsetCamera();
    const direction = directionOverride
        ? directionOverride.clone().normalize()
        : this.camera.position.clone().sub(this.controls.target).normalize(),
      dest = target.clone().addScaledVector(direction, distance),
      from = this.snapshot(),
      start = performance.now(),
      duration =
        animate && !matchMedia("(prefers-reduced-motion: reduce)").matches
          ? Math.min(
              820,
              260 +
                180 *
                  Math.log1p(
                    (dest.distanceTo(from.position) /
                      Math.max(0.01, distance)) *
                      5,
                  ),
            )
          : 0;
    const tick = (now) => {
      const f = duration ? Math.min(1, (now - start) / duration) : 1,
        t = f * f * f * (f * (f * 6 - 15) + 10);
      this.camera.fov = fromFov + (toFov - fromFov) * t;
      this.camera.updateProjectionMatrix();
      this.camera.position.lerpVectors(from.position, dest, t);
      this.controls.target.lerpVectors(from.target, target, t);
      if (fromFov !== toFov) {
        const fromDistance = from.position.distanceTo(from.target),
          span = THREE.MathUtils.lerp(
            fromDistance * Math.tan((fromFov * Math.PI) / 360),
            distance * Math.tan((toFov * Math.PI) / 360),
            t,
          ),
          axis = from.position
            .clone()
            .sub(from.target)
            .normalize()
            .lerp(direction, t)
            .normalize();
        this.camera.position
          .copy(this.controls.target)
          .addScaledVector(
            axis,
            span / Math.tan((this.camera.fov * Math.PI) / 360),
          );
      }
      this.controls.update();
      this.request();
      if (f < 1) this.animation = requestAnimationFrame(tick);
      else {
        this.flying = false;
        if (this.pendingHover) this.scheduleHover(this.pendingHover);
      }
    };
    if (duration) this.animation = requestAnimationFrame(tick);
    else {
      tick(start);
      this.camera.updateMatrixWorld();
    }
  }
  distanceFor(radius) {
    const v = this.viewport(),
      t = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)),
      usableX = Math.max(70, v.right - v.left) / innerWidth,
      usableY = Math.max(100, v.bottom - v.top) / innerHeight,
      angle = Math.atan(t * Math.min(usableY, this.camera.aspect * usableX));
    return Math.max(0.03, (radius / Math.sin(angle)) * 1.18);
  }
  previewFilm(i, related = []) {
    if (!this.cloud) return;
    this.previewIndex = i;
    this.connections.visible = true;
    this.setSelection(i, -1, i, related);
    const center = this.position(i),
      near = this.points
        .map((_, j) => ({ j, d: this.position(j).distanceToSquared(center) }))
        .filter((x) => this.visible[x.j])
        .sort((a, b) => a.d - b.d)
        .slice(0, 35),
      box = new THREE.Box3();
    near.forEach((x) => box.expandByPoint(this.position(x.j)));
    const radius = box.getBoundingSphere(new THREE.Sphere()).radius;
    const distance = Math.max(
      0.05,
      Math.min(this.fitDistance / 3, this.distanceFor(Math.max(radius, 0.01))),
    );
    this.go(center, distance, false);
  }
  focusFilm(i, zoom = true) {
    if (!this.cloud) return;
    this.offsetCamera();
    const p = this.position(i),
      distance = this.camera.position.distanceTo(this.controls.target);
    if (!zoom) {
      this.go(p, distance, false);
      return;
    }
    const root = this.roots.find((n) => n.category === this.points[i].category),
      local = root.indices
        .filter((j) => this.visible[j])
        .map((j) => ({ i: j, d: this.position(j).distanceToSquared(p) }))
        .sort((a, b) => a.d - b.d)
        .slice(0, this.cb.compact() ? 28 : 45);
    const radius = Math.max(0.15, Math.sqrt(local.at(-1)?.d || 0));
    this.go(p, this.distanceFor(radius), true);
  }
  zoomRegion(n) {
    const current = this.camera.position.distanceTo(this.controls.target);
    this.go(
      n.center,
      Math.min(
        this.distanceFor(Math.max(n.sphere.radius, 0.15)),
        current / 2.5,
      ),
      true,
      true,
      null,
      Math.max(0.025, n.sphere.radius * 1.4),
    );
    return true;
  }

  back() {
    const s = this.history.pop();
    if (!s) return;
    this.overviewMode = (s.fov || 48) < 20;
    this.go(
      s.target.clone(),
      s.position.distanceTo(s.target),
      false,
      true,
      s.position.clone().sub(s.target).normalize(),
      0.025,
      s.fov || 48,
    );
    this.cb.onHistory(this.history.length);
  }
  zoom(f) {
    if (!this.cloud || !Number.isFinite(f) || f <= 0) return;
    const distance = Math.max(
      0.025,
      Math.min(9000, this.camera.position.distanceTo(this.controls.target) / f),
    );
    this.go(
      this.controls.target.clone(),
      distance,
      this.overviewMode && f > 1,
      true,
    );
  }

  setVisible(visible) {
    this.visibleRevision++;
    this.visible = visible;
    this.updateAlpha();
    this.request();
  }
  updateAlpha() {
    if (!this.cloud) return;
    const a = this.cloud.geometry.attributes.alpha,
      related = new Set(this.recommendationIndices || []);
    for (let i = 0; i < this.points.length; i++)
      a.array[i] =
        this.visible[i] && this.renderedMask?.[i]
          ? this.selected < 0 ||
            i === this.selected ||
            i === this.recommendationSource ||
            related.has(i)
            ? 1
            : 0.9
          : 0;
    a.needsUpdate = true;
  }
  setSelection(i, hot = -1, source = i, related = null) {
    if (!this.cloud) return;
    const relatedIndices =
      related || (source < 0 ? null : this.points[source].similar);
    if (
      i === this.selected &&
      hot === this.hot &&
      source === this.recommendationSource &&
      relatedIndices === this.recommendationIndices
    )
      return;
    this.recommendationIndices = relatedIndices;
    this.selected = i;
    this.hot = hot;
    this.recommendationSource = source;
    this.updateAlpha();
    const ids =
        i < 0
          ? []
          : [...new Set([i, source, ...(this.recommendationIndices || [])])],
      positions = [],
      segments = [];
    ids.forEach((j) => {
      const p = this.position(j);
      positions.push(p.x, p.y, p.z);
      if (j !== source) {
        const s = this.position(source);
        segments.push(s.x, s.y, s.z, p.x, p.y, p.z);
      }
    });
    this.highlightIds = new Set(ids);
    this.pickGridKey = "";
    this.highlight.geometry.dispose();
    this.highlight.geometry = new THREE.BufferGeometry();
    this.highlight.geometry.setAttribute(
      "chosen",
      new THREE.Float32BufferAttribute(
        ids.map((j) => Number(j === i)),
        1,
      ),
    );
    const highlightColors = [];
    ids.forEach((j) => {
      const c = new THREE.Color(categoryColor(this.points[j].category));
      highlightColors.push(c.r, c.g, c.b);
    });
    this.highlight.geometry.setAttribute(
      "color",
      new THREE.Float32BufferAttribute(highlightColors, 3),
    );
    this.highlight.geometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(positions, 3),
    );
    this.connections.geometry.dispose();
    this.connections.geometry = new THREE.BufferGeometry();
    this.connections.geometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(segments, 3),
    );
    this.request();
  }
  project(p) {
    const vector = p.isVector3
      ? p.clone()
      : new THREE.Vector3(p.x3, p.y3, p.z3);
    const distance = this.camera.position.distanceTo(vector);
    vector.project(this.camera);
    return {
      x: ((vector.x + 1) * innerWidth) / 2,
      y: ((1 - vector.y) * innerHeight) / 2,
      z: vector.z,
      distance,
    };
  }
  pixelRadius(n) {
    return (
      (n.sphere.radius * innerHeight) /
      (2 *
        Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) *
        Math.max(0.01, this.camera.position.distanceTo(n.center)))
    );
  }
  pick(x, y, precise = false) {
    if (!this.cloud) return -1;
    this.camera.updateMatrixWorld();
    if (precise) return this.pickScreen(x, y);
    this.raycaster.params.Points.threshold =
      (this.camera.position.distanceTo(this.controls.target) / innerHeight) *
      (this.cb.compact() ? 14 : 8);
    this.raycaster.setFromCamera(
      new THREE.Vector2((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2),
      this.camera,
    );
    const hits = this.raycaster.intersectObject(this.cloud);
    let best = -1,
      score = Infinity;
    for (const h of hits) {
      if (
        !this.visible[h.index] ||
        (!this.renderedMask[h.index] && !this.highlightIds?.has(h.index))
      )
        continue;
      const p = this.project(this.points[h.index]),
        d = Math.hypot(p.x - x, p.y - y);
      if (p.z >= -1 && p.z <= 1 && d < (this.cb.compact() ? 17 : 10)) {
        const s = d + (h.distance / this.fitDistance) * 0.8;
        if (s < score) {
          score = s;
          best = h.index;
        }
      }
    }
    return best;
  }
  viewKey() {
    return (
      this.camera.matrixWorld.elements.join(",") +
      "|" +
      this.camera.projectionMatrix.elements.join(",") +
      "|" +
      innerWidth +
      "x" +
      innerHeight +
      "|" +
      this.visibleRevision
    );
  }
  buildPickGrid() {
    this.camera.updateMatrixWorld();
    const key = this.viewKey();
    if (key === this.pickGridKey) return;
    this.pickGridKey = key;
    this.pickGrid = new Map();
    this.gridColumns = Math.ceil(innerWidth / 32) + 2;
    const m = new THREE.Matrix4().multiplyMatrices(
      this.camera.projectionMatrix,
      this.camera.matrixWorldInverse,
    ).elements;
    for (let i = 0; i < this.points.length; i++) {
      if (
        !this.visible[i] ||
        (!this.renderedMask[i] && !this.highlightIds?.has(i))
      )
        continue;
      const p = this.points[i],
        a = p.x3,
        b = p.y3,
        c = p.z3,
        w = m[3] * a + m[7] * b + m[11] * c + m[15];
      if (w <= 0) continue;
      const z = (m[2] * a + m[6] * b + m[10] * c + m[14]) / w;
      if (z < -1 || z > 1) continue;
      const x =
          (((m[0] * a + m[4] * b + m[8] * c + m[12]) / w + 1) * innerWidth) / 2,
        y =
          ((1 - (m[1] * a + m[5] * b + m[9] * c + m[13]) / w) * innerHeight) /
          2;
      if (x < -24 || y < -24 || x > innerWidth + 24 || y > innerHeight + 24)
        continue;
      const cell =
        (Math.floor(y / 32) + 1) * this.gridColumns + Math.floor(x / 32) + 1;
      if (!this.pickGrid.has(cell)) this.pickGrid.set(cell, []);
      this.pickGrid.get(cell).push({ i, x, y, depth: w });
    }
  }
  pickScreen(x, y) {
    this.buildPickGrid();
    const cx = Math.floor(x / 32) + 1,
      cy = Math.floor(y / 32) + 1,
      zoom =
        this.fitDistance /
        Math.max(0.01, this.camera.position.distanceTo(this.controls.target)),
      radius = this.cb.compact() ? (zoom > 4 ? 16 : 22) : zoom > 4 ? 8 : 14;
    let best = -1,
      bestDepth = Infinity,
      score = radius * radius;
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++)
        for (const p of this.pickGrid.get(
          (cy + dy) * this.gridColumns + cx + dx,
        ) || []) {
          const d = (p.x - x) ** 2 + (p.y - y) ** 2;
          if (
            d < score - 0.25 ||
            (Math.abs(d - score) <= 0.25 && p.depth < (bestDepth || Infinity))
          ) {
            score = d;
            best = p.i;
            bestDepth = p.depth;
          }
        }
    return best;
  }
  scheduleHover(event) {
    this.pendingHover = { clientX: event.clientX, clientY: event.clientY };
    if (this.hoverFrame) return;
    this.hoverFrame = requestAnimationFrame(() => {
      this.hoverFrame = 0;
      if (this.flying || this.pointerState.size) return;
      const e = this.pendingHover,
        i = this.pick(e.clientX, e.clientY, true);
      this.hoverPoint = i;
      this.hoverRegion = i >= 0 ? this.pointRegion[i] : null;
      this.cb.onHover(i, e);
      this.cb.onIntent?.(i);
      this.request();
      this.canvas.style.cursor = i >= 0 ? "pointer" : "grab";
    });
  }
  clearHover() {
    cancelAnimationFrame(this.hoverFrame);
    this.hoverFrame = 0;
    this.pendingHover = null;
    this.hoverPoint = -1;
    this.hoverRegion = null;
    this.cb.onHover(-1);
    this.request();
  }
  request() {
    if (!this.frame)
      this.frame = requestAnimationFrame(() => {
        this.frame = 0;
        this.render();
      });
  }
  render() {
    if (!this.cloud) return;
    this.camera.updateMatrixWorld();
    this.updatePopulation();
    const distance = this.camera.position.distanceTo(this.controls.target),
      zoom = this.fitDistance / Math.max(0.001, distance),
      overview = 1 - THREE.MathUtils.smoothstep(zoom, 1.05, 2.8),
      u = this.cloud.material.uniforms;
    u.uTime.value = performance.now() / 1000;
    u.uMotion.value = !matchMedia("(prefers-reduced-motion: reduce)").matches
      ? 1
      : 0;
    u.uOverview.value = overview;
    u.uDistance.value = distance;
    const now = performance.now(),
      dt = Math.min(64, now - (this.lastRenderAt || now - 16)),
      blend = 1 - Math.exp(-dt / 110),
      dim = 1,
      line = this.selected >= 0 ? 0.055 : 0.18;
    this.lastRenderAt = now;
    u.uSceneDim.value = THREE.MathUtils.lerp(u.uSceneDim.value, dim, blend);
    this.connections.material.opacity = THREE.MathUtils.lerp(
      this.connections.material.opacity,
      line,
      blend,
    );
    if (Math.abs(u.uSceneDim.value - dim) > 0.001) this.request();
    else {
      u.uSceneDim.value = dim;
      this.connections.material.opacity = line;
    }
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.scene, this.camera);
    const labelKey =
      this.viewKey() + ":" + this.hoverPoint + ":" + this.selected;
    if (labelKey !== this.lastLabels) {
      this.renderLabels();
      this.lastLabels = labelKey;
    }
    this.cb.onZoom(Math.round(zoom * 100));
  }
  renderLabels() {
    const used = [
        ...document.querySelectorAll(
          this.labelMode === "archive"
            ? "header,#dock,#reader:not([hidden]),footer,.scale"
            : ".controls > *",
        ),
      ].map((el) => {
        const r = el.getBoundingClientRect();
        return { x: r.x, y: r.y, w: r.width, h: r.height };
      }),
      wanted = new Set(),
      frontier = [];
    const v = this.viewport(),
      available = {
        left: v.left,
        right: v.right,
        top: v.top,
        bottom: v.bottom,
      };
    const regionKey = this.viewKey();
    if (regionKey !== this.regionCacheKey) {
      this.pointRegion = [];
      const frustum = new THREE.Frustum().setFromProjectionMatrix(
        new THREE.Matrix4().multiplyMatrices(
          this.camera.projectionMatrix,
          this.camera.matrixWorldInverse,
        ),
      );
      const visit = (n) => {
        if (!frustum.intersectsSphere(n.sphere)) return;
        const r = this.pixelRadius(n);
        if (r > (this.cb.compact() ? 85 : 120) && n.indices.length > 12) {
          for (const child of this.split(n) || []) visit(child);
        } else frontier.push(n);
      };
      this.roots.forEach(visit);
      this.frontier = frontier;
      frontier.forEach((n) =>
        n.indices.forEach((i) => (this.pointRegion[i] = n)),
      );
      this.regionCacheKey = regionKey;
    }
    frontier.push(
      ...(this.frontier || []).filter((n) => !frontier.includes(n)),
    );
    const label = (id, text, position, action, major = false) => {
      if (!this.labelsOn) return;
      this.measure.font =
        this.labelMode === "archive"
          ? "500 12px Inter, sans-serif"
          : `${major ? 400 : 400} ${major ? 10 : 10}px "Eurostile",sans-serif`;
      const p = this.project(position),
        width = Math.ceil(this.measure.measureText(text).width + 20),
        height = 23,
        rect = { x: p.x - width / 2, y: p.y - 30, w: width, h: height };
      if (
        p.z < -1 ||
        p.z > 1 ||
        rect.x < available.left ||
        rect.x + width > available.right ||
        rect.y < available.top ||
        rect.y + height > available.bottom
      )
        return;
      if (
        used.some(
          (r) =>
            r.x < rect.x + rect.w &&
            r.x + r.w > rect.x &&
            r.y < rect.y + rect.h &&
            r.y + r.h > rect.y,
        )
      )
        return;
      used.push(rect);
      wanted.add(id);
      let el = this.labelElements.get(id);
      if (!el) {
        el = document.createElement("button");
        el.className = "world-label";
        el.hidden = true;
        this.labelLayer.append(el);
        this.labelElements.set(id, el);
      }
      el.textContent = text;
      el.title = text;
      el.classList.toggle("major", major);
      el.style.transform = `translate(${rect.x}px,${rect.y}px)`;
      el.style.width = width + "px";
      el.style.opacity = major ? ".95" : ".8";
      showLayer(el, 150, major ? 0.95 : 0.8);
      el.onclick = (e) => {
        e.stopPropagation();
        this.clearHover();
        action();
      };
    };
    if (this.labelMode === "archive") {
      const zoom = this.projectedZoom();
      const emitted = new Set();
      const named = (id, text, node, action, major = false) => {
        if (emitted.has(text.toLowerCase())) return;
        label(id, text, node, action, major);
        if (wanted.has(id)) emitted.add(text.toLowerCase());
      };
      if (
        zoom > 1.2 &&
        zoom < 3 &&
        this.cloud.material.uniforms.uShell.value < 0.8
      ) {
        const roots = this.roots
          .filter(
            (n) =>
              n.category !== "Unclassified" &&
              n.indices.filter((i) => this.visible[i]).length > 1,
          )
          .sort((a, b) => b.indices.length - a.indices.length);
        for (const n of roots.slice(0, this.cb.compact() ? 7 : 12))
          named(
            "root" + n.id,
            n.category,
            n.center,
            () => this.zoomRegion(n),
            true,
          );
      }
      if (zoom >= 1.7 && zoom < 6) {
        for (const n of frontier
          .filter(
            (n) =>
              n.depth && n.indices.filter((i) => this.visible[i]).length >= 4,
          )
          .slice(0, 24)) {
          const name = this.name(n);
          if (name.startsWith(n.category + " ·")) continue;
          named("node" + n.id, name, n.center, () => this.zoomRegion(n));
        }
      }
      if (zoom >= 5) {
        for (const n of frontier.slice(0, 30))
          for (const i of n.indices
            .filter((i) => this.visible[i] && this.renderedMask[i])
            .slice(0, 3))
            named("film" + i, this.points[i].title, this.position(i), () =>
              this.cb.onSelect(i),
            );
      }
    }
    if (this.labelMode === "all") {
      this.roots
        .slice()
        .sort((a, b) => b.indices.length - a.indices.length)
        .forEach((n) =>
          label(
            "root" + n.id,
            n.category,
            n.center,
            () => this.zoomRegion(n),
            true,
          ),
        );
      for (const n of frontier.slice(0, 80)) {
        if (n.depth && n.indices.length > 12)
          label("node" + n.id, this.name(n), n.center, () =>
            this.zoomRegion(n),
          );
        else if (
          n.indices.length <= 12 &&
          this.fitDistance /
            this.camera.position.distanceTo(this.controls.target) >
            5
        )
          for (const i of n.indices.slice(0, 3))
            if (this.visible[i] && this.renderedMask[i])
              label("film" + i, this.points[i].title, this.position(i), () =>
                this.cb.onSelect(i),
              );
      }
    }
    if (this.hoverPoint >= 0 && this.visible[this.hoverPoint]) {
      const i = this.hoverPoint,
        n = this.hoverRegion,
        zoom =
          this.fitDistance /
          this.camera.position.distanceTo(this.controls.target);
      const text =
        zoom < 3
          ? this.points[i].category
          : n && n.indices.length > 12
            ? this.name(n)
            : this.points[i].title;
      if (
        this.labelMode !== "archive" ||
        ![...wanted].some(
          (key) => this.labelElements.get(key)?.textContent === text,
        )
      )
        label(
          "hover-label",
          text,
          this.position(i),
          () => {
            if (n && n.indices.length > 3) this.zoomRegion(n);
            else this.cb.onSelect(i);
          },
          true,
        );
    }
    for (const [id, el] of this.labelElements)
      if (!wanted.has(id)) hideLayer(el, 120);
  }
}
