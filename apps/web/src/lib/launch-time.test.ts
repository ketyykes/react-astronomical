import { describe, expect, test } from "vite-plus/test";

import {
  getCountdownTarget,
  getLaunchTimePrecision,
  getNextLaunch,
  getRecentLaunches,
  getUpcomingLaunches,
} from "./launch-time";
import type { Launch } from "./launches";

const NOW = new Date("2027-01-15T12:00:00Z");

function createLaunch(id: string, net: string, precision = "MIN", status = "Go"): Launch {
  return {
    id,
    rocket: "Falcon 9",
    mission: null,
    missionDescription: null,
    orbit: null,
    provider: "SpaceX",
    location: "Cape Canaveral",
    net: new Date(net),
    precision,
    status,
  };
}

const getIds = (launches: Launch[]) => launches.map((launch) => launch.id);

test("next_launch_skips_completed_launches", () => {
  const launches = [
    createLaunch("success", "2027-01-15T11:50:00Z", "MIN", "Success"),
    createLaunch("failure", "2027-01-15T12:10:00Z", "MIN", "Failure"),
    createLaunch("partial", "2027-01-15T12:20:00Z", "MIN", "Partial Failure"),
    createLaunch("deployed", "2027-01-15T12:30:00Z", "MIN", "Deployed"),
    createLaunch("later", "2027-01-17T00:00:00Z"),
    createLaunch("next", "2027-01-16T00:00:00Z", "MIN", "TBC"),
  ];

  expect(getNextLaunch(launches, NOW)?.id).toBe("next");
  expect(getIds(getUpcomingLaunches(launches, NOW))).toEqual(["next", "later"]);
});

test("launch_time_precision_is_classified", () => {
  const expected = {
    exact: ["SEC", "MIN"],
    hour: ["HR"],
    date: ["AM", "PM", "DAY"],
    month: ["WK", "M"],
    quarter: ["Q1", "Q2", "Q3", "Q4"],
    year: ["H1", "H2", "Y", "FY", "DEC", "UNKNOWN", "", "toString"],
  };

  for (const [precision, abbrevs] of Object.entries(expected)) {
    for (const abbrev of abbrevs) {
      expect(getLaunchTimePrecision(abbrev), abbrev).toBe(precision);
    }
  }
});

test("countdown_requires_exact_time", () => {
  const net = "2027-01-16T00:00:00Z";

  expect(getCountdownTarget(createLaunch("exact", net))).toEqual(new Date(net));
  for (const precision of ["HR", "DAY", "M", "Q1", "Y"]) {
    expect(getCountdownTarget(createLaunch("imprecise", net, precision)), precision).toBeNull();
  }
  // 時間未定或暫停倒數時，時刻再精確也不倒數
  for (const status of ["TBD", "Hold"]) {
    expect(getCountdownTarget(createLaunch("unsettled", net, "SEC", status)), status).toBeNull();
  }
  const unconfirmed = createLaunch("unconfirmed", net, "SEC", "TBC");
  expect(getCountdownTarget(unconfirmed)).toEqual(new Date(net));
  expect(getCountdownTarget(null)).toBeNull();
});

describe("已過時間的判定", () => {
  test("in_flight_launch_is_listed_but_not_next", () => {
    const launches = [
      createLaunch("flying", "2027-01-15T11:55:00Z", "MIN", "In Flight"),
      createLaunch("next", "2027-01-16T00:00:00Z"),
    ];

    expect(getNextLaunch(launches, NOW)?.id).toBe("next");
    expect(getIds(getUpcomingLaunches(launches, NOW))).toEqual(["flying", "next"]);
  });

  test("precise_launch_is_past_after_one_hour", () => {
    for (const precision of ["SEC", "MIN", "HR"]) {
      const recent = createLaunch("recent", "2027-01-15T11:00:00Z", precision);
      const stale = createLaunch("stale", "2027-01-15T10:59:59Z", precision);

      expect(getIds(getUpcomingLaunches([stale, recent], NOW)), precision).toEqual(["recent"]);
    }
  });

  test.each([
    ["DAY", "2027-01-15T00:00:00Z", "2027-01-16T00:00:00Z"],
    ["M", "2027-01-01T00:00:00Z", "2027-02-01T00:00:00Z"],
    ["Q1", "2027-01-01T00:00:00Z", "2027-04-01T00:00:00Z"],
    ["Q4", "2027-10-01T00:00:00Z", "2028-01-01T00:00:00Z"],
    ["Y", "2027-01-01T00:00:00Z", "2028-01-01T00:00:00Z"],
  ])("imprecise_launch_is_kept_until_period_ends %s %s", (precision, net, end) => {
    const launches = [createLaunch("launch", net, precision, "TBD")];
    const endTime = new Date(end).getTime();

    expect(getIds(getUpcomingLaunches(launches, new Date(endTime - 1)))).toEqual(["launch"]);
    expect(getUpcomingLaunches(launches, new Date(endTime))).toEqual([]);
  });
});

// 只確定月、季、年的項目，net 是來源填的占位日期
describe("占位日期", () => {
  test.each([
    ["M", "2027-01-16T00:00:00Z"],
    ["Q1", "2027-01-10T00:00:00Z"],
  ])("next_launch_skips_placeholder_dates %s", (precision, net) => {
    const placeholder = createLaunch("placeholder", net, precision, "TBD");
    const launches = [placeholder, createLaunch("next", "2027-01-20T00:00:00Z", "DAY", "TBD")];

    expect(getNextLaunch(launches, NOW)?.id).toBe("next");
    expect(getNextLaunch([placeholder], NOW)).toBeNull();
  });

  test("imprecise_launches_are_sorted_by_period_end", () => {
    const launches = [
      createLaunch("year", "2027-01-15T00:00:00Z", "Y", "TBD"),
      createLaunch("quarter", "2027-01-16T00:00:00Z", "Q1", "TBD"),
      createLaunch("month", "2027-01-17T00:00:00Z", "M", "TBD"),
      createLaunch("day", "2027-01-20T00:00:00Z", "DAY", "TBD"),
      createLaunch("hour", "2027-01-20T18:00:00Z", "HR"),
      createLaunch("exact", "2027-02-10T00:00:00Z"),
    ];

    expect(getIds(getUpcomingLaunches(launches, NOW))).toEqual([
      "hour",
      "day",
      "month",
      "exact",
      "quarter",
      "year",
    ]);
  });
});

test("recent_results_are_separated", () => {
  const launches = [
    createLaunch("old", "2027-01-12T11:00:00Z", "MIN", "Success"),
    createLaunch("failure", "2027-01-13T12:00:00Z", "MIN", "Failure"),
    createLaunch("success", "2027-01-15T11:50:00Z", "MIN", "Success"),
    // 剛到時刻的仍在後續發射；過了一小時還沒有結果的，移到最近的發射
    createLaunch("waiting", "2027-01-15T11:55:00Z"),
    createLaunch("inFlight", "2027-01-15T10:30:00Z", "MIN", "In Flight"),
    createLaunch("noResult", "2027-01-15T10:00:00Z"),
    // 暫停或只確定到日期的，不知道有沒有發射
    createLaunch("hold", "2027-01-15T10:00:00Z", "MIN", "Hold"),
    createLaunch("day", "2027-01-13T00:00:00Z", "DAY"),
    createLaunch("next", "2027-01-16T00:00:00Z"),
  ];

  expect(getIds(getRecentLaunches(launches, NOW, 3))).toEqual([
    "success",
    "inFlight",
    "noResult",
    "failure",
  ]);
  expect(getIds(getUpcomingLaunches(launches, NOW))).toEqual(["waiting", "next"]);
});
