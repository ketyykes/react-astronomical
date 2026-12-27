import { eciToGeodetic, gstime, radiansToDegrees, twoline2satrec } from "satellite.js";

import type { IssOrbit } from "@/lib/astronomy/iss-orbit.server";
import { getIssState, getSunPosition, isSunlit } from "@/lib/astronomy/iss-passes.server";
import { TRACK_STEP, type IssTrack } from "@/lib/astronomy/iss-track";

// 太空站約 93 分鐘繞地球一圈；過去一圈、未來一圈，再預留一圈供頁面持續開啟
const ORBIT_MINUTES = 93;
const POINT_COUNT = 3 * ORBIT_MINUTES + 1;

function round(value: number, digits: number) {
  return Number(value.toFixed(digits));
}

// now 前 93 分鐘到後 186 分鐘，每分鐘一點
export function getIssTrack(now: Date, orbit: IssOrbit): IssTrack {
  const satellite = twoline2satrec(orbit.line1, orbit.line2);
  const track: IssTrack = {
    startTime: now.getTime() - ORBIT_MINUTES * TRACK_STEP,
    latitudes: [],
    longitudes: [],
    altitudesKm: [],
    speedsKmh: [],
    sunlit: [],
  };

  for (let index = 0; index < POINT_COUNT; index += 1) {
    const time = track.startTime + index * TRACK_STEP;
    const { position, velocity } = getIssState(satellite, time);
    const { latitude, longitude, height } = eciToGeodetic(position, gstime(new Date(time)));

    track.latitudes.push(round(radiansToDegrees(latitude), 2));
    track.longitudes.push(round(radiansToDegrees(longitude), 2));
    track.altitudesKm.push(round(height, 1));
    track.speedsKmh.push(round(Math.hypot(velocity.x, velocity.y, velocity.z) * 3600, 0));
    track.sunlit.push(isSunlit(position, getSunPosition(time)) ? 1 : 0);
  }
  return track;
}
