// 重新產生宇宙的大小頁即時畫面的照片 src/routes/($lang).scale/live-scale/photos/<天體>.webp
// 需要 ImageMagick 的 convert（含 WebP 支援）與網路：node apps/web/scripts/generate-scale-photos.ts
// 來源與授權：ESO 與 ESA/Hubble 的影像是 CC BY 4.0，逐張的作者寫在頁面的說明；
// 臺灣取自 NASA EOSDIS GIBS 的 Blue Marble Next Generation，不受著作權限制。
// 照片的範圍與天體大小的比例寫在 live-scale/scale-bodies.ts，裁切改變時要一起改
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ESO = "https://cdn.eso.org/images";
// 臺灣本島以外設為透明但保留顏色：先挑出陸地，再只留下和中央相連的部分
const KEEP_ISLAND = [
  "(",
  "+clone",
  "-fx",
  "g-b>0.086&&r>0.07",
  "-colorspace",
  "sRGB",
  "-type",
  "TrueColor",
  "-fill",
  "red",
  "-draw",
  "color 400,400 floodfill",
  "-fill",
  "black",
  "+opaque",
  "red",
  "-fill",
  "white",
  "-opaque",
  "red",
  "-morphology",
  "Close",
  "Disk:3.5",
  "-blur",
  "0x1.5",
  ")",
  "-alpha",
  "off",
  "-compose",
  "CopyOpacity",
  "-composite",
  "-define",
  "webp:exact=true",
].flat();
const PHOTOS: Record<string, { url: string; options: string[]; quality: number }> = {
  // 緯度 21.6 到 25.6 度，寬度依緯度換算成一樣的公里數
  taiwan: {
    url: "https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&REQUEST=GetMap&VERSION=1.1.1&LAYERS=BlueMarble_NextGeneration&SRS=EPSG:4326&BBOX=118.77,21.6,123.13,25.6&WIDTH=900&HEIGHT=900&FORMAT=image/jpeg",
    options: ["-resize", "800x800!", "-level", "2%,62%", "-gamma", "1.15", ...KEEP_ISLAND],
    quality: 78,
  },
  // 視野 6.8 角分的正方形，裁成暗雲寬度的 1.9 倍
  "dark-cloud": {
    url: `${ESO}/screen/eso0102a.jpg`,
    options: ["-crop", "1190x1190+0+10", "+repage", "-resize", "640x640!"],
    quality: 60,
  },
  // 視野 60 × 47 角分，寬度約 23 光年
  "orion-nebula": { url: `${ESO}/screen/eso1723a.jpg`, options: ["-resize", "800x"], quality: 72 },
  // 視野 62 角分，裁成 32 角分，約 1500 光年
  "tarantula-nebula": {
    url: `${ESO}/publicationjpg/eso0650a.jpg`,
    options: ["-resize", "4000x", "-crop", "2050x2050+935+15", "+repage", "-resize", "720x720!"],
    quality: 68,
  },
  // 視野 7.7 × 8.6 度
  "large-magellanic-cloud": {
    url: `${ESO}/screen/eso1914a.jpg`,
    options: ["-resize", "640x"],
    quality: 62,
  },
  // 藝術家依觀測資料畫的正面圖；太陽離中心 2 萬 6 千光年，整張圖寬約 14 萬光年，裁成 10 萬 5 千光年
  "milky-way": {
    url: `${ESO}/screen/eso1339g.jpg`,
    options: ["-gravity", "center", "-crop", "960x960+0+0", "+repage", "-resize", "800x800!"],
    quality: 72,
  },
  // 噴流轉成水平，寬度是兩端距離的 1.1 倍
  "hercules-a": {
    url: "https://cdn.esahubble.org/archives/images/screen/opo1247a.jpg",
    options: [
      "-background",
      "black",
      "-virtual-pixel",
      "black",
      "-distort",
      "SRT",
      "-27.5",
      "-resize",
      "800x",
    ],
    quality: 72,
  },
};

const outputDir = fileURLToPath(
  new URL("../src/routes/($lang).scale/live-scale/photos/", import.meta.url),
);
mkdirSync(outputDir, { recursive: true });
const workDir = mkdtempSync(join(tmpdir(), "scale-"));

for (const [name, { url, options, quality }] of Object.entries(PHOTOS)) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${name} 回傳 ${response.status}`);
  const source = join(workDir, `${name}.jpg`);
  writeFileSync(source, Buffer.from(await response.arrayBuffer()));
  const output = join(outputDir, `${name}.webp`);
  execFileSync("convert", [source, ...options, "-strip", "-quality", String(quality), output]);
  console.log(`${name}　${Math.round(statSync(output).size / 1024)} KB`);
}
rmSync(workDir, { recursive: true });
