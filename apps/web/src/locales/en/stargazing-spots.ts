import type zhTW from "../zh-TW/stargazing-spots";

const spots: (typeof zhTW)["spots"] = {
  qingtiangang: {
    name: "Qingtiangang",
    place: "Shilin, Taipei",
  },
  lalashan: {
    name: "Lalashan",
    place: "Fuxing, Taoyuan",
  },
  taipingshan: {
    name: "Taipingshan",
    place: "Datong, Yilan",
  },
  yuanfeng: {
    name: "Yuanfeng",
    place: "Ren’ai, Nantou",
  },
  xiaofengkou: {
    name: "Xiaofengkou",
    place: "Xiulin, Hualien",
  },
  fushoushan: {
    name: "Fushoushan Farm",
    place: "Heping, Taichung",
  },
  dasyueshan: {
    name: "Dasyueshan",
    place: "Heping, Taichung",
  },
  tataka: {
    name: "Tataka",
    place: "Xinyi, Nantou",
  },
  ogasawara: {
    name: "Ogasawara Mountain",
    place: "Alishan, Chiayi",
  },
  nanying: {
    name: "Nanying Observatory",
    place: "Danei, Tainan",
  },
  longpan: {
    name: "Longpan Park",
    place: "Hengchun, Pingtung",
  },
  sanxiantai: {
    name: "Sanxiantai",
    place: "Chenggong, Taitung",
  },
  dapochi: {
    name: "Dapo Pond",
    place: "Chishang, Taitung",
  },
  fanchuanbi: {
    name: "Fanchuanbi",
    place: "Green Island, Taitung",
  },
  qimei: {
    name: "Twin Hearts Stone Weir",
    place: "Qimei, Penghu",
  },
  "hill-134": {
    name: "Hill 134",
    place: "Jinhu, Kinmen",
  },
};

export default {
  meta: {
    title: "Stargazing spots in Taiwan: where is the least cloud tonight?",
    description:
      "Compare the cloud forecast and dark hours for tonight and the next two nights at 16 stargazing spots in Taiwan, including Hehuanshan, Alishan, Tataka and Longpan Park, with links to official notices.",
  },
  name: "Stargazing spots in Taiwan",
  title: "Which stargazing spot in Taiwan has the least cloud tonight?",
  answer: {
    over: "It will soon be dawn, so here is the next night.",
    tonight: "tonight",
    next: "the next night",
    good: "The least cloud {{when}} is at {{name}} ({{place}}): {{window}}, with {{cloud}}% cloud cover on average.",
    others_one: "{{count}} other spot has little cloud as well.",
    others_other: "{{count}} other spots have little cloud as well.",
    mixed:
      "It is a gamble {{when}}. The least cloud is at {{name}} ({{place}}): {{window}}, with {{cloud}}% cloud cover on average.",
    missing_one: "{{count}} other spot has no forecast.",
    missing_other: "{{count}} other spots have no forecast.",
    poor: "Every spot has too much cloud for stargazing {{when}}.",
    poorPartial_one:
      "Every spot with a forecast has too much cloud for stargazing {{when}}. {{count}} other spot has no forecast.",
    poorPartial_other:
      "Every spot with a forecast has too much cloud for stargazing {{when}}. {{count}} other spots have no forecast.",
    laterGood:
      "The next night with less cloud is {{date}}, at {{name}}: {{nightWindow}}, with {{cloud}}% cloud cover on average.",
    laterMixed:
      "The following nights have a fair amount of cloud too. The least is at {{name}} on the night of {{date}}, with {{cloud}}% cloud cover on average.",
    laterUnknown: "The forecast does not fully cover the following nights yet.",
    laterNone: "The forecast shows too much cloud everywhere on the following nights as well.",
    unknown:
      "There is no cloud forecast right now, so the spots can't be compared. Check back in a few minutes. The places and their official notices are listed below.",
    official: "Before you go, check <official>the official notices for {{name}}</official>.",
    limits:
      "This compares cloud cover only, not light pollution or whether a place is open. Mountain weather changes fast, so check again before you leave.",
    updated: "Forecast updated {{date}}, {{time}} (Taiwan time).",
  },
  list: {
    title: "Cloud cover at each spot",
    note: "Spots with the least cloud on the first night come first; with the same cloud cover, higher ones do. Spots where the sky clears only briefly are listed after the others. Each night shows the clearest period and its average cloud cover. Times after midnight are early the next morning.",
    tonight: "Tonight",
    ratings: {
      good: "Little cloud",
      mixed: "Some cloud",
      poor: "Too cloudy",
      unknown: "No forecast",
    },
    cloud: "{{cloud}}% cloud",
    cloudAbove: "{{cloud}}% cloud or more",
    elevation: "{{elevation}} m above sea level",
    official:
      "Before you go, check <official>the official notices<hidden> for {{name}}</hidden></official>",
    source: "About stargazing here",
  },
  spots,
  faq: {
    title: "Common questions",
    certified: {
      question: "Which places in Taiwan have a dark sky certification?",
      answer:
        "Two, in different categories. <hehuan>Hehuan Mountain became an International Dark Sky Park in 2019</hehuan>, and both Yuanfeng and Xiaofengkou are in it. <lalashan>Lalashan is an Urban Night Sky Place</lalashan>, a category for sites near cities that work to reduce light pollution, so it does not mean the sky is as dark as at Hehuan Mountain.",
    },
    when: {
      question: "When is the best time to go?",
      answer:
        "Choose a night without a bright Moon. The few days around new Moon are dark all night: check <moon>when the next new Moon is</moon>. For the Milky Way, <milkyWay>this page</milkyWay> shows the hours for each month, and for meteors see <meteors>the next showers</meteors>.",
    },
    lights: {
      question: "Can I use a flashlight?",
      answer:
        "Yes, but use a dim red light and point it at the ground. Your eyes need time in the dark before they see faint stars, and white light makes you and everyone around you start again. Hehuan Mountain has written rules: <hehuan>outside lights off within 3 minutes of parking, and flashlights no brighter than 500 lumens at 3000K or below</hehuan>. The night vision mode on this site turns the screen dark red.",
    },
  },
  sources: {
    title: "Sources and limits",
    weather:
      "The cloud forecast is based on data from <met>MET Norway (the Norwegian Meteorological Institute)</met>, licensed under <license>CC BY 4.0</license>. We take only the cloud cover, round it, match it to the dark hours and rate the nights. The ratings are ours and use the same rules as <stargazing>Stargazing weather</stargazing>.",
    places:
      "We only list places that a government body or public observatory describes as good for stargazing, most of them from <cwa>the Central Weather Administration</cwa>. Forecasts use the position of each place; dark hours are those of central Taiwan, within about ten minutes everywhere.",
    limits:
      "Cloud cover is an average over several kilometers, so a summit can be above the clouds or inside them. Light pollution is not compared, because most places have no published measurements. Opening hours and closures change often, so rely on the official notices.",
  },
} satisfies typeof zhTW;
