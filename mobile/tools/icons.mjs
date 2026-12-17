// Draws the app icon and the blank launch screen (the app opens with its own animation) for Android and iOS from the site's flower (public of the site, favicon.svg).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WHITE = "#ffffff";
const flower = fs.readFileSync(path.join(here, "../new/public/favicon.svg"), "utf8");
const white = flower.replace(/fill="(?!none)[^"]*"/g, 'fill="#ffffff"');
const gold = flower.replace(/fill="(?!none)[^"]*"/g, 'fill="#b08a4a"');

/** The flower centred on a square; share: its width as a part of the side. */
async function square(size, share, background, svg = gold) {
  const width = Math.round(size * share);
  const mark = await sharp(Buffer.from(svg), { density: 600 }).resize({ width, height: width, fit: "contain", background: "#0000" }).png().toBuffer();
  const image = sharp({ create: { width: size, height: size, channels: 4, background: background ?? "#0000" } }).composite([{ input: mark, gravity: "centre" }]);
  return background ? image.flatten({ background }).removeAlpha().png() : image.png();
}
async function save(file, image) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  await (await image).toFile(file);
}

const res = path.join(here, "android/app/src/main/res");
if (fs.existsSync(res)) {
  for (const [name, scale] of Object.entries({ mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 })) {
    const dir = path.join(res, `mipmap-${name}`);
    // Android crops the outer third of an adaptive icon.
    await save(path.join(dir, "ic_launcher_foreground.png"), square(108 * scale, 0.5));
    const round = Buffer.from(`<svg width="${48 * scale}" height="${48 * scale}"><circle cx="50%" cy="50%" r="50%"/></svg>`);
    const plain = await (await square(48 * scale, 0.72, WHITE)).toBuffer();
    for (const file of ["ic_launcher.png", "ic_launcher_round.png"]) {
      await sharp(plain).ensureAlpha().composite([{ input: round, blend: "dest-in" }]).png().toFile(path.join(dir, file));
    }
    // Android paints notification icons itself and needs a white shape.
    await save(path.join(res, `drawable-${name}`, "ic_notification.png"), square(24 * scale, 0.96, undefined, white));
  }
}
const ios = path.join(here, "ios/App/App/Assets.xcassets");
if (fs.existsSync(ios)) {
  await save(path.join(ios, "AppIcon.appiconset/AppIcon-512@2x.png"), square(1024, 0.74, WHITE));
  for (const file of fs.readdirSync(path.join(ios, "Splash.imageset")).filter((item) => item.endsWith(".png"))) {
    await save(path.join(ios, "Splash.imageset", file), sharp({ create: { width: 2732, height: 2732, channels: 3, background: "#fffdfb" } }).png());
  }
}
// For the store pages.
await save(path.join(here, "store/google-play-icon-512.png"), square(512, 0.74, WHITE));
await save(path.join(here, "store/app-store-icon-1024.png"), square(1024, 0.74, WHITE));
console.log("icons ready");
