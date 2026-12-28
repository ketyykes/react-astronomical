import { readdirSync, readFileSync } from "node:fs";

import { expect, test } from "vite-plus/test";

import { SUPPORTED_LOCALES } from "@/i18n/config";
import { getShareImage } from "@/lib/share-image";
import { PUBLIC_PAGES } from "@/lib/site-pages";

const PUBLIC_DIR = new URL("../../public/", import.meta.url);
const MAX_BYTES = 90 * 1024;

/** 從 JPEG 檔頭的 SOF 區段讀出寬高，不是 JPEG 就丟出錯誤 */
function readJpegSize(file: Buffer) {
  if (file.readUInt16BE(0) !== 0xffd8) throw new Error("不是 JPEG");

  // 逐段前進：兩個位元組的標記，接著是含長度欄位本身的區段長度
  let offset = 2;
  while (file[offset + 1] < 0xc0 || file[offset + 1] > 0xc2) {
    offset += 2 + file.readUInt16BE(offset + 2);
  }
  return { height: file.readUInt16BE(offset + 5), width: file.readUInt16BE(offset + 7) };
}

test("share_images_meet_size_limits", () => {
  const expected = PUBLIC_PAGES.flatMap(({ path }) =>
    SUPPORTED_LOCALES.map((locale) => getShareImage(path, locale).path),
  );
  const files = readdirSync(new URL("og/", PUBLIC_DIR)).map((name) => `/og/${name}`);

  // 新增頁面卻沒有圖、或頁面移除後留下的舊圖都會失敗
  expect(files.sort()).toEqual(expected.sort());
  for (const path of files) {
    const file = readFileSync(new URL(path.slice(1), PUBLIC_DIR));

    expect(readJpegSize(file), path).toEqual({ width: 1200, height: 630 });
    expect(file.length, path).toBeLessThanOrEqual(MAX_BYTES);
  }
});
