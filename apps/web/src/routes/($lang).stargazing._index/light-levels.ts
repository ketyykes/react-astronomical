/** 四種地方：最暗看得到幾等星（Bortle 分級第 9、7、5、3 級的上限），以及那一刻肉眼大約看得到幾顆 */
export const LEVELS = [
  { id: "city", faintest: 4, stars: 180 },
  { id: "suburb", faintest: 5, stars: 550 },
  { id: "town", faintest: 6, stars: 1700 },
  { id: "mountain", faintest: 7, stars: 5200 },
] as const;
