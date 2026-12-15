import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { dirname, resolve } from "node:path";

const outputDir = resolve("public");
const vendorDir = resolve("vendor");

// Copy local GSAP + Plugins UMD bundles (works over both http:// and file://)
mkdirSync(vendorDir, { recursive: true });
const gsapFiles = [
  "gsap.min.js",
  "ScrollTrigger.min.js",
  "CustomEase.min.js",
  "SplitText.min.js",
  "ScrambleTextPlugin.min.js",
];
for (const file of gsapFiles) {
  const src = resolve("node_modules/gsap/dist", file);
  if (!existsSync(src)) {
    throw new Error(`Missing GSAP file: ${src}. Run npm install first.`);
  }
  copyFileSync(src, resolve(vendorDir, file));
}

const sceneDir = resolve("src/media/scenes");
const sceneFiles = existsSync(sceneDir)
  ? readdirSync(sceneDir)
      .filter((f) => f.endsWith(".webp"))
      .sort()
      .map((f) => `src/media/scenes/${f}`)
  : [];

const filesToPublish = [
  "index.html",
  "watch.html",
  "style.css",
  "script.js",
  "vendor/gsap.min.js",
  "vendor/ScrollTrigger.min.js",
  "vendor/CustomEase.min.js",
  "vendor/SplitText.min.js",
  "vendor/ScrambleTextPlugin.min.js",
  "src/media/poster.webp",
  ...sceneFiles,
  "src/videos/routine-hero.mp4",
];

rmSync(outputDir, { recursive: true, force: true });
mkdirSync(outputDir, { recursive: true });

for (const relPath of filesToPublish) {
  const src = resolve(relPath);
  if (!existsSync(src)) {
    throw new Error(`Missing required asset: ${relPath}`);
  }
  const dest = resolve(outputDir, relPath);
  mkdirSync(dirname(dest), { recursive: true });
  copyFileSync(src, dest);
}

console.log(`Built ${filesToPublish.length} files into public/.`);
