import { getJump, WORLDS } from "@/lib/physics/gravity";

// 單位是公分，腳底在原點、往上為負；身高 170 公分
const POSES = {
  stand: "M0 -136V-84M0 -128L-14 -106L-17 -82M0 -128L14 -106L17 -82M0 -84L-9 -3M0 -84L9 -3",
  jump: "M0 -136V-84M0 -126L-22 -146L-25 -174M0 -126L22 -146L25 -174M0 -84L-13 -46L-8 -3M0 -84L13 -46L8 -3",
};

/** 一個簡單的人形，跳在空中時舉起雙手 */
export function Person({ isAirborne }: { isAirborne: boolean }) {
  return (
    <g strokeWidth="6" strokeLinecap="round" strokeLinejoin="round">
      <circle cy="-157" r="13" className="fill-current" />
      <path d={isAirborne ? POSES.jump : POSES.stand} className="fill-none stroke-current" />
    </g>
  );
}

// 由左到右重力愈來愈弱
const JUMPERS = (["jupiter", "earth", "mars", "moon"] as const).map((id, index) => ({
  id,
  x: 67 + index * 62,
  height: getJump(WORLDS.find((world) => world.id === id)!.ratio).height,
}));
const PIXELS_PER_METER = 38;

/** 星球重力的示意圖：木星、地球、火星與月球上的人跳到最高點；比例與蟲洞的圖相同 */
export function GravityGlyph() {
  return (
    <svg aria-hidden viewBox="0 0 320 180" className="block w-full bg-sky">
      <path d="M32 158H288" className="stroke-foreground" />
      {JUMPERS.map(({ id, x, height }) => (
        <g
          key={id}
          transform={`translate(${x} ${158 - height * PIXELS_PER_METER})`}
          className={id === "earth" ? "text-primary" : "text-foreground"}
        >
          <path d={`M0 0V${height * PIXELS_PER_METER}`} className="stroke-constellation" />
          <g transform={`scale(${PIXELS_PER_METER / 100})`}>
            <Person isAirborne />
          </g>
        </g>
      ))}
    </svg>
  );
}
