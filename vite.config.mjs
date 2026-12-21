import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";
import fs from "node:fs";
import crypto from "node:crypto";
export default defineConfig(({ mode, command }) => {
  const demo = mode === "demo";
  return {
    base: "./",
    define: { __DEMO__: JSON.stringify(demo) },
    build: { outDir: demo ? "preview" : "dist", assetsInlineLimit: 60000 },
    plugins: [
      ...(demo ? [viteSingleFile()] : []),
      {
        name: "isolate-builds",
        enforce: "post",
        transformIndexHtml(html) {
          if (demo)
            return html.replace(
              /<link[^>]+(?:icon-|manifest.webmanifest)[^>]*>/g,
              "",
            );
          if (command === "serve") return html;
          return html.replace(
            '<meta charset="utf-8"/>',
            (m) =>
              m +
              `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; connect-src 'self' https://*.supabase.co wss://*.supabase.co; object-src 'none'; base-uri 'none'; form-action 'none'"/>`,
          );
        },
        closeBundle() {
          if (demo || command === "serve") return;
          const paths = fs
            .readdirSync("dist", { recursive: true })
            .filter((p) => fs.statSync("dist/" + p).isFile() && p !== "sw.js");
          const hash = crypto.createHash("sha256");
          for (const p of [...paths, "sw.js"])
            hash.update(fs.readFileSync("dist/" + p));
          fs.writeFileSync(
            "dist/sw.js",
            fs
              .readFileSync("dist/sw.js", "utf8")
              .replace("/*FILES*/[]", JSON.stringify(paths))
              .replace("__BUILD__", hash.digest("hex").slice(0, 12)),
          );
        },
      },
    ],
  };
});
