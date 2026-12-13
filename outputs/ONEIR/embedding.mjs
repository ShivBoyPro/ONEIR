import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
const builtIn = fileURLToPath(new URL("./oneir-embed", import.meta.url));
const binary = process.env.ONEIR_EMBEDDER || builtIn;
export async function embed(text) {
  if (!existsSync(binary)) return null;
  return new Promise((resolve) => {
    const child = execFile(
      binary,
      { timeout: 12000, maxBuffer: 65000 },
      (error, stdout) => {
        if (error) return resolve(null);
        try {
          const vector = JSON.parse(stdout.trim());
          resolve(
            Array.isArray(vector) &&
              vector.length > 0 &&
              vector.length <= 4096 &&
              vector.every(Number.isFinite)
              ? vector
              : null,
          );
        } catch {
          resolve(null);
        }
      },
    );
    child.stdin.on("error", () => {});
    child.stdin.end(JSON.stringify(text.slice(0, 50000)) + "\n");
  });
}
