import type zhTW from "../zh-TW/asteroids";

export default {
  meta: {
    title: "Asteroids passing Earth: the next 60 days, and Apophis in 2029",
    description:
      "Which near-Earth asteroids pass Earth in the next 60 days, how close they come and how big they are, compared with the distance to the Moon. Plus how close Apophis gets on April 13, 2029, where you can see it, and why it does not hit Earth.",
  },
  name: "Asteroids passing Earth",
  title: "Will an asteroid hit Earth?",
  answer: {
    clear: "None of the asteroids on this list will hit Earth.",
    unclear:
      "The orbit of {{names}} on this list is still too uncertain to say; see <sentry>JPL's impact risk table</sentry> for the latest assessment.",
    othersClear: "None of the others will hit Earth.",
    next: "The next one, {{name}}, comes closest {{when}}, about {{km}} km away. That is {{lunar}} times the distance to the Moon.",
    nextWide:
      "The next one, {{name}}, comes closest {{when}}, somewhere between {{min}} and {{max}} times the distance to the Moon. Its orbit is still uncertain.",
    size: "It is an estimated {{size}} across, about the size of {{object}}.",
    empty:
      "No known asteroid will come within 10 times the distance to the Moon in the next 60 days.",
    missing:
      "The asteroid list from JPL is not available right now, so we can't tell you which one is next. That does not mean there is any danger. See <cneos>JPL's own list</cneos>, or come back in a few minutes.",
    scope:
      "The list covers known asteroids that will come within 10 times the distance to the Moon in the next 60 days.",
    apophis: "See how close Apophis comes in 2029",
  },
  when: {
    exact: "on {{date}} at {{time}} UTC",
    approximate: "on {{date}} at about {{time}} UTC",
    day: "around {{date}}",
  },
  objects: {
    car: "a car",
    bus: "a bus",
    airliner: "a Boeing 737",
    footballField: "a soccer field",
    skyscraper: "a skyscraper",
    mountain: "a mountain",
  },
  units: {
    meters: "{{min}} to {{max}} meters",
    kilometers: "{{min}} to {{max}} km",
  },
  chart: {
    title: "Distance from Earth, with the Moon at 1",
    earth: "Earth",
    moon: "Moon",
    separator: ", ",
    value: "{{value}}×<unit> the distance to the Moon</unit>",
    range: "{{min}} to {{max}}",
    legend: "Estimated size",
    sizes: {
      car: "car",
      bus: "bus",
      airliner: "airliner",
      footballField: "soccer field",
      skyscraper: "skyscraper",
      mountain: "mountain",
    },
    caption:
      "The scale is stretched near Earth. A line shows the range of possible distances, and an arrow means it runs off the chart. Select an asteroid to jump to its details below.",
  },
  list: {
    title: "Asteroids coming close to Earth",
    note: "In time order, with times in UTC. Distances are from the center of the Earth. Names link to JPL's data pages.",
    day: "About {{date}}",
    approximateTime: "about {{time}}",
    withinDays: "give or take {{count}} days",
    withinHours: "give or take {{count}} hours",
    distance: "Distance",
    lunar: "{{value}}× the Moon's",
    km: "{{value}} km",
    range: "{{min}} to {{max}}",
    size: "Estimated size",
    sizeUnknown: "No data yet",
    speed: "Speed",
    speedValue: "{{value}} km/s",
    showInChart: "Show {{name}} on the chart",
  },
  large: {
    title: "Which large asteroids come close by 2036?",
    note: "Known asteroids roughly 140 meters wide or more that come within 2.6 lunar distances of Earth from 2027 to 2036. Dates are in UTC. Where the orbit is uncertain, the date is marked “around” and the distance is a range. Queried from JPL on {{date}}.",
    next: "The first is 1999 AN10, closest at 07:10 UTC on August 7, 2027. It passes about as far away as the Moon and will not hit Earth. That is daytime in Taiwan, but it can be seen from there the same evening. According to <horizons>JPL's ephemeris</horizons>, from Taipei it is 25° up in the east-northeast at 20:00 and almost overhead at midnight, at magnitude 8 to 9. That is too faint for the naked eye, so use binoculars. It moves fast, about the width of a full Moon in 5 minutes, so you need a chart that shows its position at each time.",
    distance: "{{value}} lunar distances at its closest",
    size: "{{size}} wide",
    about: "about {{size}} m",
    around: "around {{date}}",
    apophis: "Apophis",
  },
  flyby: {
    title: "April 2029: Apophis flies past Earth",
    answer:
      "This asteroid, about 340 m wide, comes in over the night side, passes above the Atlantic Ocean, and leaves over the day side. For 45 minutes on either side of its closest approach, it is nearer than geostationary satellites.",
    still:
      "The picture shows Earth as seen from beside Apophis 45 minutes before its closest approach, about 35,700 km above the ground. It is night in Europe and Africa.",
    label: "3D view of Apophis flying past Earth; drag or use the arrow keys to turn",
    views: { ride: "Ride along", far: "From afar" },
    zone: "UTC, {{date}}",
    facts: "{{height}} km above the ground, moving at {{speed}} km/s.",
    factsInside:
      "{{height}} km above the ground, moving at {{speed}} km/s. Closer than geostationary satellites.",
    play: "Play",
    pause: "Pause",
    stops: { before: "3h before", closest: "Closest", after: "3h after" },
    slider: "Time",
    apophis: "Apophis",
    orbit: "Geostationary height",
    moon: "Moon",
    note: "Positions come from <horizons>JPL orbit data</horizons>. The sizes and directions of Earth, the Moon, the Sun, and the stars are calculated for that moment. Playback slows down near Earth. The craters and bumps on the rock are illustrative, the Sun's rays are a lens effect, and the Milky Way and the land at night are brightened. From afar, Apophis is enlarged to a dot of light.",
  },
  apophis: {
    title: "Will Apophis hit Earth in 2029?",
    note: "Apophis is asteroid number 99942. It was discovered in 2004.",
    answer:
      "No. On April 13, 2029, Apophis passes about 32,000 km above the ground, closer than geostationary satellites, and then moves away again.",
    figure:
      "Scale drawing: at its closest, Apophis is 38,000 km from the center of the Earth, just inside the ring of geostationary satellites at 42,000 km. The Moon is 384,000 km away.",
    labels: {
      orbit: "Geostationary satellites, 36,000 km up",
      apophis: "Apophis, 32,000 km up",
      earth: "Earth",
      moon: "Moon",
    },
    caption:
      "Earth, the Moon and the distances are drawn to scale. Only Apophis is drawn larger than it is.",
    facts: {
      safe: {
        title: "How do we know it misses?",
        text: "Radar measurements in March 2021 pinned down its orbit, and <nasa>NASA ruled out any impact for at least 100 years</nasa>. Soon after its discovery in 2004, the chance of an impact in 2029 was put as high as 2.7%, but <esa>later observations ruled that out</esa>.",
      },
      when: {
        title: "When is it closest?",
        text: "At 21:45 UTC on Friday, April 13, 2029. <table>JPL's close-approach table</table> says 21:46 because it uses TDB, which runs 69 seconds ahead of UTC. The time is accurate to within a minute. Search the table for 2029 to find it.",
      },
      distance: {
        title: "How close does it come?",
        text: "About 38,000 km from the center of the Earth, or <nasa>32,000 km above the ground</nasa>. That is a tenth of the distance to the Moon. Geostationary satellites orbit 36,000 km up.",
      },
      size: {
        title: "How big is it?",
        text: "<nasa>About 340 meters, according to NASA</nasa>, or <esa>about 375 meters, according to ESA</esa>. That is a little longer than the Eiffel Tower is tall. An asteroid this large comes this close <rare>only once every few thousand years</rare>.",
      },
      visible: {
        title: "Where can you see it?",
        text: "With the naked eye, under clear, dark skies, <esa>across much of Europe and Africa and parts of Asia</esa>. East Asia sees it hours before its closest approach. In Taiwan, for example, <horizons>JPL's ephemeris</horizons> puts it in the southwest at about magnitude 4 between 17:00 and 18:30 UTC. The Moon is new that night, so there is no moonlight.",
      },
    },
  },
  faq: {
    title: "Common questions",
    impact: {
      question: "Do asteroids ever hit Earth?",
      answer:
        "Yes, but most are small and harmless. <facts>A 10-meter asteroid hits about once a decade, and a 140-meter one about every 20,000 years</facts>. According to NASA, <overview>no known asteroid larger than 140 meters has a significant chance of hitting Earth in the next 100 years</overview>. Those that can't be ruled out completely are listed in <sentry>JPL's impact risk table</sentry>.",
    },
    yr4: {
      question: "Will 2024 YR4 hit Earth or the Moon?",
      answer:
        "Neither. When it was found, it was the most worrying asteroid discovered in 20 years. <esa>An Earth impact was soon ruled out, but a 4% chance of hitting the Moon on December 22, 2032, remained</esa>. In March 2026, <nasa>NASA ruled that out too, using observations from the Webb telescope</nasa>.",
    },
    danger: {
      question: "How big does an asteroid have to be to be dangerous?",
      answer:
        "About 50 meters or more. <facts>At 50 meters it can devastate a local area, and at 1 km it would affect the whole world</facts>. <burn>Those under 25 meters mostly burn up in the atmosphere</burn>, but the shock wave can still hurt people. <chelyabinsk>The one that exploded over Chelyabinsk, Russia, in 2013 was the size of a house</chelyabinsk>. It shattered windows, and <injured>about 1,500 people sought medical care</injured>.",
    },
    discovery: {
      question: "How are asteroids discovered?",
      answer:
        "By photographing the same patch of sky again and again. <search>Images taken a few minutes apart are compared, and anything that has moved may be an asteroid</search>. Asteroids coming from the direction of the Sun are lost in its glare. NASA's <surveyor>NEO Surveyor space telescope</surveyor> is designed to find them.",
    },
    names: {
      question: "What does a name like 2026 YP2 mean?",
      answer:
        "It says when the asteroid was discovered. 2026 is the year, Y is the second half of December, and P2 means it was the 65th found in that half-month. <mpc>The second letter runs through 25 letters, then starts again with a number added</mpc>. Apophis was first called 2004 MN4, and <named>got its name later, at the suggestion of its discoverers</named>.",
    },
  },
  sources: {
    title: "Sources and limits",
    list: "The list comes from <cad>close-approach data by NASA's Jet Propulsion Laboratory (JPL)</cad>.",
    updated:
      "This copy was retrieved on {{date}} at {{time}} UTC. It is updated at most about every 12 hours.",
    limits:
      "Newly discovered asteroids have few observations, so their times and distances may change, and new ones are added all the time. The ranges shown are 3 standard deviations. Asteroids with very uncertain orbits may be missing from this list. For any that could hit Earth, see <sentry>JPL's impact risk table</sentry>.",
    time: "JPL gives times in TDB, which runs about 69 seconds ahead of UTC. We convert them, so ours can differ from JPL's pages by about a minute.",
    size: "For the 60-day list, sizes are estimated from brightness, <size>assuming the surface reflects 5% to 25% of sunlight</size>. They are not measurements.",
  },
} satisfies typeof zhTW;
