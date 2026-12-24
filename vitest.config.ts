import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vitest/config";

// Next.js imports a picture as its address and size. Tests draw screens that show pictures, so they
// get the same shape; the size does not matter to what a test reads.
function importPicturesLikeNext(): Plugin {
  return {
    name: "import-pictures-like-next",
    enforce: "pre",
    load(id) {
      if (!/\.(png|jpe?g|webp|avif|gif|svg)$/.test(id)) return null;
      const src = `/${path.basename(id)}`;
      return `export default ${JSON.stringify({ src, width: 100, height: 100 })};`;
    },
  };
}

export default defineConfig({
  plugins: [importPicturesLikeNext()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    // Some tests simulate hundreds of fights, which takes a slow computer more than the usual 5 seconds.
    testTimeout: 30_000,
    include: ["src/**/*.test.ts", "tests/**/*.test.ts"],
  },
});
