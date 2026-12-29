import { getWallClock } from "@/lib/format-time";

const MINUTE = 60_000;
const DAY = 86_400_000;
// 相鄰兩次檢查時差的間隔。清單中的時區在這段時間內最多調整一次
const OFFSET_BLOCK = 32 * DAY;

/** 同一個時區反覆查詢各時刻的時差（毫秒）。查詢時區很慢，因此只查每段的頭尾，不同時才二分找出調整的時刻 */
export function createOffsetReader(timeZone: string) {
  const read = (time: number) => getWallClock(time, timeZone) - time;
  const edges = new Map<number, number>();
  const changes = new Map<number, number>();

  function readEdge(block: number): number {
    const known = edges.get(block);
    if (known !== undefined) return known;
    const offset = read(block * OFFSET_BLOCK);
    edges.set(block, offset);
    return offset;
  }

  function findChange(block: number, before: number): number {
    const known = changes.get(block);
    if (known !== undefined) return known;
    let low = block * OFFSET_BLOCK;
    let high = low + OFFSET_BLOCK;
    while (high - low > MINUTE) {
      const middle = Math.floor((low + high) / 2 / 1000) * 1000;
      if (read(middle) === before) low = middle;
      else high = middle;
    }
    changes.set(block, high);
    return high;
  }

  return (time: number): number => {
    const block = Math.floor(time / OFFSET_BLOCK);
    const before = readEdge(block);
    const after = readEdge(block + 1);
    if (before === after || time < findChange(block, before)) return before;
    return after;
  };
}
