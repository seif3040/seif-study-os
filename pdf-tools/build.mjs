import { build } from "esbuild";
import { copyFile, cp } from "node:fs/promises";
for (const destination of ["extension", "client/public"]) {
  await build({ entryPoints: ["pdf-tools/editor.js"], bundle: true, format: "esm", target: "es2022", minify: true, outfile: destination + "/pdf-editor.js" });
  await copyFile("pdf-tools/pdf-editor.html", destination + "/pdf-editor.html");
  await copyFile("node_modules/pdfjs-dist/build/pdf.worker.min.mjs", destination + "/pdf.worker.mjs");
  await cp("node_modules/pdfjs-dist/cmaps", destination + "/cmaps", { recursive: true });
  await cp("node_modules/pdfjs-dist/standard_fonts", destination + "/standard_fonts", { recursive: true });
}