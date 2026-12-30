import { expect, test } from "vite-plus/test";

import { createLaunchSchedule, type Launch } from "@/lib/launches";

import { getTaiwanSatellite } from "./taiwan-satellite";

const NOW = new Date("2027-02-10T00:00:00Z");

function createLaunch(mission: string, net: string, status = "Go", precision = "MIN"): Launch {
  return {
    id: mission,
    rocket: "Falcon 9 Block 5",
    mission,
    missionDescription: null,
    orbit: "SSO",
    provider: "SpaceX",
    location: "Vandenberg SFB, CA, USA",
    net: new Date(net),
    precision,
    status,
  };
}

test("taiwan_satellite_follows_the_schedule", () => {
  const starlink = createLaunch("Starlink Group 15-19", "2027-02-12T00:00:00Z");
  const getStatus = (launches: Launch[], now = NOW) =>
    getTaiwanSatellite(createLaunchSchedule({ launches, updatedAt: now }, now), now);

  const name = "Transporter 19 (Dedicated SSO Rideshare)";
  const scheduled = createLaunch(name, "2027-02-28T00:00:00Z", "TBD", "M");
  expect(getStatus([starlink, scheduled])).toEqual({ kind: "scheduled", launch: scheduled });

  const launched = createLaunch(name, "2027-02-09T18:00:00Z", "Success");
  expect(getStatus([starlink, launched])).toEqual({ kind: "launched", launch: launched });

  // 剛到時刻、飛行中，以及過了一小時還沒有結果
  for (const [net, status] of [
    ["2027-02-09T23:50:00Z", "Go"],
    ["2027-02-09T23:50:00Z", "In Flight"],
    ["2027-02-09T20:00:00Z", "Go"],
  ]) {
    const launching = createLaunch(name, net, status);
    expect(getStatus([starlink, launching]), net).toEqual({ kind: "launching", launch: launching });
  }

  // 發射超過三天、來源沒有列出；沒有任何資料時不能說清單裡沒有
  const old = createLaunch(name, "2027-02-05T18:00:00Z", "Success");
  expect(getStatus([starlink, old])).toEqual({ kind: "unlisted" });
  expect(getStatus([starlink])).toEqual({ kind: "unlisted" });
  expect(getTaiwanSatellite(null, NOW)).toEqual({ kind: "unknown" });
  // 編號不同的共乘任務不算
  const other = createLaunch("Transporter 190", "2027-02-20T00:00:00Z");
  expect(getStatus([other])).toEqual({ kind: "unlisted" });
});

test("taiwan_satellite_stops_promising_the_old_target", () => {
  const after = new Date("2027-03-02T00:00:00Z");
  expect(getTaiwanSatellite(null, after)).toEqual({ kind: "overdue" });
  expect(
    getTaiwanSatellite(createLaunchSchedule({ launches: [], updatedAt: after }, after), after),
  ).toEqual({ kind: "overdue" });
});
