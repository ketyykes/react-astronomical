import { BirthdayGlyph } from "@/components/birthday-glyph";
import { DilationGlyph } from "@/components/dilation-glyph";
import { GravityGlyph } from "@/components/gravity-glyph";
import { ScaleGlyph } from "@/components/scale-glyph";

/** 宇宙實驗室的項目，實驗室頁與首頁共用；id 對應 lab 語系檔的 experiments */
export const EXPERIMENTS = [
  { id: "black-hole", path: "/black-hole", image: "/black-hole.webp" },
  { id: "wormhole", path: "/wormhole", image: "/wormhole.webp" },
  { id: "time-dilation", path: "/time-dilation", image: DilationGlyph },
  { id: "gravity", path: "/gravity", image: GravityGlyph },
  { id: "scale", path: "/scale", image: ScaleGlyph },
  { id: "birthday", path: "/birthday", image: BirthdayGlyph },
] as const;

/** 純裝飾，名稱由旁邊的連結提供 */
export function ExperimentImage({
  image: Image,
  isLazy = false,
}: {
  image: (typeof EXPERIMENTS)[number]["image"];
  isLazy?: boolean;
}) {
  if (typeof Image !== "string") {
    return <Image />;
  }
  return (
    <img
      src={Image}
      alt=""
      width={1280}
      height={720}
      loading={isLazy ? "lazy" : undefined}
      fetchPriority={isLazy ? undefined : "high"}
      className="block h-auto w-full"
    />
  );
}
