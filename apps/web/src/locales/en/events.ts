import type zhTW from "../zh-TW/events";

export default {
  fullMoon: "Full moon",
  marsOpposition: "Mars at opposition",
  upcoming: {
    title: "Coming up in the sky",
    note: "Shown in {{city}} local time, with only the eclipses you can see from there. Meteor counts assume a dark sky without light pollution; expect far fewer in a city.",
    today: "Today",
    tonight: "Tonight",
    tomorrow: "Tomorrow",
    days: "days",
    meteorShower: "{{name}} meteor shower",
    details: {
      meteorShower: "Best {{begin}}–{{end}}, about {{rate}} per hour",
      solar: "Deepest at {{time}}, with {{percent}}% of the Sun covered",
      solarTotal: "Sun completely covered at {{time}}",
      lunar: "Deepest at {{time}}, with {{percent}}% of the Moon in Earth's umbra",
      lunarTotal: "Moon fully inside Earth's umbra at {{time}}",
      fullMoon: "Fullest at {{time}}, visible all night",
      fullMoonDaytime: "Fullest at {{time}}, visible all that night",
      marsOpposition:
        "Visible all night at magnitude {{magnitude}}, as bright as it gets about once every two years",
    },
    subscribe: "Subscribe to calendar",
    download: "Download .ics",
    subscribeNote:
      "Add it to your phone's calendar and new events appear automatically. If subscribing does not work, download the file instead; a downloaded file does not update.",
  },
  calendar: {
    name: "Skywell: sky events for {{city}}",
    meteorShower: "{{name}}: best viewing hours",
    eclipse: "{{kind}} ({{percent}}% covered)",
    description: {
      meteorShower:
        "Expected rate: about {{rate}} per hour under an ideal dark sky, {{moon}}. Expect far fewer in a city.",
      solar:
        "Deepest at {{time}} ({{city}} time). Use eclipse glasses that meet ISO 12312-2; ordinary sunglasses are not safe.",
      lunar:
        "Maximum eclipse is at {{time}} ({{city}} time). A lunar eclipse is safe to watch with the naked eye.",
      lunarHidden:
        "The Moon is below the horizon at maximum; {{time}} ({{city}} time) is the closest you can see it. A lunar eclipse is safe to watch with the naked eye.",
      fullMoon:
        "The Moon is fullest at {{time}} on {{date}} ({{city}} time) and visible all this night.",
      marsOpposition:
        "Mars reaches opposition at {{time}} on {{date}} ({{city}} time), when Earth passes between it and the Sun. It is visible all this night and as bright as it gets about once every two years.",
    },
  },
} satisfies typeof zhTW;
