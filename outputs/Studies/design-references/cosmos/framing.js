import {Galaxy} from '../../Hybrid/Motion/cine/galaxy'
import {Box3, Sphere, Vector3, MathUtils} from '../../Hybrid/Motion/cine/vendor/three.module.js'

const forward = new Vector3(0, 0, 1)
const overviewFov = 16

export class ArchiveGalaxy extends Galaxy {
  fit(animate = true) {
    if (!this.cloud || !this.points.length) return
    this.worldBounds = new Box3().setFromBufferAttribute(this.cloud.geometry.attributes.position)
    this.worldSphere = this.worldBounds.getBoundingSphere(new Sphere())
    const target = this.worldBounds.getCenter(new Vector3())
    const viewport = this.viewport()
    const tangent = Math.tan(MathUtils.degToRad(overviewFov / 2))
    const slopes = [
      tangent * (viewport.right - viewport.left) / innerHeight / 1.06,
      tangent * (viewport.bottom - viewport.top) / innerHeight / 1.06,
    ]
    const positions = this.points.map(({x3,y3,z3}) => [x3,y3,z3 - target.z])

    // Cineverse's perspective fit uses distance minus each point's view depth.
    // At a fixed distance, intersect each point's allowed target interval.
    function interval(axis, distance) {
      let low = -Infinity, high = Infinity
      for (const point of positions) {
        const span = (distance - point[2]) * slopes[axis]
        low = Math.max(low, point[axis] - span)
        high = Math.min(high, point[axis] + span)
      }
      return [low, high]
    }

    let near = Math.max(.1, this.worldBounds.max.z - target.z + this.camera.near * 2)
    let far = near + this.worldSphere.radius / Math.min(...slopes) + .1
    for (let i = 0; i < 32; i++) {
      const middle = (near + far) / 2
      if ([0,1].every(axis => {
        const [low, high] = interval(axis, middle)
        return low <= high
      })) far = middle
      else near = middle
    }

    // Center the projected extremes, including the axis that did not limit fit.
    for (const axis of [0,1]) {
      let [low, high] = interval(axis, far)
      for (let i = 0; i < 28; i++) {
        const center = (low + high) / 2
        let min = Infinity, max = -Infinity
        for (const point of positions) {
          const projected = (point[axis] - center) / (far - point[2])
          min = Math.min(min, projected)
          max = Math.max(max, projected)
        }
        if (min + max > 0) low = center
        else high = center
      }
      target.setComponent(axis, (low + high) / 2)
    }

    this.history = []
    this.cb.onHistory(0)
    this.overviewMode = true
    this.fitDistance = far
    this.controls.maxDistance = Math.max(9000, far * 1.5)
    this.go(target, far, false, animate, forward, this.controls.minDistance, overviewFov)
  }
}
