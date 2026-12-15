import { Galaxy } from "./galaxy.js";
import { Box3, Sphere, Vector3, MathUtils } from "three";

const forward = new Vector3(0, 0, 1);
const overviewFov = 16;

export class ArchiveGalaxy extends Galaxy {
  projectedZoom() {
    const distance = this.camera.position.distanceTo(this.controls.target);
    return (
      ((this.fitDistance / distance) *
        Math.tan(MathUtils.degToRad(overviewFov / 2))) /
      Math.tan(MathUtils.degToRad(this.camera.fov / 2))
    );
  }
  fit(animate = true) {
    if (!this.cloud || !this.points.length) return;
    const active = this.visible.some(Boolean)
      ? this.points.filter((_, i) => this.visible[i])
      : this.points;
    this.worldBounds = new Box3().setFromPoints(
      active.map((p) => new Vector3(p.x3, p.y3, p.z3)),
    );
    // The opening shell encloses the furthest active core in every orientation.
    const target = this.worldBounds.getCenter(new Vector3());
    const radius = active.reduce(
      (r, p) =>
        Math.max(
          r,
          Math.hypot(p.x3 - target.x, p.y3 - target.y, p.z3 - target.z),
        ),
      1,
    );
    this.worldSphere = new Sphere(target.clone(), radius);
    const viewport = this.viewport();
    const tangent = Math.tan(MathUtils.degToRad(overviewFov / 2));
    const diameter = Math.min(
      (viewport.right - viewport.left) * 0.84,
      (viewport.bottom - viewport.top) * 0.9,
      innerHeight * 0.55,
    );
    const slope = (tangent * diameter) / innerHeight;
    const far = radius * Math.hypot(1, 1 / slope);

    this.history = [];
    this.cb.onHistory(0);
    this.overviewMode = true;
    this.fitDistance = far;
    this.controls.maxDistance = Math.max(9000, far * 1.5);
    this.go(
      target,
      far,
      false,
      animate,
      forward,
      this.controls.minDistance,
      overviewFov,
    );
  }
}
