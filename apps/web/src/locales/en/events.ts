import type zhTW from "../zh-TW/events";

export default {
  fullMoon: "Full moon",
  marsOpposition: "Mars at opposition",
  opposition: "{{planet}} at opposition",
  conjunction: "{{first}} and {{second}} close together",
  moonApproach: "Moon near {{planet}}",
  upcoming: {
    title: "Coming up in the sky",
    note: "Shown in {{city}} local time, with only the eclipses, planet conjunctions and Moon–planet pairings you can see from there. Meteor counts assume a dark sky without light pollution; expect far fewer in a city.",
    today: "Today",
    tonight: "Tonight",
    tomorrow: "Tomorrow",
    days: "days",
    meteorShower: "{{name}} meteor shower",
    superMoon: "Full moon (supermoon)",
    details: {
      meteorShower: "Best {{begin}}–{{end}}, about {{rate}} per hour in a dark sky",
      solar: "Deepest at {{time}}, with {{percent}}% of the Sun covered",
      solarTotal: "Sun completely covered at {{time}}",
      lunar: "Deepest at {{time}}, with {{percent}}% of the Moon in Earth's umbra",
      lunarTotal: "Moon fully inside Earth's umbra at {{time}}",
      fullMoon: "Fullest at {{time}}, visible all night",
      fullMoonDaytime: "Fullest at {{time}}, visible all that night",
      marsOpposition:
        "Visible {{begin}}–{{end}} at magnitude {{magnitude}}, as bright as it gets about once every two years",
      opposition:
        "Visible {{begin}}–{{end}} at magnitude {{magnitude}}, as bright as it gets about once a year",
      moonApproach: "Closest at {{time}}, {{separation}}° apart",
      moonHidesPlanet: "Hidden by the Moon for a while; behind it at {{time}}",
      conjunctionMorning:
        "Look {{direction}} at {{time}}, before sunrise; about {{separation}}° apart at their closest",
      conjunctionEvening:
        "Look {{direction}} at {{time}}, after sunset; about {{separation}}° apart at their closest",
    },
    wholeYear: "See the whole {{year}} astronomy calendar",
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
        "Mars reaches opposition at {{time}} on {{date}} ({{city}} time), when Earth passes between it and the Sun. It is visible from {{begin}} to {{end}} this night and as bright as it gets about once every two years.",
      opposition:
        "{{planet}} reaches opposition at {{time}} on {{date}} ({{city}} time), when Earth passes between it and the Sun. It is visible from {{begin}} to {{end}} this night and as bright as it gets about once a year.",
      moonApproach:
        "Closest at {{time}} on {{date}} ({{city}} time). Find the Moon first: {{planet}} is about {{separation}}° {{side}}. The full Moon is about 0.5° wide.",
      moonHidesPlanet:
        "The Moon hides {{planet}} for a while; at {{time}} on {{date}} ({{city}} time) it is behind the Moon.",
      conjunctionMorning:
        "Look {{direction}} at {{viewTime}} ({{city}} time), before sunrise, about {{altitude}}° above the horizon. The two planets are closest at {{time}} on {{date}}, about {{separation}}° apart; the full Moon is about 0.5° wide.",
      conjunctionEvening:
        "Look {{direction}} at {{viewTime}} ({{city}} time), after sunset, about {{altitude}}° above the horizon. The two planets are closest at {{time}} on {{date}}, about {{separation}}° apart; the full Moon is about 0.5° wide.",
    },
  },
} satisfies typeof zhTW;
