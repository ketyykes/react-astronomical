import type zhTW from "../zh-TW/aurora";

export default {
  meta: {
    title: "Aurora forecast: Kp index, probability map and the next three nights",
    description:
      "Geomagnetic activity now, the Kp index every 3 hours for the next three days, aurora probability maps for both hemispheres, and darkness and moonlight for the next three nights in Yellowknife, Fairbanks, Iceland, Tromsø and more, plus a 27-day outlook. Compiled from NOAA data.",
  },
  places: {
    yellowknife: "Yellowknife",
    fairbanks: "Fairbanks",
    reykjavik: "Reykjavík",
    tromso: "Tromsø",
    abisko: "Abisko",
    rovaniemi: "Rovaniemi",
    queenstown: "Queenstown",
    hobart: "Hobart",
  },
  stormScales: {
    G1: "minor geomagnetic storm",
    G2: "moderate geomagnetic storm",
    G3: "strong geomagnetic storm",
    G4: "severe geomagnetic storm",
    G5: "extreme geomagnetic storm",
  },
} satisfies typeof zhTW;
