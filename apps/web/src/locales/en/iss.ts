import type zhTW from "../zh-TW/iss";

export default {
  meta: {
    title: "When can you see the International Space Station? Pass times by city",
    description:
      "The next date and time you can see the International Space Station with the naked eye, which way to look and how high it climbs, plus every visible pass in the next 7 days with its path on a star chart, and a world map of where the station is now. Choose from Taipei, Tokyo, London, New York and more.",
  },
  name: "Space station passes",
  title: "Space station passes over {{city}}",
  station: { iss: "International Space Station", tiangong: "Tiangong space station" },
  switchTo: {
    iss: "See passes of the International Space Station",
    tiangong: "See passes of China's Tiangong station",
  },
  when: {
    today: {
      lateNight: "early this morning ({{date}}) at {{time}}",
      morning: "this morning ({{date}}) at {{time}}",
      evening: "this evening ({{date}}) at {{time}}",
      night: "tonight ({{date}}) at {{time}}",
    },
    tomorrow: {
      lateNight: "early tomorrow morning ({{date}}) at {{time}}",
      morning: "early tomorrow morning ({{date}}) at {{time}}",
      evening: "tomorrow evening ({{date}}) at {{time}}",
      night: "tomorrow night ({{date}}) at {{time}}",
    },
    later: {
      lateNight: "on {{date}} at {{time}}",
      morning: "on {{date}} at {{time}}",
      evening: "on {{date}} at {{time}}",
      night: "on {{date}} at {{time}}",
    },
  },
  duration: {
    underMinute: "less than a minute",
    minutes_one: "about {{count}} minute",
    minutes_other: "about {{count}} minutes",
  },
  answer: {
    next: "The next time you can see the {{station}} from {{city}} is {{when}}, for {{duration}}.",
    inProgress: "The {{station}} is crossing the sky over {{city}} right now, so look up.",
    selected:
      "This is the pass you picked, not the next one: you can see the {{station}} from {{city}} {{when}}, for {{duration}}.",
    peakBetween:
      "{{start}}. It is highest at {{time}} in the {{direction}}, {{altitude}}° up, and {{end}}.",
    peakAtStart: "{{start}}. It is highest at that moment, then sinks lower and {{end}}.",
    peakAtStartInProgress:
      "{{start}}. That was its highest point, and it is now sinking lower until it {{end}}.",
    peakAtEnd: "{{start}}. It keeps climbing until it {{end}}, which is its highest point.",
    highest:
      "The highest pass in the next 7 days is {{when}}, reaching {{altitude}}° above the horizon.",
    start: {
      horizon: "It rises in the {{direction}}",
      shadow: "It comes out of Earth's shadow in the {{direction}}, {{altitude}}° up",
      twilight:
        "By the time the sky is dark enough, it is already in the {{direction}}, {{altitude}}° up",
      inProgress: "This pass began at {{time}} in the {{direction}}, {{altitude}}° up",
    },
    end: {
      horizon: "sets in the {{direction}} at {{time}}",
      shadow: "fades into Earth's shadow at {{time}} in the {{direction}}, {{altitude}}° up",
      twilight: "is lost in the brightening sky at {{time}} in the {{direction}}, {{altitude}}° up",
    },
    none: "The {{station}} cannot be seen from {{city}} in the next 7 days. It has to climb at least 10° above the horizon in a dark sky while still in sunlight, and none of its passes this week do. Check back in a few days, when the forecast will have moved on.",
    missing:
      "Space station passes cannot be predicted right now, because no orbit data from the past 7 days is available and times based on older data would be wrong. Please check back in a while, or use NASA's <nasa>Spot the Station</nasa> mobile app.",
  },
  chart: {
    label:
      "Star chart for {{city}} on {{date}} at {{time}}, showing the path of the {{station}} from the {{start}} to the {{end}}",
    caption: "The sky on {{date}} at {{time}}. The arrow shows which way the station is moving.",
    next: "Next pass",
    selected: "The pass you picked",
    backToNext: "Back to the next pass",
  },
  passes: {
    link: "See passes in the next 7 days",
    title: "Passes in the next 7 days",
    note: "Pick a date to see that pass on the star chart at the top of the page. Times are local to {{city}}. Degrees show the height above the horizon: a fist held at arm's length covers about 10°, and straight overhead is 90°.",
    date: "Date",
    start: "Start",
    peak: "Highest",
    end: "End",
    duration: "Lasts",
    best: "Best pass",
    show: "at {{time}} on the star chart",
    current: "On the chart",
    startReasons: { shadow: "leaves shadow", twilight: "sky darkens" },
    endReasons: { shadow: "enters shadow", twilight: "sky brightens" },
    minutes: "{{count}} min",
    cloud: "{{percent}}% cloud",
    cloudMissing: "no forecast",
    underMinute: "under 1 min",
    legend:
      "“Best pass” is the one that climbs highest in these 7 days. “Leaves shadow” and “enters shadow” mean the station suddenly appears or disappears in mid-sky; unmarked passes rise or set low in the sky. “Highest” is the highest position while the station is visible.",
    cloudNote:
      "Cloud cover is the forecast for the hour of the highest point; the lower it is, the better your chances. “No forecast” means there is no cloud data for that time yet, as it only runs about two and a half days ahead. It is based on data from <met>MET Norway</met> (<license>CC BY 4.0</license>). See every hour in the <stargazing>stargazing forecast</stargazing>.",
  },
  now: {
    link: "See where the space station is now",
    title: "Where is the space station now?",
    note: "The station's orbit is a tilted circle, which turns into a wave when Earth is flattened into a map. Earth also turns by about 23° during each orbit, so the next track is shifted to the west.",
    answer:
      "Right now over: {{region}}. At {{time}} {{city}} time, the {{station}} is about {{altitude}} km ({{altitudeMiles}} miles) above Earth, traveling at about {{speed}} km/h ({{speedMiles}} mph).",
    liveAnswer: "{{time}} in {{city}}. The station is now over: {{region}}",
    outdated:
      "The track on this page has run out, and a new one is being fetched. The map will update by itself once you are back online.",
    map: {
      label:
        "World map showing the {{station}} and {{city}}, the station's track for one orbit before and after now, and where it is night",
      labelWithoutStation: "World map showing {{city}} and where it is night",
      legend: "Legend",
      station: "Space station",
      past: "Past orbit",
      next: "Next orbit",
      day: "Day",
      night: "Night",
    },
    globe: {
      label: "Rotatable 3D globe. Drag or use the arrow keys to turn it",
      play: "Play the next orbit",
      stop: "Back to now",
      return: "Back to the station",
      playing: "Playing: {{answer}}",
      caption:
        "Drag to turn the globe. The solid line is the next orbit and the dashed line is the past one, dimmer where the station is in Earth's shadow. The height above the ground is to scale, so seen at an angle the track is offset from the places right below it. The station's dot is enlarged, and playing an orbit takes about 30 seconds. Day and night are shown as they are at that moment, and the bright patch on the sea is reflected sunlight. Clouds are left out, and city lights, the sea color and the glow of the air are adjusted.",
    },
    facts: {
      region: "Region",
      coordinates: "Coordinates",
      north: "{{degrees}}° N",
      south: "{{degrees}}° S",
      east: "{{degrees}}° E",
      west: "{{degrees}}° W",
      altitude: "Altitude",
      speed: "Speed",
      distance: "Straight line to {{city}}",
      sunlight: "Sunlight",
      sunlit: "In sunlight",
      shadow: "In Earth's shadow",
      km: "{{value}} km",
      kmPerHour: "{{value}} km/h",
    },
  },
  faq: {
    title: "Common questions",
    look: {
      question: "What does the International Space Station look like?",
      answer:
        "The International Space Station looks like a very bright star crossing the sky within a few minutes. NASA says that on a clear night it is <brightness>about as bright as Venus</brightness>. You can see it with the naked eye, without a telescope.",
    },
    train: {
      question: "What is that neat line of lights in the sky?",
      answer:
        "That is not the space station but Starlink satellites that were launched recently. <earthsky>For a day or two after launch, dozens of them follow each other like a string of moving dots</earthsky>. The Taipei Astronomical Museum says <cna>they spread out and open their sunshades over about a week, after which they are too faint for the naked eye (in Chinese)</cna>. The space station is a single light, and much brighter.",
    },
    crew: {
      question: "Who is on the space station now?",
      answer:
        "Crews change every few months. To see who is on board now, open the current one in <nasa>NASA's list of expeditions</nasa>.",
    },
    tiangong: {
      question: "Can you see China's Tiangong space station too?",
      answer:
        "Yes. China's Tiangong station <space>is visible to the naked eye</space> as well. It looks much like the International Space Station, a steady light moving across the sky, but it is smaller and usually fainter. This page covers only the International Space Station, so if the time and direction do not match, check <passes>Tiangong passes</passes> for the same city.",
    },
    plane: {
      question: "How do you tell the space station from a plane?",
      answer:
        "The space station shines with a steady light: it has <spot>no flashing lights and does not change direction</spot>, while a plane's lights blink. It also moves much faster, at about 28,000 km/h (17,500 mph) compared with roughly 1,000 km/h (600 mph) for a plane.",
    },
    vanish: {
      question: "Why does the space station suddenly disappear?",
      answer:
        "The space station disappears in mid-sky because it <faq>moves into Earth's shadow</faq>. What you see is sunlight reflected by the station, so it goes dark when the sunlight is cut off, even though it is still flying on. In the same way, it can appear suddenly in mid-sky when it leaves the shadow.",
    },
    gaps: {
      question: "Why can't I see the space station for days at a time?",
      answer:
        "You can go days without seeing it because the space station is only visible when the ground is dark while the station, high above, is still in sunlight. That is usually within a few hours after sunset or before sunrise. The time it passes over any one place keeps shifting, so for a while every pass can fall in daylight, or late at night when the station is in shadow too. NASA says a given place gets anything <faq>from one viewing opportunity a month to several a week</faq>.",
    },
    orbit: {
      question: "How long does the space station take to orbit Earth?",
      answer:
        "The space station takes about 93 minutes to orbit Earth, so it goes around 15 to 16 times a day. Every orbit passes through day and night, which is why astronauts see <sunrises>about 16 sunrises and sunsets a day</sunrises>.",
    },
    retirement: {
      question: "How long will the space station be used?",
      answer: "The date may still change. See <nasa>NASA's current plan</nasa>.",
    },
  },
  sources: {
    title: "Data source and limits",
    data: "Pass times and the current position are calculated from orbit data provided by <issData>Where the ISS at?</issData>, dated {{date}} at {{time}} ({{city}} time).",
    changes:
      "The space station adjusts its orbit from time to time, which changes its pass times, so check this page again before you go out.",
    map: "The world map and region names are based on public domain data from <naturalEarth>Natural Earth</naturalEarth>. The surface and night lights of the 3D globe are from <textures>Solar System Scope</textures> (<license>CC BY 4.0</license>, based on NASA imagery, scaled down and recolored for this site). Regions are looked up on a grid of squares about 200 km wide, so near a coast or border the name may be that of the region next door.",
    limits:
      "Only passes at least 10° above the horizon, in a dark sky and with the station in sunlight are listed. Brightness is not predicted, and apart from the cloud forecast in the list, weather, terrain and buildings are not taken into account.",
  },
} satisfies typeof zhTW;
