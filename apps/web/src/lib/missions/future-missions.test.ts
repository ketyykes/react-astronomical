import { expect, test } from "vite-plus/test";

import { FUTURE_MISSIONS, getFutureMissions } from "./future-missions";

const NOW = new Date("2026-12-30T00:00:00Z");

test("missions_are_complete", () => {
  expect(new Set(FUTURE_MISSIONS.map(({ id }) => id)).size).toBe(FUTURE_MISSIONS.length);
  for (const { id, sourceUrl, until } of FUTURE_MISSIONS) {
    expect(sourceUrl, id).toMatch(/^https:\/\//);
    expect(until, id).toMatch(/^20\d{2}-\d{2}-\d{2}$/);
  }
  const orders = Object.fromEntries(FUTURE_MISSIONS.map(({ id, order }) => [id, order]));
  for (const topic of ["moon", "mars", "probes", "launches"] as const) {
    expect(getFutureMissions(topic, NOW).length, topic).toBeGreaterThanOrEqual(3);
    const listed = getFutureMissions(topic, NOW).map((id) => orders[id]);
    expect(listed, topic).toEqual([...listed].sort());
  }
  // 發射頁只列重點
  expect(getFutureMissions("launches", NOW).length).toBeLessThanOrEqual(8);
});

test("past_missions_are_hidden", () => {
  expect(getFutureMissions("moon", NOW)).toContain("change-7");
  expect(getFutureMissions("moon", new Date("2027-12-31T12:00:00Z"))).toContain("change-7");

  const later = getFutureMissions("moon", new Date("2028-01-01T00:00:00Z"));
  expect(later).not.toContain("change-7");
  expect(later).toContain("artemis-iv");
});
