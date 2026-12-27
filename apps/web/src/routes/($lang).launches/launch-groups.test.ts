import { expect, test } from "vite-plus/test";

import type { Launch } from "@/lib/launches.server";

import { groupLaunches } from "./launch-groups";

function createLaunch(id: string, net: string, precision: string): Launch {
  return {
    id,
    name: id,
    rocket: "Falcon 9",
    mission: null,
    missionDescription: null,
    orbit: null,
    provider: "SpaceX",
    pad: "SLC-40",
    location: "Cape Canaveral SFS, FL, USA",
    countryCode: "US",
    net: new Date(net),
    precision,
    status: "Go",
    webcastLive: false,
  };
}

function getGroupIds(launches: Launch[], timeZone: string) {
  return groupLaunches(launches, timeZone).map((group) => group.map(({ id }) => id));
}

test("launches_are_grouped_by_local_month", () => {
  // 順序與 getUpcomingLaunches 相同：時間未定者排在所屬期間的最後
  const launches = [
    createLaunch("jan", "2027-01-10T23:00:00Z", "MIN"),
    createLaunch("monthEnd", "2027-01-31T20:00:00Z", "MIN"),
    createLaunch("janUnknown", "2027-01-31T00:00:00Z", "M"),
    createLaunch("febDay", "2027-02-01T00:00:00Z", "DAY"),
    createLaunch("quarter", "2027-03-31T00:00:00Z", "Q1"),
    createLaunch("april", "2027-04-02T00:00:00Z", "MIN"),
    createLaunch("year", "2027-12-31T00:00:00Z", "Y"),
  ];

  // 台北已是 2 月 1 日；只確定到日、月的項目不隨時區改變
  expect(getGroupIds(launches, "Asia/Taipei")).toEqual([
    ["jan", "janUnknown"],
    ["monthEnd", "febDay"],
    ["quarter"],
    ["april"],
    ["year"],
  ]);
  expect(getGroupIds(launches, "America/New_York")).toEqual([
    ["jan", "monthEnd", "janUnknown"],
    ["febDay"],
    ["quarter"],
    ["april"],
    ["year"],
  ]);
});

test("groups_are_sorted_when_local_month_comes_first", () => {
  const launches = [
    createLaunch("exact", "2027-01-31T20:00:00Z", "MIN"),
    createLaunch("month", "2027-01-31T00:00:00Z", "M"),
  ];

  expect(getGroupIds(launches, "Asia/Taipei")).toEqual([["month"], ["exact"]]);
});
