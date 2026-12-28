import {
  Constellation,
  EquatorFromVector,
  MakeTime,
  RotateVector,
  Rotation_ECL_EQJ,
  Vector,
} from "astronomy-engine";
import { expect, test } from "vite-plus/test";

import { ECLIPTIC_CONSTELLATIONS } from "./ecliptic-constellations";

test("ecliptic_constellations_match_iau_boundaries", () => {
  const time = MakeTime(new Date("2000-01-01T12:00:00Z"));
  const getSymbol = (longitude: number) => {
    const angle = (longitude * Math.PI) / 180;
    const vector = new Vector(Math.cos(angle), Math.sin(angle), 0, time);
    const { ra, dec } = EquatorFromVector(RotateVector(Rotation_ECL_EQJ(), vector));
    return Constellation(ra, dec).symbol.toLowerCase();
  };

  ECLIPTIC_CONSTELLATIONS.forEach(({ id, start }, index) => {
    const previous = ECLIPTIC_CONSTELLATIONS.at(index - 1)!;
    expect(getSymbol(start + 0.1)).toBe(id);
    expect(getSymbol(start - 0.1)).toBe(previous.id);
  });
});
