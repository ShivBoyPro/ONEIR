export const FIELD_DEFAULTS = {
  seed: 71327,
  particleCount: null,
  shapeInfluence: 0.9,
  backgroundDensity: 0.05,
  noiseScale: 0.012,
  noiseStrength: 1.05,
  clusteringIntensity: 3,
  depth: 145,
  pointSize: 0.82,
  brightness: 1,
  bloom: 0.16,
};
export function sanitizeFieldConfig(input = {}, count = 67916) {
  const c = { ...FIELD_DEFAULTS, ...input };
  for (const [k, min, max] of [
    ["shapeInfluence", 0, 1],
    ["backgroundDensity", 0.01, 0.5],
    ["noiseScale", 0.004, 0.035],
    ["noiseStrength", 0, 1.5],
    ["clusteringIntensity", 0.5, 4],
    ["depth", 65, 260],
    ["pointSize", 0.5, 2],
    ["brightness", 0.4, 1.8],
    ["bloom", 0, 0.5],
  ]) {
    const value = Number(c[k]);
    c[k] = Math.max(
      min,
      Math.min(max, Number.isFinite(value) ? value : FIELD_DEFAULTS[k]),
    );
  }
  c.particleCount = Math.max(
    Math.min(2000, count),
    Math.min(count, Math.round(Number(c.particleCount) || count)),
  );
  c.seed = Number(c.seed) >>> 0;
  return c;
}
export function hashString(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++)
    h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
