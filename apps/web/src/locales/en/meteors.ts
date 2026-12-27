import type zhTW from "../zh-TW/meteors";

export default {
  meta: {
    title: "Meteor shower calendar | When to watch the next meteor shower",
    description:
      "Peak time, best viewing hours, expected meteors per hour and moonlight for the next meteor shower. Pick Taipei, Hong Kong, Tokyo, Sydney, London and more to see the 13 major showers of the coming year.",
  },
  title: "Meteor showers",
  names: {
    quadrantids: "Quadrantids",
    lyrids: "Lyrids",
    "eta-aquariids": "Eta Aquariids",
    "southern-delta-aquariids": "Southern Delta Aquariids",
    "alpha-capricornids": "Alpha Capricornids",
    perseids: "Perseids",
    draconids: "Draconids",
    "southern-taurids": "Southern Taurids",
    orionids: "Orionids",
    "northern-taurids": "Northern Taurids",
    leonids: "Leonids",
    geminids: "Geminids",
    ursids: "Ursids",
  },
  window: {
    sameDay: "{{from}} to {{to}} on {{fromDate}}",
    overnight: "{{from}} on {{fromDate}} to {{to}} on {{toDate}}",
  },
  moon: {
    none: "no moonlight interference",
    outsideWindow: "no moonlight during the best hours",
    mild: "some moonlight interference",
    severe: "strong moonlight interference",
  },
  answer: {
    next: "The next meteor shower is the <shower>{{name}}</shower>, peaking around {{time}} on {{date}} ({{city}} time).",
    best: "The best time to watch from {{city}} is {{window}}, with about {{rate}} per hour under an ideal dark sky and {{moon}}.",
    belowHorizon:
      "This shower cannot be seen from {{city}}: its radiant stays below the horizon all night.",
    lowRate: "Fewer than 1 meteor per hour is expected in {{city}}, so it is hard to see.",
    note: "The peak time is a forecast and may be off by several hours. Counts assume a dark sky without light pollution; you will see far fewer in a city.",
  },
  list: {
    title: "Meteor showers in the coming year",
    note: "Dates are the peak date in {{city}}. Hours and counts are the best of the night closest to the peak, estimated for a sky without light pollution.",
    rate: "about {{rate}} per hour",
    belowHorizon: "Radiant never rises, not visible",
    lowRate: "Fewer than 1 per hour expected",
    illumination: "Moon {{percent}}% lit",
    source: "Meteor shower data: ",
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
    zhr: {
      question: "What is ZHR?",
      answer:
        "ZHR, the zenithal hourly rate, is the number of meteors one person would see in an hour with the radiant straight overhead and stars down to magnitude 6.5 visible. You will usually see far fewer, because the radiant is rarely overhead and moonlight and twilight hide the fainter meteors. City light pollution matters most and can leave only about a tenth of the ideal count.",
    },
  },
} satisfies typeof zhTW;
