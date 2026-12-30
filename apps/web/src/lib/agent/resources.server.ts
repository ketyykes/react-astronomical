import type { AgentResource } from "@/lib/agent/define-resource.server";
import { asteroids } from "@/lib/agent/resources/asteroids.server";
import { aurora } from "@/lib/agent/resources/aurora.server";
import { birthday } from "@/lib/agent/resources/birthday.server";
import { constellations } from "@/lib/agent/resources/constellations.server";
import { eclipses } from "@/lib/agent/resources/eclipses.server";
import { events } from "@/lib/agent/resources/events.server";
import { exoplanets } from "@/lib/agent/resources/exoplanets.server";
import { fullMoons } from "@/lib/agent/resources/full-moons.server";
import { history } from "@/lib/agent/resources/history.server";
import { iss } from "@/lib/agent/resources/iss.server";
import { landingSites } from "@/lib/agent/resources/landing-sites.server";
import { launches } from "@/lib/agent/resources/launches.server";
import { mars } from "@/lib/agent/resources/mars.server";
import { meteorShowers } from "@/lib/agent/resources/meteor-showers.server";
import { milkyWay } from "@/lib/agent/resources/milky-way.server";
import { moon } from "@/lib/agent/resources/moon.server";
import { planets } from "@/lib/agent/resources/planets.server";
import { probes } from "@/lib/agent/resources/probes.server";
import { sky } from "@/lib/agent/resources/sky.server";
import { solarSystem } from "@/lib/agent/resources/solar-system.server";
import { stargazingSpots } from "@/lib/agent/resources/stargazing-spots.server";
import { stargazing } from "@/lib/agent/resources/stargazing.server";
import { streetSunsets } from "@/lib/agent/resources/street-sunsets.server";
import { sunSpots } from "@/lib/agent/resources/sun-spots.server";
import { sun } from "@/lib/agent/resources/sun.server";
import { tonight } from "@/lib/agent/resources/tonight.server";

/** 對外提供的所有資料；新增一項即會出現在 API、OpenAPI 文件與 MCP 工具 */
export const AGENT_RESOURCES: readonly AgentResource[] = [
  tonight,
  sky,
  events,
  eclipses,
  meteorShowers,
  moon,
  fullMoons,
  sun,
  sunSpots,
  streetSunsets,
  planets,
  solarSystem,
  asteroids,
  exoplanets,
  aurora,
  iss,
  launches,
  probes,
  mars,
  landingSites,
  history,
  birthday,
  constellations,
  milkyWay,
  stargazing,
  stargazingSpots,
];
