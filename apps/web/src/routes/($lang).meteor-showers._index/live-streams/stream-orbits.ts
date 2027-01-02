import type { MeteorShowerId } from "@/lib/astronomy/meteor-showers";

/** 繞太陽的軌道：離心率、近日點距離（AU），以及傾角、升交點黃經、近日點幅角（度，J2000 黃道） */
export interface StreamOrbit {
  eccentricity: number;
  perihelion: number;
  inclination: number;
  node: number;
  argument: number;
  // 塵埃帶在離太陽 1 AU 的地方大約多寬（AU）；實際寬度沒有一定的邊界，只是示意
  spread: number;
}

// 軌道根數取自 JPL 小天體資料庫（https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html）。
// 哈雷彗星現在的軌道離地球較遠，塵埃是更早以前留下的，散得比較開
export const STREAM_ORBITS = {
  thatcher: {
    eccentricity: 0.98347,
    perihelion: 0.9207,
    inclination: 79.7733,
    node: 31.8674,
    argument: 213.4496,
    spread: 0.045,
  },
  halley: {
    eccentricity: 0.96794,
    perihelion: 0.57486,
    inclination: 162.19053,
    node: 59.09895,
    argument: 112.24143,
    spread: 0.1,
  },
  "swift-tuttle": {
    eccentricity: 0.96323,
    perihelion: 0.95952,
    inclination: 113.45382,
    node: 139.38119,
    argument: 152.98217,
    spread: 0.055,
  },
  "giacobini-zinner": {
    eccentricity: 0.71047,
    perihelion: 1.01344,
    inclination: 32.00259,
    node: 195.40448,
    argument: 172.81248,
    spread: 0.04,
  },
  "tempel-tuttle": {
    eccentricity: 0.90555,
    perihelion: 0.97643,
    inclination: 162.48658,
    node: 235.27099,
    argument: 172.50027,
    spread: 0.045,
  },
  phaethon: {
    eccentricity: 0.88967,
    perihelion: 0.14028,
    inclination: 22.31053,
    node: 265.09881,
    argument: 322.30017,
    spread: 0.045,
  },
} satisfies Record<string, StreamOrbit>;

export type StreamId = keyof typeof STREAM_ORBITS;
export const STREAM_IDS = Object.keys(STREAM_ORBITS) as StreamId[];

/**
 * 畫面上的流星雨，依一年中的先後。其餘六場沒有放：南北金牛座、摩羯座 α 與寶瓶座 δ 南支
 * 由母天體現在的軌道算出的輻射點對不上；象限儀座與小熊座對得上，但母天體離地球較遠，也會讓畫面太擠
 */
export const STREAM_SHOWERS = [
  { id: "lyrids", stream: "thatcher" },
  { id: "eta-aquariids", stream: "halley" },
  { id: "perseids", stream: "swift-tuttle" },
  { id: "draconids", stream: "giacobini-zinner" },
  { id: "orionids", stream: "halley" },
  { id: "leonids", stream: "tempel-tuttle" },
  { id: "geminids", stream: "phaethon" },
] as const satisfies { id: MeteorShowerId; stream: StreamId }[];

export type StreamShowerId = (typeof STREAM_SHOWERS)[number]["id"];
