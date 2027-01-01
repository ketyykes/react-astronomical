import { ECLIPTIC_CONSTELLATIONS } from "@/lib/astronomy/ecliptic-constellations";

export type EclipticId = (typeof ECLIPTIC_CONSTELLATIONS)[number]["id"];
export type SignId = Exclude<EclipticId, "oph">;

/** 占星的 12 個星座，以同名的天文學星座表示；從春分點開始，每個 30 度 */
export const SIGNS: SignId[] = ECLIPTIC_CONSTELLATIONS.map(({ id }) => id).filter(
  (id) => id !== "oph",
);
