import type { MeteorShowerId } from "@/lib/astronomy/meteor-showers";

import type zhTW from "../zh-TW/meteors";
import eventNames from "./event-names";

export default {
  meta: {
    title: "Meteor shower calendar | When to watch the next meteor shower",
    description:
      "Peak time, best viewing hours, expected meteors per hour and moonlight for the next meteor shower. Pick Taipei, Hong Kong, Tokyo, Sydney, London and more to see the 13 major showers of the coming year.",
  },
  title: "Meteor showers",
  names: eventNames.meteorShowers,
  window: {
    sameDay: "{{from}} to {{to}} on {{fromDate}}",
    overnight: "{{from}} on {{fromDate}} to {{to}} on {{toDate}}",
  },
  moon: {
    none: "no moonlight interference",
    outsideWindow: "no moonlight during the best hours",
    mild: "some moonlight interference",
    severe: "strong moonlight interference",
    short: { none: "None", outsideWindow: "None", mild: "Some", severe: "Strong" },
  },
  rate: { about: "about {{count}}", few: "fewer than 1", count: "{{count}}" },
  tonight: {
    best: "Tonight is the night closest to the peak of the <shower>{{name}}</shower>: best from {{window}}, with {{rate}} per hour under a dark mountain sky.",
    good: "You can see the <shower>{{name}}</shower> tonight, best from {{window}}, with {{rate}} per hour under a dark mountain sky.",
    few: "Few meteors tonight: the most come from the <shower>{{name}}</shower>, with only {{rate}} per hour even under a dark mountain sky.",
    active:
      "No meteor shower is worth waiting for tonight. The <shower>{{name}}</shower> are active, but only a few per hour are expected at most.",
    none: "There is no major meteor shower tonight.",
  },
  answer: {
    next: "The next meteor shower is the <shower>{{name}}</shower>, peaking around {{time}} on {{date}} ({{city}} time).",
    best: "The best time to watch from {{city}} is {{window}}, with {{moon}}. Per hour, expect {{darkRate}} under a dark mountain sky, {{suburbRate}} in the suburbs and {{cityRate}} in a city center.",
    belowHorizon:
      "This shower cannot be seen from {{city}}: its radiant stays below the horizon all night.",
    lowRate: "Fewer than 1 meteor per hour is expected in {{city}}, so it is hard to see.",
    nextVisible:
      "The next shower you can see from {{city}} is the <shower>{{name}}</shower>, best watched from {{window}}.",
    note: "The peak time is a forecast and may be off by several hours. Counts are estimates for clear weather: a dark mountain sky shows stars down to magnitude 6.5, the suburbs to about 5.5 and a city center only to about 4. They get less reliable further from the peak.",
    milkyWay: "See which nights the Milky Way is visible",
    clouds: "See tonight's cloud forecast",
  },
  list: {
    title: "Meteor showers in the coming year",
    note: "Dates are the peak date in {{city}}. Hours and counts are the best of the night closest to the peak, estimated for a sky without light pollution.",
    rate: "about {{rate}} per hour in a dark sky",
    belowHorizon: "Radiant never rises, not visible",
    lowRate: "Fewer than 1 per hour expected",
    illumination: "Moon {{percent}}% lit",
    source: "Meteor shower data: ",
  },
  // 地球一年穿過的塵埃帶
  streams: {
    title: "Where meteor showers come from",
    answer:
      "Each time a comet swings near the Sun, it leaves dust along its path. Earth crosses the same trails on about the same dates every year. The dust hits our atmosphere at tens of kilometers per second and glows: that is a meteor shower, and why each one returns at the same time of year.",
    still:
      "The inner solar system in mid-August. Earth, in blue, is crossing the dust left by Comet Swift-Tuttle: the Perseids. The other trails come from five more parent bodies.",
    label: "Earth and the dust trails. Use the arrow keys to turn",
    sun: "Sun",
    earth: "Earth",
    views: { far: "The whole year", earth: "Beside Earth" },
    play: "Play",
    pause: "Pause",
    slider: "Date",
    inside: {
      far: "Earth is crossing dust left by {{parent}}: this is the {{name}} meteor shower. The dust enters the atmosphere at about {{speed}} km/s.",
      earth:
        "Dust from {{parent}} arrives from one direction at about {{speed}} km/s and glows as it enters the atmosphere. Seen from the ground, this is the {{name}} meteor shower.",
    },
    next_one: "Next: the {{name}}, peaking in {{count}} day.",
    next_other: "Next: the {{name}}, peaking in {{count}} days.",
    over: "All seven showers have passed.",
    item: "{{date}}, at about {{speed}} km/s. Dust from {{parent}}.",
    parents: {
      thatcher: "Comet Thatcher",
      halley: "Halley's Comet",
      "swift-tuttle": "Comet Swift-Tuttle",
      "giacobini-zinner": "Comet Giacobini-Zinner",
      "tempel-tuttle": "Comet Tempel-Tuttle",
      phaethon: "the asteroid Phaethon",
    },
    // 按鈕上的簡稱
    showers: {
      lyrids: "Lyrids",
      "eta-aquariids": "Eta Aquariids",
      perseids: "Perseids",
      draconids: "Draconids",
      orionids: "Orionids",
      leonids: "Leonids",
      geminids: "Geminids",
    },
    note: "The trails follow the parent bodies' current orbits, from the <sbdb>JPL Small-Body Database</sbdb>. Earth's position, day and night, and the direction the dust comes from are also computed. The width, grains and brightness of the trails are illustrative; they are drawn only out to just inside Jupiter's orbit but really reach farther, and the Sun and planets are much larger than scale. Beside Earth, the dust moves 130 times faster than in reality, and the flashes are larger, higher up and more numerous. Halley's present orbit passes farther from Earth; the dust we meet was shed long ago and has spread out. Six other showers are left out: for four, the parent's current orbit no longer matches the direction the meteors come from; the parents of the Quadrantids and Ursids pass farther from Earth, and are omitted to keep the picture clear.",
  },
  faq: {
    title: "Common questions",
    time: {
      question: "What time should you watch a meteor shower?",
      answer:
        "Most meteor showers are best between midnight and dawn, because the radiant is usually higher then and you are on the side of Earth facing the direction it travels. Each radiant rises at a different time, and the Geminids for example can be seen in the evening, so go by the best viewing hours for your city above.",
    },
    telescope: {
      question: "Do you need a telescope to watch a meteor shower?",
      answer:
        "You do not need a telescope to watch a meteor shower; your eyes are the best tool. Meteors can appear anywhere in the sky, and a telescope shows too small a patch. Find an open spot away from street lights, lie back and give your eyes 20 to 30 minutes to adapt without looking at your phone.",
    },
    fireball: {
      question: "I just saw something bright and slow. Was it a meteor?",
      answer:
        "Think about how long it lasted. Even a brilliant fireball <monash>is usually gone within seconds</monash>. If you had time to get your phone out while it crossed much of the sky and broke into pieces, it was most likely a satellite or rocket stage falling back into the atmosphere. A steady light that never breaks up may be the <iss>International Space Station</iss> or <tiangong>China's Tiangong station</tiangong>, and a neat line of lights is a batch of newly launched <iss>Starlink satellites</iss>.",
    },
    zhr: {
      question: "What is ZHR?",
      answer:
        "ZHR, the zenithal hourly rate, is the number of meteors one person would see in an hour with the radiant straight overhead and stars down to magnitude 6.5 visible. You will usually see far fewer, because the radiant is rarely overhead and moonlight and twilight hide the fainter meteors. City light pollution matters most and can leave only about a tenth of the ideal count.",
    },
  },
  detail: {
    meta: {
      title: "{{name}} {{year}}: when to watch, moonlight and meteors per hour",
      description:
        "The {{name}} peak around {{date}}. See the best hours, expected meteors per hour, moonlight and which way to look for {{count}} cities including Taipei, Hong Kong, Tokyo, London and New York.",
    },
    peak: "The shower peaks around {{time}} on {{date}} ({{city}} time).",
    past: "This year's peak has passed. See below how the following nights compare.",
    pastHidden: "This year's peak has passed.",
    better:
      "Another night should show more: {{window}}, with about {{count}} per hour under a dark mountain sky.",
    radiant:
      "Numbers are highest around {{time}}, when the radiant is in the {{direction}}, about {{altitude}}° above the horizon. Meteors appear all over the sky, so there is no need to stare in that direction.",
    radiantOverhead:
      "Numbers are highest around {{time}}, when the radiant is almost overhead at about {{altitude}}°. Meteors appear all over the sky, so you can face any direction.",
    elsewhere: "You can see it from <cities/>.",
    nowhere: "This time it is hard to see from every city on the list.",
    chart: {
      title: "Meteors per hour through the night",
      note: "Estimates on the hour for {{city}}, from the evening of {{from}} to the morning of {{to}}. They assume no light pollution and allow for radiant height, twilight and moonlight.",
      label:
        "Bar chart of expected meteors per hour in {{city}}, highest at {{time}} with {{rate}}",
      hour: "{{time}}, about {{rate}}",
      best: "Best hours",
      other: "Other hours",
      moon: "Moon above the horizon",
      halfHour: "The highest value, {{rate}} per hour, falls at {{time}}, between two bars.",
      empty:
        "Fewer than 1 meteor is expected at every hour of this night in {{city}}, so there is no chart.",
      details: "Show the numbers for each hour",
      table: "Expected meteors at each hour",
      time: "Time",
      rate: "Meteors per hour",
      radiantAltitude: "Radiant altitude",
      moonAltitude: "Moon altitude",
      belowHorizon: "Below horizon",
    },
    hour: {
      title: "The busiest hour",
      view: "The sky from {{city}} around {{time}} on {{date}}, looking {{direction}} at {{altitude}}° above the horizon.",
      still:
        "Under a dark mountain sky, about {{count}} meteors are expected in this hour. Here they are all stacked in one picture. Trace them back and they lead to somewhere near the radiant.",
      stillOne:
        "Under a dark mountain sky, only 1 meteor is expected in this hour. Trace it back and it leads to somewhere near the radiant.",
      live: "Under a dark mountain sky, about {{count}} meteors are expected in this hour, played here in {{seconds}} seconds. Each leaves a faint line; trace it back and it leads to somewhere near the radiant.",
      liveOne:
        "Under a dark mountain sky, only 1 meteor is expected in this hour. It plays every {{seconds}} seconds and leaves a faint line; trace it back and it leads to somewhere near the radiant.",
      note: "The stars and the radiant are where they are at that moment. Each meteor’s direction and pace follow from the radiant and a speed of {{speed}} km/s. Where, when, and how brightly each one appears is random, and meteors from the whole sky are gathered in this one direction, so it looks busier than the real thing. The Moon and other meteors are not shown.",
      ground: "The height of the horizon is calculated, while the hills are made up.",
    },
    sky: {
      title: "Where do the meteors come from?",
      note: "Trace the meteors’ paths back and they roughly meet at one spot, called the radiant. The chart shows the sky over {{city}} at the moment with the most meteors.",
      radiant: "Radiant",
      label:
        "The sky over {{city}} on {{date}} at {{time}}, with the radiant in the {{direction}}, about {{altitude}}° up",
      labelOverhead:
        "The sky over {{city}} on {{date}} at {{time}}, with the radiant almost overhead, about {{altitude}}° up",
      caption: "{{date}}, {{time}}, when numbers are highest.",
      guide:
        "The radiant is about {{degrees}}° from {{star}}. Held at arm’s length, your fist is about 10° wide. ",
      turn: "Outside, turn the chart so that the direction you are facing is at the bottom, and it matches the sky in front of you.",
      source:
        "The definition of the radiant follows the <imo>International Meteor Organization</imo>.",
      link: "See the whole sky at that time",
      stars: { alkaid: "Alkaid", enif: "Enif", mirfak: "Mirfak" },
      guides: {
        quadrantids: "Alkaid, the star at the end of the Big Dipper’s handle",
        lyrids: "Vega",
        "eta-aquariids": "Enif in Pegasus",
        "southern-delta-aquariids": "Fomalhaut",
        "alpha-capricornids": "Altair",
        perseids: "Mirfak, the brightest star in Perseus",
        draconids: "Vega",
        "southern-taurids": "Aldebaran, the orange star in Taurus",
        orionids: "Betelgeuse, the orange star in Orion",
        "northern-taurids": "Aldebaran, the orange star in Taurus",
        leonids: "Regulus, the brightest star in Leo",
        geminids: "Pollux, the brightest star in Gemini",
        ursids: "the North Star",
      } satisfies Record<MeteorShowerId, string>,
    },
    nights: {
      title: "Which nearby night is best",
      note: "Each date is the evening the night starts; the best hours can fall after midnight. Counts are hourly estimates for a dark mountain sky and get less reliable further from the peak.",
      night: "Night of",
      window: "Best hours",
      rate: "Per hour",
      moon: "Moonlight",
      most: "(most)",
      none: "Fewer than 1",
    },
    tips: {
      title: "How to watch",
      dark: {
        title: "Get away from lights",
        text: "Find an open spot without street lights. A mountain site can show several times as many meteors as a city center. Check the <weather>stargazing weather</weather> first, or compare the clouds at <spots>stargazing spots in Taiwan</spots>.",
      },
      adapt: {
        title: "Let your eyes adapt",
        text: "Give them at least 20 minutes and stay off your phone, or you will miss the fainter meteors.",
      },
      eyes: {
        title: "Use only your eyes",
        text: "You do not need a telescope. Its field of view is so small that you would miss most of the meteors.",
      },
      wholeSky: {
        title: "Watch the whole sky",
        text: "Lie back and look up. Meteors farther from the radiant leave longer trails, so do not fix your eyes on it.",
      },
    },
    facts: {
      title: "About the {{name}}",
      active: "Active",
      activeRange: "{{from}} to {{to}}",
      zhr: "ZHR",
      zhrRange: "{{zhr}} (about {{min}} to {{max}} in recent decades)",
      zhrNote:
        "Meteors per hour with the radiant overhead and no light pollution at all; the hourly numbers in the news are usually this ideal figure, and you will see fewer",
      source:
        "Dates, ZHR and speed come from <imo>the International Meteor Organization's 2027 calendar</imo>.",
      speed: "Meteor speed",
      speedValue: "{{speed}} km/s, {{word}}",
      slow: "slow",
      medium: "medium",
      fast: "very fast",
      parent: "Parent body",
      radiant: "Radiant location",
    },
    intros: {
      quadrantids:
        "The Quadrantids are named after Quadrans Muralis, a constellation that is no longer in use. Their peak is short, usually only a few hours, so it matters a lot whether it falls late at night where you are.",
      lyrids:
        "The Lyrids are among the oldest meteor showers on record: Chinese chronicles described them in 687 BC. Numbers are modest in most years, with occasional short bursts such as the one in 1982.",
      "eta-aquariids":
        "The Eta Aquariids come from dust left by Halley's Comet, as do the Orionids in October. Their radiant rises only a few hours before dawn, so the southern hemisphere and low latitudes see more of them than the far north.",
      "southern-delta-aquariids":
        "The Southern Delta Aquariids have a broad peak, with similar numbers for several nights around it. Their radiant lies in the southern sky, so the southern hemisphere and low latitudes get the better view.",
      "alpha-capricornids":
        "The Alpha Capricornids are few in number, but they are slow and now and then produce a very bright fireball. They peak at almost the same time as the Southern Delta Aquariids, so you can watch both on one night.",
      perseids:
        "The Perseids are the favorite summer shower of the northern hemisphere, with high numbers and frequent bright fireballs. They come from dust left by Comet Swift-Tuttle, which last passed the Sun in 1992.",
      draconids:
        "The Draconids usually bring only a few meteors per hour, but they burst into activity in rare years: 1933 and 1946 brought storms of thousands per hour, 2011 about 300 and 2018 about 150. Their radiant is highest at nightfall, so watch as soon as it gets dark.",
      "southern-taurids":
        "The Southern Taurids are active for two months and bring only a few meteors per hour, but they are slow and sometimes include very bright fireballs. Both they and the Northern Taurids are linked to Comet Encke.",
      orionids:
        "The Orionids come from dust left by Halley's Comet, the same source as the Eta Aquariids in May. They are very fast, and the brighter ones often leave a glowing trail for a moment.",
      "northern-taurids":
        "The Northern Taurids peak about a week after the southern branch, and the two are active together for a month, so you can see both in early November. Numbers are low, but the meteors are slow and now and then very bright.",
      leonids:
        "The Leonids are the fastest of the major meteor showers. Their parent comet returns about every 33 years, and they became storms in 1833 and 1966, but an ordinary year brings only around 15 per hour.",
      geminids:
        "The Geminids are among the richest and most reliable meteor showers of the year. Their parent body, Phaethon, is an asteroid, while most showers come from comets. In the northern hemisphere the radiant rises soon after nightfall, so there is no need to wait until the small hours.",
      ursids:
        "The Ursids peak a few days before Christmas. Their radiant is not far from the North Star, so it stays up all night across most of the northern hemisphere and cannot be seen from most of the southern hemisphere.",
    },
    parents: {
      quadrantids: "an asteroid that may be the core of a comet that is no longer active",
      lyrids: "Comet Thatcher, which orbits the Sun in about 415 years",
      "eta-aquariids": "Halley's Comet, which orbits the Sun in about 76 years",
      "southern-delta-aquariids":
        "the likely source, a comet that orbits the Sun in about 5.3 years",
      "alpha-capricornids": "a comet that orbits the Sun in about 4 years",
      perseids: "Comet Swift-Tuttle, which orbits the Sun in about 133 years",
      draconids: "Comet Giacobini-Zinner, which orbits the Sun in about 6.5 years",
      "southern-taurids": "Comet Encke, which orbits the Sun in about 3.3 years",
      orionids: "Halley's Comet, which orbits the Sun in about 76 years",
      "northern-taurids": "Comet Encke, which orbits the Sun in about 3.3 years",
      leonids: "Comet Tempel-Tuttle, which orbits the Sun in about 33 years",
      geminids: "the asteroid Phaethon, which orbits the Sun in about 1.4 years",
      ursids: "Comet Tuttle, which orbits the Sun in about 13.6 years",
    },
    radiants: {
      quadrantids: "<boo>Boötes</boo>",
      lyrids: "<her>Hercules</her>, near Vega in <lyr>Lyra</lyr>",
      "eta-aquariids": "<aqr>Aquarius</aqr>",
      "southern-delta-aquariids": "<aqr>Aquarius</aqr>",
      "alpha-capricornids": "<cap>Capricornus</cap>",
      perseids: "<cas>Cassiopeia</cas>, next to <per>Perseus</per>",
      draconids: "<dra>Draco</dra>",
      "southern-taurids": "<tau>Taurus</tau>",
      orionids: "<ori>Orion</ori>",
      "northern-taurids": "<tau>Taurus</tau>",
      leonids: "<leo>Leo</leo>",
      geminids: "<gem>Gemini</gem>, near Castor",
      ursids: "<umi>Ursa Minor</umi>",
    },
    forecast: {
      title: "Peak dates for the next 5 years",
      note: "Between {{from}} and {{to}}, moonlight at the peak is lowest in {{year}} (Moon {{percent}}% lit). The lower the figure, the fewer meteors are lost in moonlight.",
      year: "Year",
      date: "Peak date ({{city}})",
      moon: "Moon lit",
    },
    adjacent: {
      label: "Previous and next showers",
      previous: "Previous",
      next: "Next",
    },
  },
} satisfies typeof zhTW;
