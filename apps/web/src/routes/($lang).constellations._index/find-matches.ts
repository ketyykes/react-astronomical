import { CONSTELLATION_IDS, type IauConstellationId } from "@/lib/astronomy/constellation-ids";
import resources from "@/locales";

// 去掉大小寫與變音符號的差別，例如 Boötes 與 bootes
function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Mark}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

// 所有語系的名稱、別名與縮寫，每個字前面都有空格
function getSearchText(id: IauConstellationId): string {
  const names = Object.values(resources).flatMap(({ constellations }) => {
    const aliases: Partial<Record<IauConstellationId, string>> = constellations.aliases;
    return [constellations.names[id], aliases[id] ?? ""];
  });
  return ` ${normalize([...names, id].join(" "))}`;
}

/** 名稱符合的星座。中文可從任何一個字開始；英文與拉丁文從字首開始，輸入 ori 才不會列出一堆 */
export function findMatches(query: string): Set<IauConstellationId> {
  const text = normalize(query);
  const target = /^[a-z]/.test(text) ? ` ${text}` : text;
  return new Set(CONSTELLATION_IDS.filter((id) => getSearchText(id).includes(target)));
}
