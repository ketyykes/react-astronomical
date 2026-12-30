import type zhTW from "../zh-TW/stargazing-spots";

const spots: (typeof zhTW)["spots"] = {
  qingtiangang: {
    name: "Qingtiangang",
    place: "Shilin, Taipei",
    notice: "Open all day. Water buffalo live on the grassland, so keep your distance.",
  },
  lalashan: {
    name: "Lalashan",
    place: "Fuxing, Taoyuan",
    notice:
      "The forest recreation area closes at 17:00 and nobody may stay inside, so watch from the Baling area outside it. Do not park on the roadside or on bridges.",
  },
  taipingshan: {
    name: "Taipingshan",
    place: "Datong, Yilan",
    notice:
      "The park closes at 20:00, so stay at Taipingshan Villa inside the park to see the stars.",
  },
  yuanfeng: {
    name: "Yuanfeng",
    place: "Ren’ai, Nantou",
    notice:
      "Part of Hehuan Mountain Dark Sky Park: lights off within 3 minutes of parking. Snow and ice can close the road.",
  },
  xiaofengkou: {
    name: "Xiaofengkou",
    place: "Xiulin, Hualien",
    notice:
      "Part of Hehuan Mountain Dark Sky Park: lights off within 3 minutes of parking. Snow and ice can close the road.",
  },
  fushoushan: {
    name: "Fushoushan Farm",
    place: "Heping, Taichung",
    notice:
      "Official pages give different opening hours, so ask the farm whether you can enter at night, or stay or camp there. Parts of the road over Hehuanshan have no street lights, and the farm asks overnight guests to arrive before 19:00.",
  },
  dasyueshan: {
    name: "Dasyueshan",
    place: "Heping, Taichung",
    notice:
      "No entry after 17:00, so stay inside the park to see the stars. The forest road has no street lights and is often foggy.",
  },
  tataka: {
    name: "Tataka",
    place: "Xinyi, Nantou",
    notice:
      "Provincial Highway 21 between Caopingtou and Tataka closes from 17:30 to 07:00 every day, so you cannot drive up or down from Shuili and Xinyi at night. The official pages mention no night closure on Highway 18, from Alishan.",
  },
  ogasawara: {
    name: "Ogasawara Mountain",
    place: "Alishan, Chiayi",
    notice:
      "Alishan National Forest Recreation Area is open 24 hours all year and charges admission. The sunrise trail from Zhaoping to Zhushan takes about an hour and has street lights; the viewpoint is about 20 minutes further.",
  },
  nanying: {
    name: "Nanying Observatory",
    place: "Danei, Tainan",
    notice:
      "Open at night only on Saturdays from 19:00 to 21:00, when visitors can queue to use a telescope.",
  },
  longpan: {
    name: "Longpan Park",
    place: "Hengchun, Pingtung",
    notice:
      "Open all day. There are cliffs and sinkholes nearby, so take care when walking in the dark.",
  },
  sanxiantai: {
    name: "Sanxiantai",
    place: "Chenggong, Taitung",
    notice: "Open all day.",
  },
  dapochi: {
    name: "Dapo Pond",
    place: "Chishang, Taitung",
    notice: "A lakeside in Chishang, open all day.",
  },
  fanchuanbi: {
    name: "Fanchuanbi",
    place: "Green Island, Taitung",
    notice:
      "A coastal grassland on Green Island, open all day. It is very windy in the northeast monsoon season; stay away from the cliff.",
  },
  qimei: {
    name: "Twin Hearts Stone Weir",
    place: "Qimei, Penghu",
    notice:
      "Official pages do not say whether you can enter at night. Ask the Penghu National Scenic Area office before you go.",
  },
  "hill-134": {
    name: "Hill 134",
    place: "Jinhu, Kinmen",
    notice:
      "Official pages do not say whether it is open at night. Ask the Kinmen County tourism department before you go.",
  },
};

const alerts: (typeof zhTW)["alerts"] = {
  xiaofengkou:
    "It is snow season until March 1, 2027: with ice or snow on the road, it closes from 17:00 until morning, so check the road conditions first.",
  yuanfeng:
    "It is snow season until March 1, 2027: with ice or snow on the road, it closes from 17:00 until morning, so check the road conditions first.",
  lalashan:
    "The Lalashan visitor center is being repaired, by the current plan until March 5, 2027.",
  sanxiantai:
    "The footbridge is closed for repairs until the end of 2027, so you cannot walk to the islet and have to watch from the shore.",
};

export default {
  meta: {
    title: "Stargazing spots in Taiwan: least cloud tonight and night access",
    description:
      "Compare the cloud forecast for tonight and the next two nights at 16 stargazing spots in Taiwan, including Hehuanshan, Alishan, Tataka and Longpan Park, with night closures, opening hours and official sources.",
  },
  name: "Stargazing spots in Taiwan",
  title: "Where can you see stars in Taiwan tonight?",
  answer: {
    over: "It will soon be dawn, so here is the next night.",
    tonight: "tonight",
    next: "the next night",
    good: "The best choice {{when}} is {{name}} ({{place}}): {{window}}, with {{cloud}}% cloud cover on average.",
    others_one: "{{count}} other spot you can go straight to is good as well.",
    others_other: "{{count}} other spots you can go straight to are good as well.",
    mixed:
      "It is a gamble {{when}}. The best chance is {{name}} ({{place}}): {{window}}, with {{cloud}}% cloud cover on average.",
    poor: "None of the spots you can go straight to is good for stargazing {{when}}: there is too much cloud.",
    poorPartial_one:
      "None of the spots with a forecast is good for stargazing {{when}}: there is too much cloud. {{count}} other spot you can go straight to has no forecast.",
    poorPartial_other:
      "None of the spots with a forecast is good for stargazing {{when}}: there is too much cloud. {{count}} other spots you can go straight to have no forecast.",
    limited:
      "Among the places where you have to stay overnight or check first, {{name}} is good {{when}}.",
    laterGood:
      "Consider {{name}} on the night of {{date}}: {{nightWindow}}, with {{cloud}}% cloud cover on average.",
    laterMixed:
      "The following nights are a gamble too. The best chance is {{name}} on the night of {{date}}, with {{cloud}}% cloud cover on average.",
    laterUnknown: "The forecast does not fully cover the following nights yet.",
    laterNone: "The forecast shows no good spot on the following nights either.",
    unknown:
      "There is no cloud forecast right now, so the spots can't be compared. Check back in a few minutes. The places and what to know before you go are listed below.",
    notice: "Before you go to {{name}}: {{notice}}",
    limits:
      "This compares cloud cover only, not light pollution. Mountain weather changes fast, so check again before you leave. Closures and opening hours change too: see the official page first.",
    updated: "Forecast updated {{date}}, {{time}} (Taiwan time).",
  },
  list: {
    note: "The best places on the first night come first; with similar cloud cover, higher ones do. Each night shows the clearest period and its average cloud cover. Times after midnight are early the next morning. Opening hours and closures were checked on {{date}}.",
    open: "Open at night",
    limited: "Stay overnight or check first",
    tonight: "Tonight",
    ratings: { good: "Good", mixed: "A gamble", poor: "Not good", unknown: "No forecast" },
    cloud: "{{cloud}}% cloud",
    cloudAbove: "{{cloud}}% cloud or more",
    elevation: "{{elevation}} m above sea level",
    official: "Official page",
    source: "About stargazing here",
  },
  spots,
  alerts,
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
      "Cloud cover is an average over several kilometers, so a summit can be above the clouds or inside them. Light pollution is not compared, because most places have no published measurements.",
  },
} satisfies typeof zhTW;
