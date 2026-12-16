import { Galaxy } from "./galaxy.js";
import { Sphere, Vector3, MathUtils, Spherical } from "three";
import { radius } from "../components/ui/geo-globe";

// OrbitControls stores heading and dolly on an independent rig. At home the
// optical center is exactly zero. Zoom in narrows the lens, zoom out exits.
export class ArchiveGalaxy extends Galaxy {
  projectedZoom() {
    return radius / this.controls.object.position.length();
  }
  syncCamera() {
    const rig = this.controls.object,
      distance = rig.position.length();
    this.camera.quaternion.copy(rig.quaternion);
    this.camera.position
      .copy(rig.position)
      .setLength(Math.max(0, distance - radius - 1e-8));
    this.camera.fov = MathUtils.radToDeg(
      2 *
        Math.atan(
          Math.tan(MathUtils.degToRad(this.homeFov / 2)) *
            Math.min(1, distance / radius),
        ),
    );
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
  }
  fit(animate = true) {
    if (!this.cloud) return;
    this.worldSphere = new Sphere(new Vector3(), radius);
    this.fitDistance = radius;
    this.homeFov = innerWidth < 760 ? 118 : 103;
    this.controls.enablePan = false;
    this.controls.minDistance = radius * 0.12;
    this.controls.maxDistance = radius + this.distanceForHome();
    this.history = [];
    this.cb.onHistory(0);
    // Aim through the nearest occupied meridian, including single-record archives.
    let index = 0,
      best = Infinity;
    this.points.forEach((p, i) => {
      if (this.visible[i] && p.z3 < best) {
        best = p.z3;
        index = i;
      }
    });
    this.fly(this.position(index).negate(), radius, animate);
  }
  distanceForHome() {
    const v = this.viewport();
    const slope =
      (Math.tan(MathUtils.degToRad(this.homeFov / 2)) *
        0.84 *
        Math.max(40, Math.min(v.right - v.left, v.bottom - v.top))) /
      innerHeight;
    return radius * Math.hypot(1, 1 / slope);
  }
  resize() {
    super.resize();
    if (this.cloud && this.homeFov) {
      this.controls.maxDistance = radius + this.distanceForHome();
      this.controls.update();
    }
  }
  fly(direction, distance, animate = true) {
    this.cancelWheel();
    cancelAnimationFrame(this.animation);
    this.clearHover();
    this.offsetCamera();
    const rig = this.controls.object;
    const start = new Spherical().setFromVector3(rig.position);
    const end = new Spherical().setFromVector3(direction).makeSafe();
    const delta =
      MathUtils.euclideanModulo(
        end.theta - start.theta + Math.PI,
        2 * Math.PI,
      ) - Math.PI;
    const time = performance.now();
    this.flying = true;
    const tick = (now) => {
      const t =
        !animate || matchMedia("(prefers-reduced-motion: reduce)").matches
          ? 1
          : MathUtils.smoothstep(now - time, 0, 430);
      rig.position.setFromSphericalCoords(
        MathUtils.lerp(start.radius, distance, t),
        MathUtils.lerp(start.phi, end.phi, t),
        start.theta + delta * t,
      );
      if (t === 1) rig.position.copy(direction).setLength(distance);
      this.controls.update();
      this.syncCamera();
      this.request();
      if (t < 1) this.animation = requestAnimationFrame(tick);
      else this.flying = false;
    };
    tick(time);
  }
  zoom(f) {
    const p = this.controls.object.position.clone();
    this.fly(
      p,
      MathUtils.clamp(
        p.length() / f,
        this.controls.minDistance,
        this.controls.maxDistance,
      ),
    );
  }
  focusFilm(i) {
    this.fly(this.position(i).negate(), radius * 0.62);
  }
  previewFilm(i) {
    this.previewIndex = i;
    this.setSelection(i);
    this.focusFilm(i);
  }
  zoomRegion(n) {
    this.focusFilm(n.indices[0]);
  }
}
