/** 固定順序的亂數，伺服器與瀏覽器、每一次畫出來才會相同 */
export function createRandom(seed: number) {
  let state = seed;
  return () => {
    // mulberry32；較簡單的乘法亂數，相鄰的兩個數會有關聯，星點會排成線
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), state | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296;
  };
}
