// 從 NASA 系外行星資料庫隨機取 230 顆，位置與系外行星頁的圖相同：愈左愈熱、愈上愈大
const EXOPLANETS =
  "M35 100h0M37 32h0M38 130h0M50 129h0M51 121h0M56 144h0M62 37h0M63 27h0M63 31h0M64 26h0M64 27h0M65 23h0M67 133h0M68 94h0M68 108h0M69 125h0M72 40h0M72 43h0M73 33h0M74 32h0M74 38h0M74 102h0M74 107h0M74 121h0M75 100h0M76 16h0M76 23h0M76 37h0M76 117h0M76 121h0M78 50h0M78 84h0M79 70h0M79 118h0M80 102h0M80 107h0M80 145h0M81 31h0M83 126h0M84 123h0M85 35h0M85 112h0M85 115h0M85 139h0M86 36h0M86 46h0M86 121h0M86 139h0M87 39h0M87 77h0M87 78h0M87 123h0M88 95h0M89 23h0M89 40h0M89 116h0M90 36h0M91 36h0M91 121h0M92 112h0M93 40h0M93 119h0M93 126h0M94 39h0M94 126h0M96 52h0M96 121h0M97 55h0M97 101h0M97 114h0M97 116h0M97 129h0M98 101h0M98 113h0M99 54h0M99 102h0M101 102h0M101 105h0M102 42h0M103 43h0M103 103h0M103 108h0M104 105h0M104 116h0M105 39h0M105 130h0M106 100h0M106 127h0M107 101h0M108 87h0M108 102h0M108 108h0M109 82h0M111 124h0M112 100h0M112 105h0M113 75h0M113 105h0M113 121h0M113 122h0M114 93h0M114 107h0M115 87h0M115 91h0M115 96h0M115 110h0M115 123h0M116 96h0M116 98h0M117 36h0M117 79h0M117 89h0M117 98h0M118 129h0M119 98h0M120 100h0M120 106h0M120 107h0M120 110h0M120 120h0M121 37h0M121 43h0M121 72h0M121 96h0M121 116h0M122 42h0M122 57h0M122 107h0M123 38h0M123 51h0M123 93h0M123 121h0M124 111h0M124 138h0M125 40h0M125 106h0M125 134h0M126 62h0M126 81h0M126 128h0M127 95h0M127 122h0M129 103h0M131 84h0M131 98h0M132 99h0M132 140h0M134 96h0M135 39h0M135 97h0M135 104h0M136 42h0M136 86h0M137 42h0M137 66h0M137 111h0M139 103h0M140 41h0M140 141h0M141 37h0M141 79h0M141 89h0M141 101h0M142 36h0M142 106h0M143 106h0M144 111h0M145 101h0M147 113h0M148 100h0M150 52h0M150 93h0M150 94h0M151 98h0M152 76h0M152 109h0M152 129h0M153 62h0M153 138h0M155 99h0M156 41h0M157 37h0M159 38h0M160 101h0M161 134h0M162 101h0M163 66h0M165 100h0M165 106h0M166 74h0M167 38h0M167 136h0M168 104h0M169 36h0M170 39h0M170 44h0M170 109h0M171 72h0M172 115h0M175 61h0M176 87h0M176 99h0M179 35h0M180 79h0M181 100h0M186 37h0M188 37h0M188 78h0M188 92h0M195 40h0M196 87h0M197 40h0M198 37h0M198 93h0M215 41h0M215 47h0M217 41h0M222 39h0M225 40h0M228 42h0M230 40h0M233 98h0M244 39h0M255 37h0M256 39h0M262 39h0M274 36h0M288 39h0M294 42h0";

// 半徑（像素）與行星所在的角度，只是示意，不依比例
const ORBITS = [
  { radius: 26, angle: 200, size: 2.5 },
  { radius: 42, angle: 320, size: 3.5 },
  { radius: 60, angle: 75, size: 3.5 },
  { radius: 80, angle: 165, size: 3 },
  { radius: 112, angle: 350, size: 7 },
  { radius: 146, angle: 212, size: 6 },
];

/** 太陽系的示意圖：斜看的軌道與行星，地球用強調色 */
export function SolarSystemGlyph() {
  return (
    <svg aria-hidden viewBox="0 0 320 180" className="block w-full bg-sky">
      <g transform="translate(160 90)">
        {ORBITS.map(({ radius, angle, size }, index) => {
          const radians = (angle * Math.PI) / 180;
          return (
            <g key={radius}>
              <ellipse rx={radius} ry={radius * 0.5} className="fill-none stroke-constellation" />
              <circle
                cx={Math.round(radius * Math.cos(radians))}
                cy={Math.round(radius * 0.5 * Math.sin(radians))}
                r={size}
                className={index === 2 ? "fill-primary" : "fill-star"}
              />
            </g>
          );
        })}
        <circle r="9" className="fill-moon" />
      </g>
    </svg>
  );
}

/** 系外行星的示意圖，圈出地球的位置 */
export function ExoplanetGlyph() {
  return (
    <svg aria-hidden viewBox="0 0 320 180" className="block w-full bg-sky">
      <path d={EXOPLANETS} strokeWidth="2.5" strokeLinecap="round" className="stroke-star" />
      <circle cx="186" cy="136" r="3.5" className="fill-planet" />
      <circle cx="186" cy="136" r="9" strokeWidth="1.5" className="fill-none stroke-primary" />
    </svg>
  );
}
