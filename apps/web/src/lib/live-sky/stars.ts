/** stars.bin 每顆星的大小；依序是赤經（uint16）、赤緯（int16）、視星等與色指數（各 uint8），由亮到暗 */
export const STAR_BYTES = 6;

/** 每顆星解成四個數：赤經與赤緯（J2000，弧度）、視星等、色指數 B−V */
export function decodeStars(buffer: ArrayBuffer): Float32Array {
  const view = new DataView(buffer);
  const count = buffer.byteLength / STAR_BYTES;
  const stars = new Float32Array(count * 4);
  for (let index = 0; index < count; index += 1) {
    const offset = index * STAR_BYTES;
    stars[index * 4] = (view.getUint16(offset, true) / 65535) * 2 * Math.PI;
    stars[index * 4 + 1] = (view.getInt16(offset + 2, true) / 32767) * (Math.PI / 2);
    stars[index * 4 + 2] = view.getUint8(offset + 4) / 30 - 2;
    stars[index * 4 + 3] = view.getUint8(offset + 5) / 100 - 0.4;
  }
  return stars;
}
