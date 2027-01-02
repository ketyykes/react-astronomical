import type zhTW from "../zh-TW/launches";

export default {
  meta: {
    title: "Rocket launch schedule: when is the next launch?",
    description:
      "The date, time, rocket, mission and launch site of the next rocket launch, plus upcoming launches around the world. See times in Taipei, Tokyo, London, New York and other cities, with unconfirmed dates clearly marked.",
  },
  title: "Rocket launch schedule",
  cityLabel: "Show times for",
  time: {
    exact: "{{date}} at {{time}} ({{city}} time)",
    hour: "{{date}} around {{hour}}:00 ({{city}} time)",
    date: "{{date}} (time not set)",
    aroundHour: "around {{hour}}:00",
    undetermined: "time not set",
    quarter: "Q{{quarter}} {{year}}",
    year: "{{year}}",
  },
  answer: {
    next: "The next launch is {{rocket}} on {{when}}, lifting off from {{site}}, with the <original>{{mission}}</original> mission.",
    nextWithoutMission:
      "The next launch is {{rocket}} on {{when}}, lifting off from {{site}}. Its mission has not been announced.",
    unnumbered: " Its number has not been announced.",
    watch:
      "Latest news on this launch, with the webcast if there is a public one (Space Launch Now)",
    undetermined:
      "None of the upcoming launches has a firm date yet. So far only an approximate month, quarter or year is known.",
    loading: "Fetching launch data directly from your browser",
    missing:
      "Launch data is temporarily unavailable. Please check back in a while, or look up the latest schedule at <spaceDevs>The Space Devs</spaceDevs> or <spaceLaunchNow>Space Launch Now</spaceLaunchNow>.",
  },
  countdown: {
    title: "Countdown to launch",
    units: { days: "days", hours: "hours", minutes: "min", seconds: "sec" },
    spoken: {
      sentence: "Launch is in {{duration}}",
      underMinute: "Launch is in less than a minute",
      days_one: "{{count}} day",
      days_other: "{{count}} days",
      hours_one: "{{count}} hour",
      hours_other: "{{count}} hours",
      minutes_one: "{{count}} minute",
      minutes_other: "{{count}} minutes",
    },
    arrived:
      "The scheduled launch time has arrived. The status here may take a while to show the result or a delay.",
  },
  facts: {
    title: "About this launch",
    status: "Status",
    provider: "Operator",
    orbit: "Orbit",
    description: "Mission description",
    unknown: "Not announced",
  },
  recent: {
    title: "Results from the last {{count}} days",
    note: "Times are local to {{city}}.",
    earlier: "Earlier launch results (Space Launch Now)",
    waiting: "Result not announced",
    page: "Details",
  },
  list: {
    title: "Later launches",
    note: "Times are local to {{city}}. Where the time is not set, the date is the UTC date given by the source and may still change.",
    follow: "Latest news on this launch",
    unknownMission: "Mission not announced",
    unnumbered: " (number not announced)",
    statusNote:
      "“Go” means the time is confirmed by official or reliable sources. “To be confirmed” means the date is fairly certain but awaits official confirmation. “To be determined” means the date is only an estimate, “On hold” that the countdown has stopped, and “In flight” that it has lifted off and there is no result yet.",
  },
  status: {
    Go: "Go",
    TBC: "To be confirmed",
    TBD: "To be determined",
    Hold: "On hold",
    "In Flight": "In flight",
    Success: "Success",
    Deployed: "Success",
    "Partial Failure": "Partial failure",
    Failure: "Failure",
  },
  orbits: {
    LEO: "Low Earth orbit",
    SSO: "Sun-synchronous orbit",
    PO: "Polar orbit",
    MEO: "Medium Earth orbit",
    HEO: "High Earth orbit",
    Elliptical: "Elliptical orbit",
    GTO: "Geostationary transfer orbit",
    GSTO: "Geosynchronous transfer orbit",
    GSO: "Geosynchronous orbit",
    "Direct-GEO": "Geostationary orbit",
    Sub: "Suborbital",
    LO: "Lunar orbit",
    Mars: "Mars orbit",
    "N/A": "Not announced",
  },
  sites: {
    "Cape Canaveral SFS": "Cape Canaveral, Florida",
    "Kennedy Space Center": "Kennedy Space Center, Florida",
    "Vandenberg SFB": "Vandenberg, California",
    "SpaceX Starbase": "Starbase, Texas",
    "Wallops Flight Facility": "Wallops Flight Facility, Virginia",
    "Corn Ranch": "Van Horn, Texas",
    "Pacific Spaceport Complex": "Pacific Spaceport Complex, Alaska",
    "Guiana Space Centre": "Guiana Space Centre, French Guiana",
    "Rocket Lab Launch Complex 1": "Mahia Peninsula, New Zealand",
    "Tanegashima Space Center": "Tanegashima Space Center, Japan",
    "Uchinoura Space Center": "Uchinoura Space Center, Japan",
    "Spaceport Kii": "Spaceport Kii, Japan",
    "Hokkaido Spaceport": "Hokkaido Spaceport, Japan",
    "Naro Space Center": "Naro Space Center, South Korea",
    "Satish Dhawan Space Centre": "Satish Dhawan Space Centre, India",
    "Wenchang Space Launch Site": "Wenchang, China",
    "Jiuquan Satellite Launch Center": "Jiuquan, China",
    "Xichang Satellite Launch Center": "Xichang, China",
    "Taiyuan Satellite Launch Center": "Taiyuan, China",
    "Haiyang Oriental Spaceport": "Haiyang, China",
    "Baikonur Cosmodrome": "Baikonur Cosmodrome, Kazakhstan",
    "Plesetsk Cosmodrome": "Plesetsk Cosmodrome, Russia",
    "Vostochny Cosmodrome": "Vostochny Cosmodrome, Russia",
    "Andøya Spaceport": "Andøya Spaceport, Norway",
    "SaxaVord Spaceport": "SaxaVord Spaceport, Scotland",
    "Bowen Orbital Spaceport": "Bowen Orbital Spaceport, Australia",
  },
  ride: {
    title: "Ride to space with FORMOSAT-5",
    lead: "FORMOSAT-5 is an Earth-observation satellite developed in Taiwan. It lifted off from Vandenberg, California, at 11:51 a.m. local time on August 24, 2017. It took just 11 minutes 18 seconds from liftoff to the satellite leaving the rocket.",
    still:
      "The picture shows the moment just after the first stage separated, more than 2 minutes into the flight.",
    stages: {
      liftoff: {
        name: "Liftoff",
        text: "The first stage's nine engines ignite. The rocket climbs straight up, then slowly leans south.",
      },
      separation: {
        name: "Stage separation",
        text: "With most of its fuel used, the first stage breaks away. It guided itself down and landed on a drone ship in the Pacific.",
      },
      fairing: {
        name: "Fairing opens",
        text: "The air here is too thin to harm the satellite, so the protective shell splits in two and falls away, revealing FORMOSAT-5.",
      },
      orbit: {
        name: "In orbit",
        text: "The second stage's engine shuts down. It is now fast enough to keep circling Earth for many years without any more push.",
      },
      deploy: {
        name: "Satellite released",
        text: "FORMOSAT-5 leaves the rocket and stays in orbit about 720 km up, circling Earth roughly every 99 minutes.",
      },
    },
    phases: {
      waiting: "Ready for liftoff",
      first: "First stage firing",
      apart: "Stage separation",
      second: "Second stage firing",
      fairing: "Fairing opens",
      coast: "Engine off, coasting",
      deploy: "Satellite released",
    },
    time: {
      before: "{{seconds}} s before liftoff",
      seconds: "{{seconds}} s after liftoff",
      minutes: "{{minutes}} min {{seconds}} s after liftoff",
    },
    altitude: "Altitude",
    speed: "Speed",
    distance: "Ground distance",
    kilometers: "{{value}} km",
    perSecond: "{{value}} km/s",
    play: "Play",
    pause: "Pause",
    slider: "Time since liftoff",
    note: "Altitude and speed come from <telemetry>a record of the launch webcast</telemetry>; the distance over the ground from the pad is worked out from the speed. After the second stage shuts down, all three follow the orbit. The ground is <gibs>NASA satellite imagery taken on launch day</gibs>, with cloud-free imagery from October 6 that year around the launch site. The Sun and sky are calculated for that time and altitude. Details of the rocket, satellite and launch pad, the scenery right around the pad, the flames and smoke, how quickly the parts drift apart and the camera positions are illustrative.",
  },
  faq: {
    title: "Common questions",
    delays: {
      question: "Why do launch times keep changing?",
      answer:
        "Launch times keep changing because the weather, the rocket, its payload and the safety of the launch range all have to be ready at once, and a problem with any of them means a delay. <winds>Strong high-altitude winds</winds>, <scrub>an odd sensor reading or a ship straying into the hazard area</scrub> can all stop a countdown. The further away a mission is, the more can change, so launches months ahead usually have only a month or quarter, and the exact time is set closer to the date.",
    },
    webcast: {
      question: "Where can I watch rocket launches live?",
      answer:
        "Rocket launches are usually streamed by the company or agency that runs them, on its own website. NASA missions are on the free <nasa>NASA+</nasa> service, and SpaceX streams its launches on <spacex>its launches page</spacex>. For other operators, <spaceLaunchNow>Space Launch Now</spaceLaunchNow> collects webcast links. Not every launch has a public stream.",
    },
    taiwan: {
      question: "Can you see rocket launches from Taiwan?",
      answer:
        "From Taiwan you can sometimes see another country's rocket cross the night sky as a bright light with a long tail. People in Taitung saw one on the evening of August 1, 2024, and Taiwan's defense ministry <pts>confirmed (in Chinese)</pts> it was a rocket China had launched that night, flying above the atmosphere. Experts said the glow probably came from the exhaust gas and water the rocket released. Whether you can see one depends on its direction, the launch time and the local weather.",
    },
  },
  sources: {
    title: "Data source",
    data: "Launch data comes from <spaceDevs>Launch Library 2 by The Space Devs</spaceDevs>, updated {{date}} at {{time}} ({{city}} time).",
    changes: "Schedules can change at any time. Check the launch operator's own announcements.",
  },
} satisfies typeof zhTW;
