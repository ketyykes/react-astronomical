import type zhTW from "../zh-TW/tonight";

export default {
  verdict: {
    before: {
      clear: "Tonight is good for stargazing",
      mixed: "Tonight is hit or miss",
      cloudy: "You probably won't see much tonight",
    },
    during: {
      clear: "Few clouds right now: good for stargazing",
      mixed: "Hit or miss right now",
      cloudy: "Too cloudy to see much right now",
    },
    after: "It's almost dawn, so stargazing is over for this night",
  },
  current: "Cloud cover is {{cloud}}% now.",
  window: "The clearest time is {{window}}, with {{cloud}}% cloud cover on average.",
  nextWindow:
    "From now on, the clearest time is {{window}}, with {{cloud}}% cloud cover on average.",
  until: { sameDay: "now until {{end}}", overnight: "now until {{end}} tomorrow" },
  cloudy: {
    before: "Cloud cover is forecast to stay at or above {{cloud}}% after dark.",
    during: "From now until dawn, cloud cover is forecast to stay at or above {{cloud}}%.",
    later: "From {{time}} until dawn, cloud cover is forecast to stay at or above {{cloud}}%.",
  },
  overcast: {
    before: "The sky is forecast to stay fully overcast after dark.",
    during: "From now until dawn, the sky is forecast to stay fully overcast.",
    later: "From {{time}} until dawn, the sky is forecast to stay fully overcast.",
  },
  sunrise: "Sunrise is at {{time}}. After that, this page moves on to the next night.",
  noForecast: "There is no cloud forecast right now.",
  details: "See clouds hour by hour",
  updated: "Cloud forecast updated {{date}}, {{time}}.",
  planets: {
    inWindow: {
      clear: "You can see {{planets}} then.",
      other: "{{planets}} will be up then.",
      none: "No naked-eye planets are up then.",
    },
    cloudy: "{{planets}} will be up, but mostly hidden by clouds.",
    tonight: "{{planets}} will be up tonight.",
    none: "No naked-eye planets are up tonight.",
    now: {
      visible: "You can see {{planets}}",
      up_one: "{{planets}} is up",
      up_other: "{{planets}} are up",
      none: "No naked-eye planets are up at the moment",
      low_one: "{{planets}} is now too low",
      low_other: "{{planets}} are now too low",
      set_one: "{{planets}} has set",
      set_other: "{{planets}} have set",
      later: "Still to come: {{planets}}",
      laterPlanet: "{{planet}} from {{time}}",
      direction: "{{planet}} ({{direction}})",
      overhead: "{{planet}} (overhead)",
    },
  },
  states: {
    up: "Up now",
    later: "From {{time}}",
    low: "Too low",
    set: "Has set",
    bright: "Sky too bright",
  },
} satisfies typeof zhTW;
