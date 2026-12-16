import {
  BufferGeometry,
  Float32BufferAttribute,
  LineBasicMaterial,
  LineSegments,
} from "three";
import { surface } from "../components/ui/geo-globe";
// Only the archive mesh draws points. A continuous graticule shows curvature
// even in a sparse archive. Both sides are visible from outside.
export function current(g) {
  const lines = [];
  for (let lat = -75; lat <= 75; lat += 15)
    for (let lon = 0; lon < 360; lon += 2)
      lines.push(...surface(lat, lon), ...surface(lat, lon + 2));
  for (let lon = 0; lon < 360; lon += 15)
    for (let lat = -90; lat < 90; lat += 2)
      lines.push(...surface(lat, lon), ...surface(lat + 2, lon));
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(lines, 3));
  const grid = new LineSegments(
    geometry,
    new LineBasicMaterial({
      color:
        document.documentElement.dataset.theme === "light"
          ? 0x000000
          : 0xffffff,
      transparent: true,
      opacity: 0.09,
      depthWrite: false,
    }),
  );
  g.scene.add(grid);
  g.highlight.visible = false;
  return () => {
    g.syncCamera();
    const zoom = g.projectedZoom();
    g.cloud.material.uniforms.uZoom.value = zoom;
    grid.material.opacity = 0.045 + 0.055 * Math.min(1, zoom);
  };
}
