import type zhTW from "../zh-TW/eclipses";
import eventNames from "./event-names";

export default {
  meta: {
    title: "Solar and lunar eclipse dates | The next eclipse you can see",
    description:
      "Every solar and lunar eclipse of the next 10 years, with its date, type and visibility. Pick a city such as Taipei, Tokyo, London or New York to see which one you can watch next, how much is covered and when the next blood moon is.",
  },
  title: "Solar and lunar eclipses",
  solar: eventNames.solar,
  lunar: eventNames.lunar,
  contacts: {
    penumbralBegin: "Penumbral phase begins",
    partialBegin: "First contact (partial phase begins)",
    totalBegin: "Second contact (full phase begins)",
    peak: "Maximum eclipse",
    totalEnd: "Third contact (full phase ends)",
    partialEnd: "Fourth contact (partial phase ends)",
    penumbralEnd: "Penumbral phase ends",
  },
  answer: {
    solar:
      "The next solar eclipse visible from {{city}} is the <event>{{kind}} on {{date}}</event>: {{detail}}.",
    solarNone: "No solar eclipse is visible from {{city}} through 2050.",
    solarDetail: {
      total: "it peaks at {{time}}, with the Sun completely covered for about {{duration}}",
      annular:
        "it peaks at {{time}}, with a ring of sunlight for about {{duration}} and about {{percent}}% of the Sun covered",
      partial: "it peaks at {{time}}, with about {{percent}}% of the Sun covered",
      atSunrise: "it is deepest at sunrise ({{time}}), with about {{percent}}% of the Sun covered",
      atSunset: "it is deepest at sunset ({{time}}), with about {{percent}}% of the Sun covered",
    },
    solarElsewhere: {
      total: "Other places will see the same eclipse as total.",
      annular: "Other places will see the same eclipse as annular.",
      hybrid: "This is a hybrid eclipse: other places will see it as total or annular.",
    },
    lunar:
      "The next lunar eclipse visible from {{city}} is the <event>{{kind}} on {{date}}</event>: {{detail}}.",
    isBloodMoon: "During totality the Moon turns dark red, often called a “blood moon”.",
    bloodMoon:
      "The next “blood moon” (total lunar eclipse) you can see is on <event>{{date}}</event>, with a dark red Moon in view for about {{duration}}.",
    noBloodMoon: "No “blood moon” (total lunar eclipse) is visible through 2050.",
    lunarNone: "No total or partial lunar eclipse is visible from {{city}} through 2050.",
    lunarDetail: {
      total:
        "it peaks at {{time}}, with the Moon fully inside Earth's umbra for about {{duration}}",
      totalCut: "you can watch from {{begin}} to {{end}}, including about {{duration}} of totality",
      totalMissed:
        "the Moon is below the horizon during totality, so you only see the partial phase from {{begin}} to {{end}}, with at most about {{percent}}% of the Moon inside Earth's umbra",
      partial: "it peaks at {{time}}, with about {{percent}}% of the Moon inside Earth's umbra",
      partialCut:
        "the Moon is below the horizon at maximum, but you can watch from {{begin}} to {{end}}, when at most about {{percent}}% of it is inside Earth's umbra",
    },
    nextTotal:
      "The next total solar eclipse anywhere on Earth is on <event>{{date}}</event>. It lasts longest {{place}}, for about {{duration}}. Its page has a map to check where you can see it.",
    penumbralNote:
      "Penumbral lunar eclipses are not counted as visible: they only dim the Moon slightly, which is nearly impossible to notice with the naked eye.",
    minutes: "{{minutes}} min",
    minutesSeconds: "{{minutes}} min {{seconds}} s",
    seconds: "{{seconds}} s",
  },
  list: {
    title: "Eclipses in the next 10 years",
    note: "Dates are local to {{city}}. Coverage is by area and only counts while the Sun is above the horizon.",
    filterLabel: "Filter the list",
    showAll: "Show all",
    showVisible: "Only show visible",
    hidden_one:
      "{{count}} more cannot be seen from {{city}} or is too faint to notice. Choose “Show all” to list it.",
    hidden_other:
      "{{count}} more cannot be seen from {{city}} or are too faint to notice. Choose “Show all” to list them.",
    visibility: {
      total: "Visible as total",
      annular: "Visible as annular",
      partial: "Visible, {{percent}}% covered",
      all: "Visible throughout",
      part: "Partly visible",
      faint: "Too faint to notice",
      none: "Not visible",
    },
  },
  tour: {
    title: "Where the Moon’s shadow goes next",
    intro:
      "In a total solar eclipse the Moon’s shadow is usually only a hundred or two kilometers wide, yet it often sweeps over ten thousand kilometers in around three hours. Only people standing on that narrow strip see the Sun completely covered.",
    map: "World map with the paths of the next {{number}} total solar eclipses",
    still:
      "Each orange line is where the shadow passes in one total solar eclipse, with its year beside it. The shadow mostly moves from west to east.",
    label:
      "The Moon’s shadow crossing the Earth, seen from space. Drag or use the arrow keys to turn",
    previous: "Previous",
    next: "Next",
    play: "Play",
    pause: "Pause",
    pick: "Choose an eclipse",
    slider: "Position of the shadow",
    longest: "Totality lasts longest {{place}}, for about {{duration}}.",
    mark: "Longest totality",
    moving: "{{time}} in {{city}}. The shadow is crossing the ground at about {{speed}} km/h.",
    edge: "{{time}} in {{city}}. The shadow is skimming the edge of the Earth.",
    link: "Map and times for the {{date}} eclipse",
    note: "Dates are in Universal Time and may differ by a day locally. The position and size of the shadow, how much sunlight is blocked, and day and night are calculated from the eclipse data; the orange path is a marking. The ground is a NASA satellite image without clouds. Hybrid eclipses, and total eclipses in which the shadow only grazes the edge of the Earth, are left out.",
  },
  central: {
    title: "When can {{city}} see a total solar eclipse?",
    note: "Worked out only as far as the year 2100. Beyond that, Earth's rotation is hard to predict, and the path of totality could shift a long way.",
    next: {
      total: "The next total solar eclipse visible from {{city}} is on <event>{{date}}</event>.",
      annular:
        "The next annular solar eclipse visible from {{city}} is on <event>{{date}}</event>.",
    },
    none: {
      total: "{{city}} will not see a total solar eclipse between now and the year 2100.",
      annular: "{{city}} will not see an annular solar eclipse between now and the year 2100.",
      both: "Between now and the year 2100, {{city}} will see only partial solar eclipses, with no total or annular one.",
    },
    taiwan:
      "In Taiwan, the nearest chance is April 11, 2070: Cape Eluanbi and Orchid Island see a total eclipse, while {{city}} sees a partial one with about {{percent}}% of the Sun covered.",
  },
  faq: {
    title: "Common questions",
    safety: {
      question: "Can you look at a solar eclipse with the naked eye?",
      answer:
        "It is not safe to look at a solar eclipse with the naked eye, except during the few minutes of a total eclipse when the Sun is completely covered. For partial and annular eclipses, and every other phase of a total one, wear eclipse glasses that meet the ISO 12312-2 standard; ordinary sunglasses and photographic film do not block the light that damages your retina. Never look through a telescope, binoculars or a camera while wearing eclipse glasses, because those need a solar filter on the front of the lens. See <nasa>NASA's eclipse safety guide</nasa> for details.",
    },
    bloodMoon: {
      question: "Why does the Moon turn red in a total lunar eclipse?",
      answer:
        "Because the light that reaches the Moon has first passed through Earth's atmosphere. When the Moon is fully inside Earth's shadow no sunlight falls on it directly, but the air bends some light into the shadow. The blue part is scattered away on the way, <nasa>leaving mostly orange and red</nasa>, just as at sunrise and sunset. That is all a “blood moon” in the news means. The more dust and cloud in the air, the darker and redder the Moon. A lunar eclipse is safe to watch with the naked eye.",
    },
    kinds: {
      question: "What is the difference between total, annular and partial solar eclipses?",
      answer:
        "The difference is how much of the Sun the Moon covers: all of it in a total eclipse, all but an outer ring in an annular eclipse, and only part of it in a partial eclipse. When the Moon is closer to Earth it looks larger than the Sun and can cause a total eclipse; when it is farther away it looks smaller and leaves a ring. Only a narrow path sees the total or annular phase, while wide areas on both sides see a partial eclipse. In a hybrid eclipse, some places see it as total and others as annular.",
    },
    frequency: {
      question: "Why isn't there a solar eclipse every month?",
      answer:
        "There isn't a solar eclipse every month because the Moon's orbit is tilted by about 5° relative to Earth's, so the Moon's shadow passes above or below Earth at most new moons. It only sweeps across Earth when a new moon happens near the points where the two orbital planes cross, which is about every six months. That gives 2 to 5 solar eclipses a year worldwide, though any one place may see none of them. Lunar eclipses work the same way, but at full moon.",
    },
  },
  detail: {
    name: "{{date}} {{kind}}",
    meta: {
      title: {
        solarPath: "{{name}}: path and where to see it",
        solarPartial: "{{name}}: where and when to see it",
        lunar: "{{name}}: where and when to see it",
      },
      description: {
        solarPath:
          "{{lead}} See the path map, local times for {{count}} cities and viewing advice.",
        solarPartial:
          "{{lead}} Find where to see it on a map, with local times for {{count}} cities and viewing advice.",
        lunar: "{{lead}} Check if you can see it from {{count}} cities, with local times.",
      },
      lead: {
        solarTotal: "{{name}}, with up to {{duration}} of totality.",
        solarAnnular: "{{name}}, with a ring of sunlight for up to {{duration}}.",
        lunarTotal: "{{name}}, with about {{duration}} of totality.",
        lunarPartial: "{{name}}, with up to {{percent}}% of the Moon inside Earth's umbra.",
        lunarPenumbral: "{{name}}, when the Moon dims only slightly.",
        plain: "{{name}}.",
      },
    },
    visible: {
      sameKind: "This {{kind}} is visible from {{city}}.",
      otherKind: "This eclipse is visible from {{city}}, where it is a {{kind}}.",
      all: "All of this {{kind}} is visible from {{city}}.",
      part: "Part of this {{kind}} is visible from {{city}}.",
      faint:
        "This penumbral lunar eclipse is visible from {{city}}, but the Moon dims so slightly that it is nearly impossible to notice.",
    },
    dateTime: "{{time}} on {{date}}",
    course: "{{begin}}, {{best}}, and {{end}}.",
    begin: {
      start: "It starts at {{time}}",
      solarRise: "It is already under way at sunrise ({{time}})",
      lunarRise: "It is already under way when the Moon rises at {{time}}",
    },
    end: {
      finish: "ends at {{time}}",
      solarSet: "is still in progress at sunset ({{time}})",
      lunarSet: "is still in progress when the Moon sets at {{time}}",
    },
    best: {
      solarTotal: "peaks at {{time}} with the Sun completely covered for about {{duration}}",
      solarAnnular: "peaks at {{time}} with a ring of sunlight for about {{duration}}",
      solarPartial: "peaks at {{time}} with about {{percent}}% of the Sun covered",
      solarSunrise: "is deepest right then with about {{percent}}% of the Sun covered",
      solarSunset: "is deepest just before sunset with about {{percent}}% of the Sun covered",
      lunarTotal: "peaks at {{time}} with about {{duration}} of totality in view",
      lunarTotalCut: "about {{duration}} of totality is in view",
      lunarTotalMissed:
        "the Moon is below the horizon during totality, so you only see the partial phase, with at most about {{percent}}% of the Moon inside Earth's umbra",
      lunarPartial: "peaks at {{time}} with about {{percent}}% of the Moon inside Earth's umbra",
      lunarPenumbral: "peaks at {{time}}",
      lunarPartialCut:
        "the Moon is below the horizon at the deepest point, so you see at most about {{percent}}% of it inside Earth's umbra",
      lunarPenumbralCut: "the Moon is below the horizon at the deepest point",
    },
    body: { solar: "The Sun", lunar: "The Moon" },
    position: {
      solarUp: "At the deepest point, the Sun is in the {{direction}}, {{height}}.",
      lunarUp: "At the deepest point, the Moon is in the {{direction}}, {{height}}.",
      rising:
        "{{body}} rises in the {{direction}}, so find a spot with a clear view in that direction.",
      setting:
        "{{body}} sets in the {{direction}}, so find a spot with a clear view in that direction.",
    },
    height: {
      lowest: "only {{altitude}}° above the horizon, so find a spot with a clear view",
      low: "fairly low at {{altitude}}° above the horizon",
      middle: "about halfway up the sky at {{altitude}}°",
      high: "high overhead at {{altitude}}°",
    },
    localDate: {
      later:
        "The date in the title is in Universal Time; the best moment in {{city}} is already on {{date}}.",
      earlier:
        "The date in the title is in Universal Time; the best moment in {{city}} is still on {{date}}.",
    },
    notVisible: {
      solar: "This {{kind}} is not visible from {{city}}.",
      lunar:
        "This {{kind}} is not visible from {{city}}, because the Moon is below the horizon while the change is noticeable.",
      penumbral: "This penumbral lunar eclipse is not visible from {{city}}.",
      penumbralNote:
        "Even where the Moon is up, it dims so slightly that the change is hard to notice.",
      cities: {
        same: "You can see it from <cities/>.",
        partial: "You can see a partial eclipse from <cities/>.",
        mixed: "You can see at least a partial eclipse from <cities/>.",
      },
      someCities: {
        same: "It is visible from {{count}} of the cities listed here, including <cities/>.",
        partial:
          "A partial eclipse is visible from {{count}} of the cities listed here, including <cities/>.",
        mixed:
          "At least a partial eclipse is visible from {{count}} of the cities listed here, including <cities/>.",
      },
      noCity: "None of the cities listed here can see it.",
      greatest: "None of the cities listed here can see it. The eclipse is deepest near {{place}}.",
    },
    place: "{{latitude}}, {{longitude}}",
    north: "{{degrees}}° N",
    south: "{{degrees}}° S",
    east: "{{degrees}}° E",
    west: "{{degrees}}° W",
    solarSafety: {
      reminder:
        "Never look at the Sun without eclipse glasses. <safety>How to protect your eyes</safety>",
      reminderTotal:
        "Except for the few minutes when the Sun is completely covered, never look at it without eclipse glasses. <safety>How to protect your eyes</safety>",
      title: "Protect your eyes",
      rule: "Always watch a solar eclipse through eclipse glasses that meet the ISO 12312-2 standard, or indirectly by projection.",
      exception: {
        total:
          "It is safe to look directly only during the few minutes when the Sun is completely covered. Put your eclipse glasses back on as soon as any sunlight reappears.",
        partial:
          "It is safe to look directly only during the few minutes of a total eclipse when the Sun is completely covered. That phase is not visible from {{city}}, so protect your eyes the whole time.",
        none: "It is safe to look directly only during the few minutes of a total eclipse when the Sun is completely covered. Protect your eyes during every other phase.",
      },
      projection: {
        title: "How to project the Sun",
        text: "Punch a small hole in a piece of card, stand with your back to the Sun, and let the light pass through the hole onto a sheet of white paper. The spot of light on the paper shows the bite taken out of the Sun.",
      },
      gear: {
        title: "What does not protect you",
        text: "Ordinary sunglasses and photographic film do not block the light that damages your retina. Telescopes, binoculars and cameras need a solar filter on the front of the lens, and you should never look through them while wearing eclipse glasses. See <nasa>NASA's eclipse safety guide</nasa>.",
      },
    },
    lunarSafety: {
      title: "Safe to watch",
      rule: "You can watch a lunar eclipse with the naked eye. No filter or other equipment is needed.",
      tip: {
        total:
          "The Moon turns dark red during totality, and binoculars bring out the shades of color.",
        partial: "Binoculars make the edge of Earth's shadow easier to see.",
        penumbral:
          "A penumbral eclipse changes the Moon very little. Comparing photos taken before and at maximum shows it better than your eyes can.",
      },
    },
    map: {
      title: "Where can you see the {{kind}}?",
      summary: {
        total: "The path of totality crosses {{regions}}.",
        annular: "The path of annularity crosses {{regions}}.",
        hybrid: "The path of the total and annular eclipse crosses {{regions}}.",
        longest: "It lasts longest {{name}} ({{place}}), at about {{duration}}.",
        partial:
          "This eclipse is only partial: nowhere on Earth sees a total or annular eclipse. It is deepest near {{place}}, with at most about {{percent}}% of the Sun covered.",
      },
      band: {
        total: "Path of totality",
        annular: "Path of annularity",
        hybrid: "Path of the total and annular eclipse",
      },
      longest: "Longest: {{duration}}",
      label: "Path map of the {{kind}}: half of Earth, centered on the point of greatest eclipse",
      labelPartial:
        "Visibility map of the {{kind}}: half of Earth, centered on the point of greatest eclipse",
      marker: "Selected place: {{place}}. Move with the arrow keys, or hold Shift to move faster",
      legend: {
        label: "Legend",
        level: "Most of the Sun covered",
        shadow: "The Moon's shadow",
      },
      farSide:
        "{{city}} is on the far side of Earth; the marker on the edge only shows its direction.",
      universalTime: "Universal Time",
      slider: "Shadow time",
      time: "{{universalTime}} Universal Time, {{cityTime}} in {{city}}",
      play: "Play shadow",
      pause: "Pause shadow",
      zoomIn: "Zoom in",
      zoomOut: "Zoom out",
      backToCity: "Back to {{city}}",
      hint: "Select any place on the map to see what the eclipse looks like there. With a keyboard, move to the ring marker and press the arrow keys to go 1° at a time, or 5° while holding Shift.",
      note: "We calculate the path ourselves and have checked it against <nasa>NASA's path table</nasa>. Mountains and valleys along the edge of the Moon are not included. The path is usually within 5 km, but can be off by up to 10 km at high latitudes.",
      notePartial:
        "We calculate the area ourselves; compare it with <nasa>NASA's map</nasa>. Places where less than 0.5% of the Sun is covered are left out, because the change is hard to notice.",
      live: "The globe is shown as seen from space. Day, night and the shadow match the time on the map, and the darker the ground, the more of the Sun is covered. The black dot marks where the eclipse is total or annular, drawn slightly larger than it is. Clouds are left out, and the strength of the shadow, city lights, ocean color and atmospheric glow are adjusted. Surface images: <textures>Solar System Scope</textures> (<license>CC BY 4.0</license>).",
      livePartial:
        "The globe is shown as seen from space. Day, night and the shadow match the time on the map, and the darker the ground, the more of the Sun is covered. Clouds are left out, and the strength of the shadow, city lights, ocean color and atmospheric glow are adjusted. Surface images: <textures>Solar System Scope</textures> (<license>CC BY 4.0</license>).",
      view: {
        caption: "When the eclipse is visible from the selected place",
        total: "A total solar eclipse, with about {{duration}} of totality.",
        annular: "An annular solar eclipse, with a ring of sunlight for about {{duration}}.",
        partial: "A partial solar eclipse, with at most about {{percent}}% of the Sun covered.",
        night: "Not visible: the Sun is below the horizon during the eclipse.",
        outside: "Not visible: the Moon's shadow does not pass over this place.",
        rises: "Already under way at sunrise, so only the later part is visible.",
        sets: "Still in progress at sunset, so only the earlier part is visible.",
        risesAndSets: "Already under way at sunrise and still in progress at sunset.",
        begin: "Start",
        best: "Deepest",
        end: "End",
        altitude: "Sun altitude at deepest",
      },
    },
    simulation: {
      title: {
        solar: "Watch the Moon cover the Sun",
        lunar: "Watch the Moon enter Earth's shadow",
      },
      view: {
        city: "Shown the way you would see it looking up from {{city}}, with the zenith at the top.",
        solarGreatest:
          "This eclipse is not visible from {{city}}, so this is the view from the point of greatest eclipse ({{place}}), with the zenith at the top.",
        lunarGreatest:
          "This eclipse is not visible from {{city}}, so this is the view from a place where the Moon is high in the sky ({{place}}), with the zenith at the top.",
      },
      outline: {
        solar:
          "You cannot actually see the Moon outside the Sun; it is drawn here so you can follow it.",
        lunar:
          "The two thin circles mark the edges of Earth's umbra and penumbra, which you cannot see in the real sky.",
      },
      illustrative: {
        solar:
          "The corona shown during totality is only illustrative; its shape is different at every eclipse.",
        lunar: "The dark patches on the Moon are only illustrative.",
      },
      live: {
        total:
          "The hills and valleys along the Moon's edge come from <kit>NASA measurements</kit>, and the diamond ring and Baily's beads are worked out from them. The shape of the corona and prominences and the size of the glare are illustrative, and the Moon's surface is brightened during totality. Playback slows down around the start and end of totality.",
        partial:
          "The hills and valleys along the Moon's edge come from <kit>NASA measurements</kit>. The size of the glare is illustrative.",
        lunar:
          "The Moon's surface is a <kit>NASA image</kit>. The red light in the shadow is sunlight that has passed through Earth's atmosphere. It is really very faint and has been brightened here. Every lunar eclipse looks different, so the colors are illustrative.",
        lunarPartial:
          "The Moon's surface is a <kit>NASA image</kit>. The part inside the shadow is really very faint and usually looks black during a partial eclipse. It has been brightened here so you can see its dim red color.",
        penumbral:
          "The Moon's surface is a <kit>NASA image</kit>. Its brightness follows how much of the Sun is hidden by Earth. The change during a penumbral eclipse is slight, so it is normal if you can hardly see it.",
      },
      zenith: "Zenith",
      below: {
        solar: "The Sun is below the horizon, so you cannot see this.",
        lunar: "The Moon is below the horizon, so you cannot see this.",
      },
      coverage: { solar: "Covered", lunar: "In umbra" },
      value: {
        solar: "{{time}}, {{percent}}% covered, {{altitude}}",
        lunar: "{{time}}, {{percent}}% in umbra, {{altitude}}",
      },
      altitude: "altitude {{altitude}}°",
      label: "{{phase}}: {{value}}",
      slider: "Time",
      play: "Play",
      pause: "Pause",
      phases: {
        before: "Not started",
        penumbral: "Penumbral",
        partial: "Partial",
        total: "Totality",
        annular: "Ring phase",
        after: "Ended",
      },
      events: {
        penumbralBegin: "Starts",
        partialBegin: "Partial starts",
        totalBegin: "Totality starts",
        peak: "Maximum",
        totalEnd: "Totality ends",
        partialEnd: "Partial ends",
        penumbralEnd: "Ends",
      },
    },
    ring: { totalBegin: "Ring starts", totalEnd: "Ring ends" },
    past: "This eclipse is over. The details below are kept for reference.",
    // 開頭答案之後的補充
    highlights: {
      total:
        "Totality lasts longest {{name}}, at about {{duration}}; <path>see where the path goes</path>.",
      annular:
        "The ring lasts longest {{name}}, at about {{duration}}; <path>see where the path goes</path>.",
      century:
        "The news often calls it <space>the eclipse of the century</space>: no total eclipse seen from a continent will last longer until 2114. The one on July 22, 2009 was in fact longer, but only a few small Pacific islands saw it at that length.",
      next: {
        solar:
          "The next solar eclipse you can see from {{city}} is the <eclipse>{{name}}</eclipse>.",
        lunar:
          "The next lunar eclipse you can clearly see from {{city}} is the <eclipse>{{name}}</eclipse>.",
        // 當地看到的類型不同時
        solarLocal:
          "The next solar eclipse you can see from {{city}} is the <eclipse>{{name}}</eclipse>, a {{kind}} there.",
        lunarLocal:
          "The next lunar eclipse you can clearly see from {{city}} is the <eclipse>{{name}}</eclipse>, a {{kind}} there.",
      },
    },
    phases: {
      title: "Times of each phase",
      live: "To watch online, <live>timeanddate streams most eclipses</live>; the page lists which ones are coming up.",
      // 當地看不到時，全球最早與最晚看得到的時刻
      global: {
        partialBegin: "First place to see the partial eclipse begin",
        totalBegin: {
          total: "First place to see totality begin",
          annular: "First place to see the ring begin",
        },
        totalEnd: {
          total: "Last place to see totality end",
          annular: "Last place to see the ring end",
        },
        partialEnd: "Last place to see the partial eclipse end",
      },
      note: "Times are local to {{city}}. Altitude is the height above the horizon: 0° is on the horizon and 90° is straight overhead.",
      noteAnnular:
        "Times are local to {{city}}. The Sun appears as a ring between “Ring starts” and “Ring ends”. Altitude is the height above the horizon: 0° is on the horizon and 90° is straight overhead.",
      notePast: "The eclipse is not visible from {{city}}, so these are the global times.",
      noteNotVisible:
        "The eclipse is not visible from {{city}}, so these are the global times. Use them to follow a live stream.",
      phase: "Phase",
      localTime: "Local time",
      utc: "Universal Time (UTC)",
      cityTime: "Time in {{city}}",
      altitude: { solar: "Sun's altitude", lunar: "Moon's altitude" },
      belowHorizon: "Below the horizon",
      solarRise: "Sunrise",
      solarSet: "Sunset",
      lunarRise: "Moonrise",
      lunarSet: "Moonset",
      deepest: " (deepest visible)",
    },
    cities: {
      title: "Which cities can see it",
      taiwan: "All of Taiwan",
      noteSolar:
        "Times are local to each city and show when the most of the Sun is covered while it is up. Choose a city for its full timetable.",
      noteLunar:
        "Times are local to each city and show the visible moment closest to maximum eclipse. Choose a city for its full timetable.",
      city: "City",
      visibility: "Visibility",
      bestTime: "Best time",
    },
    facts: {
      title: "This {{kind}} in numbers",
      note: "Global figures that do not depend on the city you choose.",
      totalDuration: "Longest totality",
      annularDuration: "Longest ring phase",
      coverage: "Most of the Sun covered",
      greatest: "Deepest near",
      lunarTotalDuration: "Totality lasts",
      lunarPartialDuration: "First to fourth contact",
      lunarDuration: "Whole penumbral phase",
      lunarCoverage: "Moon inside the umbra",
      approximate: "about {{duration}}",
      hoursMinutes: "{{hours}} h {{minutes}} min",
    },
    totality: {
      title: "Cities in the path of totality",
      note: "Worked out for the city center, in local time at maximum eclipse. Within a city, totality lasts longer the closer you are to the middle of the path.",
      city: "Place",
      time: "Local time",
      duration: "Totality",
      safety:
        "Bring eclipse glasses if you travel there: it is safe to look directly only during the few minutes when the Sun is completely covered. <safety>How to protect your eyes</safety>",
      names: {
        cadiz: "Cádiz, Spain",
        malaga: "Málaga, Spain",
        tangier: "Tangier, Morocco",
        oran: "Oran, Algeria",
        sfax: "Sfax, Tunisia",
        benghazi: "Benghazi, Libya",
        luxor: "Luxor, Egypt",
        jeddah: "Jeddah, Saudi Arabia",
        mecca: "Mecca, Saudi Arabia",
        sanaa: "Sanaa, Yemen",
        kununurra: "Kununurra, Australia",
        tennantCreek: "Tennant Creek, Australia",
        dubbo: "Dubbo, Australia",
        orange: "Orange, Australia",
        sydney: "Sydney, Australia",
        queenstown: "Queenstown, New Zealand",
        dunedin: "Dunedin, New Zealand",
        windhoek: "Windhoek, Namibia",
        pietermaritzburg: "Pietermaritzburg, South Africa",
        durban: "Durban, South Africa",
        streakyBay: "Streaky Bay, Australia",
      },
    },
    adjacent: {
      label: "Previous and next eclipses",
      previous: "Previous",
      next: "Next",
    },
  },
} satisfies typeof zhTW;
