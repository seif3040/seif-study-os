const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "../app");
function visit(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) { visit(file); continue; }
    if (!entry.name.endsWith(".tsx") || (path.basename(dir) === "(tabs)" && ["_layout.tsx", "more.tsx", "today.tsx", "plan.tsx", "studio.tsx"].includes(entry.name))) continue;
    const source = fs.readFileSync(file, "utf8");
    const updated = source
      .replace(/\bborderRadius:\s*1[0-8]\b/g, "borderRadius: 21")
      .replace(/(\btitle:\s*\{[^}\n]*?fontSize:\s*)(?:2[6-9]|3[01])\b/g, (_, prefix) => `${prefix}34`)
      .replace(/(\bhero:\s*\{[^}\n]*?backgroundColor:\s*)colors\.primary\b/g, "$1colors.primarySoft")
      .replace(/(\bheroDate:\s*\{[^}\n]*?color:\s*)["']#[a-fA-F0-9]{6}["']/g, "$1colors.muted")
      .replace(/(\bheroTitle:\s*\{[^}\n]*?color:\s*)["']#fff(?:fff)?["']/g, "$1colors.foreground")
      .replace(/(\bheroHint:\s*\{[^}\n]*?color:\s*)["']#fff(?:fff)?["']/g, "$1colors.muted")
      .replace(/(\bheroLabel:\s*\{[^}\n]*?color:\s*)["']#[a-fA-F0-9]{6}["']/g, "$1colors.primary")
      .replace(/(\bheroValue:\s*\{[^}\n]*?color:\s*)["']#fff(?:fff)?["']/g, "$1colors.foreground")
      .replace(/(\b(?:buttonText|primaryText|selectedText|playText|logoText):\s*\{[^}\n]*?color:\s*)["']#fff(?:fff)?["']/g, "$1colors.buttonForeground");
    if (updated !== source) { fs.writeFileSync(file, updated); process.stdout.write(`${path.relative(root, file)}\n`); }
  }
}
visit(root);
