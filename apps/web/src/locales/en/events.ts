import type zhTW from "../zh-TW/events";

export default {
  fullMoon: "Full moon",
  calendar: {
    name: "Skywell: sky events for {{city}}",
    meteorShower: "{{name}}: best viewing hours",
    eclipse: "{{kind}} ({{percent}}% covered)",
    description: {
      meteorShower:
        "About {{rate}} meteors per hour under an ideal dark sky, {{moon}}. Expect far fewer in a city.",
      solar:
        "Deepest at {{time}} ({{city}} time). Use eclipse glasses that meet ISO 12312-2; ordinary sunglasses are not safe.",
      lunar:
        "Maximum eclipse is at {{time}} ({{city}} time). A lunar eclipse is safe to watch with the naked eye.",
      lunarHidden:
        "The Moon is below the horizon at maximum; {{time}} ({{city}} time) is the closest you can see it. A lunar eclipse is safe to watch with the naked eye.",
      fullMoon: "The Moon is full at {{time}} ({{city}} time).",
    },
  },
} satisfies typeof zhTW;
