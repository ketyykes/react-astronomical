/** 可以靠近看的地方 */
export const MARS_PLACES = ["olympus", "valles", "gale", "hellas", "northCap"] as const;

export type MarsPlace = (typeof MARS_PLACES)[number];
