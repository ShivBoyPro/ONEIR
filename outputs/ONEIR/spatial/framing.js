import { Galaxy } from "./galaxy.js";
import { Sphere, Vector3, MathUtils, Spherical } from "three";
import { radius } from "../components/ui/geo-globe";

// The external rig moves from the fitted atlas to the hollow center.
// Below one radius, dolly becomes optical zoom.
export class ArchiveGalaxy extends Galaxy {
  projectedZoom() {
    return this.controls.maxDistance / this.controls.object.position.length();
  }
  syncCamera() {
    const rig = this.controls.object,
      distance = rig.position.length();
    this.camera.quaternion.copy(rig.quaternion);
    const t = Math.max(0,(distance-radius)/(this.controls.maxDistance-radius));
    // Compensate for widening the lens so zooming in always enlarges Earth.
    this.camera.fov = MathUtils.lerp(this.homeFov,98,(1-t)**2)*Math.min(1,distance/radius);
    const lens = Math.tan(MathUtils.degToRad(this.homeFov/2)) /
      Math.tan(MathUtils.degToRad(this.camera.fov/2));
    this.camera.position.copy(rig.position).setLength(t*lens*this.homeDistance);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
  }
  fit(animate = true) {
    if (!this.cloud) return;
    this.worldSphere = new Sphere(new Vector3(), radius);
    this.fitDistance = radius;
    this.homeFov = 24;
    this.controls.enablePan = false;
    this.controls.minDistance = radius * 0.12;
    this.controls.maxDistance = 3.2 * radius;
    this.history = [];
    this.cb.onHistory(0);
    this.fly(new Vector3(-.145,.53,1),this.controls.maxDistance,animate);
  }
  distanceForHome() {
    const v = this.viewport();
    const slope =
      (Math.tan(MathUtils.degToRad(this.homeFov / 2)) *
        0.94 *
        Math.max(40, Math.min(v.right - v.left, v.bottom - v.top))) /
      innerHeight;
    return radius * Math.hypot(1, 1 / slope);
  }
  resize() {
    super.resize();
    if (this.cloud && this.homeFov) {
      this.homeDistance = this.distanceForHome();
    }
  }
  fly(direction, distance, animate = true) {
    this.cancelWheel();
    cancelAnimationFrame(this.animation);
    this.clearHover();
    this.offsetCamera();
    this.homeDistance = this.distanceForHome();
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
